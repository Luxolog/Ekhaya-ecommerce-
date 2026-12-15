import { NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptSmtpPassword } from "@/lib/smtp-vault";
import { sendStoreOrderEmailOnce } from "@/lib/store-email";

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
  const ip = request.headers.get("x-real-ip")?.trim() || "";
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
  return encodeURIComponent(value).replace(/%20/g, "+").replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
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
    const data: Record<string,string> = {};
    for (const [key,value] of params.entries()) data[key] = value;
    const receivedSignature = data.signature || "";
    if (!receivedSignature || !data.m_payment_id || !data.pf_payment_id || !data.merchant_id || !data.amount_gross || !data.payment_status) {
      return new NextResponse("Missing ITN fields", { status: 400 });
    }
    const admin = createAdminClient();
    const { data: tx } = await admin.from("payment_transactions").select("id,store_id,order_id,amount,status,provider_payload").eq("provider","payfast").eq("provider_payload->>merchant_payment_id",data.m_payment_id).maybeSingle();
    if (!tx || !tx.order_id) return new NextResponse("Unknown payment reference", { status: 404 });
    const { data: order } = await admin.from("orders").select("id,grand_total,currency,payment_status").eq("id", tx.order_id).maybeSingle();
    if (!order) return new NextResponse("Order not found", { status: 404 });
    if (order.currency !== "ZAR" || Math.abs(Number(order.grand_total) - Number(tx.amount)) > 0.01) {
      return new NextResponse("Stored transaction does not match the order total", { status: 409 });
    }
    const { data: secret } = await admin.from("store_payment_secrets").select("credentials_ciphertext,credentials_iv,credentials_auth_tag,environment").eq("store_id",tx.store_id).eq("provider","payfast").maybeSingle();
    if (!secret) return new NextResponse("Merchant credentials unavailable", { status: 400 });
    if (!validPayFastSource(request, secret.environment === "sandbox")) return new NextResponse("Untrusted notification source", { status: 403 });
    const credentials = JSON.parse(decryptSmtpPassword({ password_ciphertext: secret.credentials_ciphertext, password_iv: secret.credentials_iv, password_auth_tag: secret.credentials_auth_tag })) as { merchant_id:string; passphrase:string };
    if (data.merchant_id !== credentials.merchant_id) return new NextResponse("Merchant mismatch", { status: 400 });
    const unsigned = [...params.entries()].filter(([key]) => key !== "signature").map(([key,value]) => `${key}=${encode(value)}`).join("&");
    const expected = createHash("md5").update(credentials.passphrase ? `${unsigned}&passphrase=${encode(credentials.passphrase)}` : unsigned).digest("hex");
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
    // A valid signed ITN accepted by PayFast's matching environment verifies the saved credentials.
    const verifiedAt = new Date().toISOString();
    const [{ error: secretUpdateError }, { error: connectionUpdateError }] = await Promise.all([
      admin.from("store_payment_secrets").update({
        connection_status: "verified", last_tested_at: verifiedAt, last_error: null,
      }).eq("store_id", tx.store_id).eq("provider", "payfast"),
      admin.from("payment_provider_connections").update({
        status: "connected", last_verified_at: verifiedAt,
        public_config: { environment: secret.environment },
      }).eq("store_id", tx.store_id).eq("provider", "payfast"),
    ]);
    if (secretUpdateError) console.error("Could not save PayFast verification status", secretUpdateError);
    if (connectionUpdateError) console.error("Could not update PayFast connection status", connectionUpdateError);
    const amount = Number(data.amount_gross);
    if (!Number.isFinite(amount) || Math.abs(amount - Number(tx.amount)) > 0.01) {
      return new NextResponse("Payment amount mismatch", { status: 400 });
    }
    if (order.payment_status === "paid") {
      const [{ data: paidOrder }, { data: store }] = await Promise.all([
        admin.from("orders").select("order_number,customer_email,grand_total,currency").eq("id", tx.order_id).maybeSingle(),
        admin.from("stores").select("name,support_email").eq("id", tx.store_id).maybeSingle(),
      ]);
      if (paidOrder && store) await sendStoreOrderEmailOnce({
        orderId: tx.order_id, eventKey: "payment_confirmed_customer",
        to: paidOrder.customer_email, replyTo: store.support_email || undefined,
        subject: `Payment received — Order #${paidOrder.order_number}`,
        text: `Your PayFast payment for order #${paidOrder.order_number} from ${store.name} has been confirmed. Amount received: ${paidOrder.currency} ${Number(paidOrder.grand_total).toFixed(2)}. The store will continue processing your order.`,
      });
      return new NextResponse("OK", { status: 200 });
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
    try {
      const [{ data: paidOrder }, { data: store }] = await Promise.all([
        admin.from("orders").select("order_number,customer_email,grand_total,currency").eq("id", tx.order_id).maybeSingle(),
        admin.from("stores").select("name,support_email").eq("id", tx.store_id).maybeSingle(),
      ]);
      if (paidOrder && store) await sendStoreOrderEmailOnce({
        orderId: tx.order_id, eventKey: "payment_confirmed_customer",
        to: paidOrder.customer_email,
        replyTo: store.support_email || undefined,
        subject: `Payment received — Order #${paidOrder.order_number}`,
        text: `Your PayFast payment for order #${paidOrder.order_number} from ${store.name} has been confirmed. Amount received: ${paidOrder.currency} ${Number(paidOrder.grand_total).toFixed(2)}. The store will continue processing your order.`,
      });
    } catch (mailError) { console.error("PayFast payment confirmation email failed", mailError); }
    return new NextResponse("OK", { status: 200 });
  } catch (error) {
    console.error("PayFast ITN failed", error);
    return new NextResponse("ITN processing failed", { status: 500 });
  }
}
