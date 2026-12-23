import { NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptSmtpPassword } from "@/lib/smtp-vault";

export const runtime = "nodejs";
function ipv4ToInt(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part) || Number(part) > 255) return null;
    value = (value * 256 + Number(part)) >>> 0;
  }
  return value >>> 0;
}
function isInCidr(ip: string, cidr: string): boolean {
  const [network, bitsText] = cidr.split("/");
  const address = ipv4ToInt(ip);
  const base = ipv4ToInt(network);
  const bits = Number(bitsText);
  if (address === null || base === null || !Number.isInteger(bits) || bits < 0 || bits > 32) return false;
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return (address & mask) === (base & mask);
}
function validPayFastSource(request: Request, sandbox: boolean): boolean {
  if (sandbox) return true;
  // Render is fronted by Cloudflare. Prefer Cloudflare's edge-set client IP
  // header, then Render's documented X-Forwarded-For client-first value.
  // Do not select the rightmost XFF entry: that is a proxy hop, and incoming
  // XFF values may contain client-supplied entries.
  const ip = request.headers.get("cf-connecting-ip")?.trim()
    || request.headers.get("true-client-ip")?.trim()
    || (request.headers.get("x-forwarded-for") || "").split(",").map(value => value.trim()).filter(Boolean)[0]
    || "";
  const ranges = [
    "197.97.145.144/28",
    "41.74.179.192/27",
    "102.216.36.0/28",
    "102.216.36.128/28",
    "144.126.193.139/32"
  ];
  return ranges.some(range => isInCidr(ip, range));
}
function encode(value: string) {
  // PayFast ITN signatures follow PHP urlencode(trim(value)): uppercase escapes,
  // spaces as +, and the reserved characters !'()* escaped.
  return encodeURIComponent(value.trim()).replace(/%20/g, "+").replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
}
function safeEqual(a: string, b: string) {
  const left = Buffer.from(a.toLowerCase());
  const right = Buffer.from(b.toLowerCase());
  return left.length === right.length && timingSafeEqual(left, right);
}
export async function POST(request: Request) {
  try {
    const raw = await request.text();
    const params = new URLSearchParams(raw);
    const entries = [...params.entries()];
    const seen = new Set<string>();
    for (const [key] of entries) {
      if (seen.has(key)) return new NextResponse("Duplicate ITN parameter", { status: 400 });
      seen.add(key);
    }
    // PayFast's published ITN sample stops signature reconstruction at the
    // signature field. Require it exactly once and last to avoid ambiguity.
    if (entries.length === 0 || entries[entries.length - 1][0] !== "signature") {
      return new NextResponse("Malformed ITN signature field", { status: 400 });
    }
    const data: Record<string,string> = Object.fromEntries(entries);
    const receivedSignature = data.signature || "";
    if (!/^[a-f0-9]{32}$/i.test(receivedSignature) || !data.m_payment_id || !data.pf_payment_id || !data.merchant_id || !data.amount_gross || !data.payment_status) {
      return new NextResponse("Missing ITN fields", { status: 400 });
    }
    const admin = createAdminClient();
    const { data: tx } = await admin.from("payment_transactions").select("id,store_id,order_id,amount,status,provider_payload").eq("provider","payfast").eq("provider_payload->>merchant_payment_id",data.m_payment_id).maybeSingle();
    if (!tx || !tx.order_id) return new NextResponse("Unknown payment reference", { status: 404 });
    const expectedNotifyToken = typeof tx.provider_payload?.notify_token === "string" ? tx.provider_payload.notify_token : "";
    const suppliedNotifyToken = new URL(request.url).searchParams.get("token") || "";
    if (!expectedNotifyToken || !suppliedNotifyToken || expectedNotifyToken.length !== suppliedNotifyToken.length ||
        !timingSafeEqual(Buffer.from(expectedNotifyToken), Buffer.from(suppliedNotifyToken))) {
      return new NextResponse("Invalid payment notification token", { status: 403 });
    }
    const { data: secret } = await admin.from("store_payment_secrets").select("credentials_ciphertext,credentials_iv,credentials_auth_tag,environment").eq("store_id",tx.store_id).eq("provider","payfast").maybeSingle();
    if (!secret) return new NextResponse("Merchant credentials unavailable", { status: 400 });
    if (!validPayFastSource(request, secret.environment === "sandbox")) return new NextResponse("Untrusted notification source", { status: 403 });
    const credentials = JSON.parse(decryptSmtpPassword({ password_ciphertext: secret.credentials_ciphertext, password_iv: secret.credentials_iv, password_auth_tag: secret.credentials_auth_tag })) as { merchant_id:string; passphrase:string };
    if (data.merchant_id !== credentials.merchant_id) return new NextResponse("Merchant mismatch", { status: 400 });
    const unsigned = entries.slice(0, -1).map(([key,value]) => `${key}=${encode(value)}`).join("&");
    const passphrase = credentials.passphrase?.trim();
    const expected = createHash("md5").update(passphrase ? `${unsigned}&passphrase=${encode(passphrase)}` : unsigned).digest("hex");
    if (!safeEqual(receivedSignature, expected)) return new NextResponse("Invalid ITN signature", { status: 400 });
    const validationHost = secret.environment === "sandbox" ? "sandbox.payfast.co.za" : "www.payfast.co.za";
    const validation = await fetch(`https://${validationHost}/eng/query/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: unsigned,
      cache: "no-store"
    });
    const validationText = (await validation.text()).trim();
    if (!validation.ok || validationText !== "VALID") return new NextResponse("PayFast server validation failed", { status: 400 });
    const amount = Number(data.amount_gross);
    if (!Number.isFinite(amount) || Math.abs(amount - Number(tx.amount)) > 0.01) {
      return new NextResponse("Payment amount mismatch", { status: 400 });
    }
    if (data.payment_status === "FAILED" || data.payment_status === "CANCELLED") {
      const { data: failed, error: failError } = await admin.rpc("fail_payfast_payment", {
        p_transaction_id: tx.id,
        p_provider_payload: data
      });
      if (failError || failed !== true) return new NextResponse("Failed payment could not be recorded", { status: 409 });
      return new NextResponse("OK", { status: 200 });
    }
    if (data.payment_status !== "COMPLETE") return new NextResponse("Unsupported payment status", { status: 400 });
    const { data: confirmed, error } = await admin.rpc("confirm_payfast_payment", {
      p_transaction_id: tx.id,
      p_provider_transaction_id: data.pf_payment_id,
      p_amount: amount,
      p_payload: data
    });
    if (error || confirmed !== true) return new NextResponse("Payment could not be confirmed", { status: 409 });
    return new NextResponse("OK", { status: 200 });
  } catch (error) {
    console.error("PayFast ITN failed", error);
    return new NextResponse("ITN processing failed", { status: 500 });
  }
}
