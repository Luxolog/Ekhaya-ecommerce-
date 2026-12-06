import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptSmtpPassword } from "@/lib/smtp-vault";

export const runtime = "nodejs";
async function readBoundedJson(request: Request, maxBytes = 8 * 1024): Promise<unknown | null> {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") return null;
  const declaredLength = Number(request.headers.get("content-length") || "0");
  if (declaredLength > maxBytes || !request.body) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) { await reader.cancel(); return null; }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return JSON.parse(text);
  } catch {
    return null;
  }
}
function urlEncode(value: string) {
  return encodeURIComponent(value.trim()).replace(/%20/g, "+").replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
}
function signature(fields: Record<string,string>, passphrase: string) {
  const body = Object.entries(fields).filter(([,v]) => v !== "").map(([k,v]) => `${k}=${urlEncode(v)}`).join("&");
  return createHash("md5").update(`${body}&passphrase=${urlEncode(passphrase)}`).digest("hex");
}
function appUrl() {
  const value = process.env.NEXT_PUBLIC_APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  if (!value) throw new Error("NEXT_PUBLIC_APP_URL is not configured.");
  const url = new URL(value);
  if (url.protocol !== "https:" && url.hostname !== "localhost") throw new Error("The application URL must use HTTPS.");
  return url.origin;
}
export async function POST(request: Request) {
  try {
    const body = await readBoundedJson(request);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid checkout request." }, { status: 400 });
    }
    const { orderId, checkoutToken } = body as Record<string, unknown>;
    if (typeof orderId !== "string" || !/^[0-9a-f-]{36}$/i.test(orderId) ||
        typeof checkoutToken !== "string" || !/^[0-9a-f]{64}$/.test(checkoutToken)) {
      return NextResponse.json({ error: "Invalid checkout authorisation." }, { status: 400 });
    }
    const admin = createAdminClient();
    const tokenHash = createHash("sha256").update(checkoutToken).digest("hex");
    const { data: checkoutAccess } = await admin
      .from("order_checkout_tokens")
      .select("order_id")
      .eq("order_id", orderId)
      .eq("token_hash", tokenHash)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (!checkoutAccess) {
      return NextResponse.json({ error: "This checkout session is invalid or has expired. Please return to the store and place your order again." }, { status: 403 });
    }
    const { data: order, error: orderError } = await admin.from("orders").select("id,store_id,order_number,status,grand_total,currency,customer_email,customer_id,payment_status").eq("id", orderId).maybeSingle();
    if (orderError || !order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (order.payment_status !== "unpaid" || order.status !== "pending") return NextResponse.json({ error: "This order is no longer eligible for payment. Please place a new order or contact the store for assistance." }, { status: 409 });
    if (order.currency !== "ZAR") return NextResponse.json({ error: "PayFast checkout currently supports ZAR orders only. Please contact the store for assistance." }, { status: 409 });
    const [{ data: secret }, { data: store }, { data: customer }] = await Promise.all([
      admin.from("store_payment_secrets").select("credentials_ciphertext,credentials_iv,credentials_auth_tag,environment").eq("store_id", order.store_id).eq("provider", "payfast").maybeSingle(),
      admin.from("stores").select("slug,name").eq("id", order.store_id).maybeSingle(),
      order.customer_id ? admin.from("customers").select("first_name,last_name").eq("id", order.customer_id).maybeSingle() : Promise.resolve({ data: null })
    ]);
    if (!secret || !store) return NextResponse.json({ error: "PayFast has not been configured for this store." }, { status: 409 });
    const credentials = JSON.parse(decryptSmtpPassword({ password_ciphertext: secret.credentials_ciphertext, password_iv: secret.credentials_iv, password_auth_tag: secret.credentials_auth_tag })) as { merchant_id: string; merchant_key: string; passphrase: string };
    if (!credentials.merchant_id || !credentials.merchant_key || !credentials.passphrase) return NextResponse.json({ error: "PayFast credentials are incomplete. Save the merchant ID, merchant key and passphrase." }, { status: 409 });
    const origin = appUrl();
    const amount = Number(order.grand_total);
    if (!Number.isFinite(amount) || amount < 5) return NextResponse.json({ error: "PayFast payments must be at least R5.00." }, { status: 400 });
    // Recover an interrupted initiation by reusing the exact pending attempt and provider reference.
    let { data: tx, error: txError } = await admin.from("payment_transactions")
      .select("id,order_id,amount,currency,provider_payload")
      .eq("order_id", order.id).eq("provider", "payfast").eq("status", "pending")
      .maybeSingle();
    if (txError) return NextResponse.json({ error: "Could not recover the existing payment attempt." }, { status: 500 });
    if (!tx) {
      const created = await admin.from("payment_transactions").insert({
        store_id: order.store_id, order_id: order.id, provider: "payfast", amount, currency: order.currency, status: "pending",
        provider_payload: { merchant_payment_id: crypto.randomUUID(), environment: secret.environment }
      }).select("id,order_id,amount,currency,provider_payload").single();
      tx = created.data;
      txError = created.error;
      if (txError?.code === "23505") {
        const recovered = await admin.from("payment_transactions")
          .select("id,order_id,amount,currency,provider_payload").eq("order_id", order.id).eq("provider", "payfast").eq("status", "pending").maybeSingle();
        tx = recovered.data;
        txError = recovered.error;
      }
    }
    if (txError || !tx) return NextResponse.json({ error: "Could not start or recover the payment. Please contact the store before retrying." }, { status: 409 });

    // A recovered attempt is reusable only when every immutable payment dimension
    // still matches the order and the merchant's currently selected environment.
    // Legacy or inconsistent attempts fail closed and require merchant reconciliation.
    const persistedAmount = Number(tx.amount);
    const currentAmount = Number(order.grand_total);
    const persistedEnvironment = tx.provider_payload?.environment;
    if (
      tx.order_id !== order.id ||
      !Number.isFinite(persistedAmount) ||
      Math.abs(persistedAmount - currentAmount) > 0.009 ||
      tx.currency !== order.currency ||
      persistedEnvironment !== secret.environment
    ) {
      return NextResponse.json({
        error: "The existing payment attempt does not match this order or payment environment. Do not retry; contact the store for reconciliation."
      }, { status: 409 });
    }

    const merchantPaymentId = tx.provider_payload?.merchant_payment_id;
    if (typeof merchantPaymentId !== "string" || !merchantPaymentId) {
      return NextResponse.json({ error: "The existing payment attempt requires merchant review. Do not start another payment." }, { status: 409 });
    }
    const buyerFirst = customer?.first_name || "Customer";
    const buyerLast = customer?.last_name || "";
    const fields: Record<string,string> = {
      merchant_id: credentials.merchant_id,
      merchant_key: credentials.merchant_key,
      return_url: `${origin}/s/${store.slug}/checkout?payment=return&ref=${encodeURIComponent(merchantPaymentId)}`,
      cancel_url: `${origin}/s/${store.slug}/checkout?payment=cancelled&ref=${encodeURIComponent(merchantPaymentId)}`,
      notify_url: `${origin}/api/payments/payfast/itn`,
      name_first: buyerFirst,
      name_last: buyerLast,
      email_address: order.customer_email,
      m_payment_id: merchantPaymentId,
      amount: amount.toFixed(2),
      item_name: `Order #${order.order_number} - ${store.name}`
    };
    const signatureValue = signature(fields, credentials.passphrase);
    const action = secret.environment === "sandbox" ? "https://sandbox.payfast.co.za/eng/process" : "https://www.payfast.co.za/eng/process";
    return NextResponse.json({ action, fields: { ...fields, signature: signatureValue } });
  } catch (error) {
    console.error("PayFast start failed");
    return NextResponse.json({ error: "Unable to start PayFast payment. Please try again or contact the store." }, { status: 500 });
  }
}
