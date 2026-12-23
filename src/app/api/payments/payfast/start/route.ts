import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptSmtpPassword } from "@/lib/smtp-vault";

export const runtime = "nodejs";
function urlEncode(value: string) {
  return encodeURIComponent(value.trim()).replace(/%20/g, "+").replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
}
function signature(fields: Record<string,string>, passphrase: string) {
  const body = Object.entries(fields).filter(([,v]) => v !== "").map(([k,v]) => `${k}=${urlEncode(v)}`).join("&");
  return createHash("md5").update(`${body}&passphrase=${urlEncode(passphrase)}`).digest("hex");
}
function appUrl() {
  const value = process.env.NEXT_PUBLIC_APP_URL || process.env.RENDER_EXTERNAL_URL || "";
  if (!value) throw new Error("NEXT_PUBLIC_APP_URL or Render's RENDER_EXTERNAL_URL is not configured.");
  const url = new URL(value);
  if (url.protocol !== "https:" && url.hostname !== "localhost") throw new Error("The application URL must use HTTPS.");
  return url.origin;
}
export async function POST(request: Request) {
  try {
    const { orderId } = await request.json();
    if (typeof orderId !== "string" || !/^[0-9a-f-]{36}$/i.test(orderId)) return NextResponse.json({ error: "Invalid order." }, { status: 400 });
    const admin = createAdminClient();
    const { data: order, error: orderError } = await admin.from("orders").select("id,store_id,order_number,grand_total,currency,customer_email,customer_id,payment_status,status").eq("id", orderId).maybeSingle();
    if (orderError || !order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (order.payment_status === "paid") return NextResponse.json({ error: "This order has already been paid." }, { status: 409 });
    if (order.payment_status === "failed" || order.status === "cancelled") return NextResponse.json({ error: "This order was cancelled after a failed payment. Please place a new order to try again." }, { status: 409 });
    const [{ data: secret }, { data: store }, { data: customer }] = await Promise.all([
      admin.from("store_payment_secrets").select("credentials_ciphertext,credentials_iv,credentials_auth_tag,environment").eq("store_id", order.store_id).eq("provider", "payfast").maybeSingle(),
      admin.from("stores").select("slug,name").eq("id", order.store_id).maybeSingle(),
      order.customer_id ? admin.from("customers").select("first_name,last_name").eq("id", order.customer_id).maybeSingle() : Promise.resolve({ data: null })
    ]);
    if (!secret || !store) return NextResponse.json({ error: "PayFast has not been configured for this store." }, { status: 409 });
    if (store.slug === "inganathi-driving-academy" && secret.environment !== "sandbox") return NextResponse.json({ error: "Inganathi checkout is restricted to PayFast Sandbox until live payment testing is approved." }, { status: 409 });
    const credentials = JSON.parse(decryptSmtpPassword({ password_ciphertext: secret.credentials_ciphertext, password_iv: secret.credentials_iv, password_auth_tag: secret.credentials_auth_tag })) as { merchant_id: string; merchant_key: string; passphrase: string };
    if (!credentials.merchant_id || !credentials.merchant_key || !credentials.passphrase) return NextResponse.json({ error: "PayFast credentials are incomplete. Save the merchant ID, merchant key and passphrase." }, { status: 409 });
    // PayFast processes South African Rand. Never send a merchant order in a different
    // storefront currency as if that number were ZAR; no FX conversion is configured.
    if (order.currency !== "ZAR") return NextResponse.json({ error: "PayFast currently supports checkout totals in ZAR only. This store uses a different currency, so payment cannot be started safely." }, { status: 409 });
    const amount = Number(order.grand_total);
    if (!Number.isFinite(amount) || amount < 5) return NextResponse.json({ error: "PayFast payments must be at least R5.00." }, { status: 400 });
    // Validate return/notify URL before creating a pending transaction so configuration errors do not leave orphan payment records.
    const origin = appUrl();
    // Reuse an existing pending attempt for this order. A partial unique index in
    // the companion migration also closes the race between concurrent start calls.
    const { data: existingTx, error: existingTxError } = await admin.from("payment_transactions")
      .select("id,amount,provider_payload")
      .eq("order_id", order.id)
      .eq("provider", "payfast")
      .eq("status", "pending")
      .maybeSingle();
    if (existingTxError) return NextResponse.json({ error: "Could not check the existing payment attempt." }, { status: 500 });
    let tx = existingTx;
    if (!tx) {
      const { data: createdTx, error: txError } = await admin.from("payment_transactions").insert({
        store_id: order.store_id, order_id: order.id, provider: "payfast", amount, currency: order.currency, status: "pending",
        provider_payload: { merchant_payment_id: crypto.randomUUID(), environment: secret.environment }
      }).select("id,amount,provider_payload").single();
      if (txError || !createdTx) {
        // If another request won the unique-index race, reuse its pending attempt.
        const { data: racedTx } = await admin.from("payment_transactions")
          .select("id,amount,provider_payload")
          .eq("order_id", order.id)
          .eq("provider", "payfast")
          .eq("status", "pending")
          .maybeSingle();
        if (!racedTx) return NextResponse.json({ error: "Could not start the payment. Please try again." }, { status: 500 });
        tx = racedTx;
      } else {
        tx = createdTx;
      }
    }
    // A pending attempt must retain the same authoritative amount as the order.
    // If an order total changed after the attempt was created, never redirect with
    // a new amount while the ITN handler still expects the old transaction amount.
    if (Math.abs(Number(tx.amount) - amount) > 0.01) {
      return NextResponse.json({ error: "The order total changed after this payment attempt was created. Please contact the merchant before paying." }, { status: 409 });
    }
    const merchantPaymentId = typeof tx.provider_payload?.merchant_payment_id === "string"
      ? tx.provider_payload.merchant_payment_id
      : "";
    if (!merchantPaymentId) return NextResponse.json({ error: "The pending payment attempt is missing its provider reference." }, { status: 409 });
    let notifyToken = typeof tx.provider_payload?.notify_token === "string" ? tx.provider_payload.notify_token : "";
    let returnToken = typeof tx.provider_payload?.return_token === "string" ? tx.provider_payload.return_token : "";
    if (!notifyToken || !returnToken) {
      notifyToken ||= crypto.randomUUID();
      returnToken ||= crypto.randomUUID();
      const { data: securedTx, error: secureTxError } = await admin.from("payment_transactions")
        .update({ provider_payload: { ...tx.provider_payload, notify_token: notifyToken, return_token: returnToken } })
        .eq("id", tx.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();
      if (secureTxError || !securedTx) return NextResponse.json({ error: "Could not secure the payment endpoint references. Please retry." }, { status: 500 });
    }
    const buyerFirst = customer?.first_name || "Customer";
    const buyerLast = customer?.last_name || "";
    const fields: Record<string,string> = {
      merchant_id: credentials.merchant_id,
      merchant_key: credentials.merchant_key,
      return_url: `${origin}/s/${store.slug}/checkout?payment=return&ref=${tx.id}&token=${encodeURIComponent(returnToken)}`,
      cancel_url: `${origin}/s/${store.slug}/checkout?payment=cancelled`,
      notify_url: `${origin}/api/payments/payfast/itn?token=${encodeURIComponent(notifyToken)}`,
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
    console.error("PayFast start failed", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to start PayFast payment." }, { status: 500 });
  }
}
