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
  if (!value) throw new Error("NEXT_PUBLIC_APP_URL is not configured.");
  const url = new URL(value);
  if (url.protocol !== "https:" && url.hostname !== "localhost") throw new Error("The application URL must use HTTPS.");
  return url.origin;
}
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId } = body;
    if (typeof orderId !== "string" || !/^[0-9a-f-]{36}$/i.test(orderId)) return NextResponse.json({ error: "Invalid order." }, { status: 400 });
    const admin = createAdminClient();
    const { data: order, error: orderError } = await admin.from("orders").select("id,store_id,order_number,grand_total,currency,customer_email,customer_id,payment_status,status").eq("id", orderId).maybeSingle();
    if (orderError || !order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    // Prevent an unauthenticated caller from initiating payment for another buyer\u2019s order.
    // Public guest checkout orders must be recovered through the same browser session only;\n    // caller must present the customer email stored on the order for retry.
    if (typeof body.customerEmail !== "string" || body.customerEmail.trim().toLowerCase() !== String(order.customer_email || "").trim().toLowerCase()) {
      return NextResponse.json({ error: "Please use the email address from your saved order to resume payment." }, { status: 403 });
    }
    // Only orders in the live pending/unpaid checkout state may start a new PayFast session.
    // Reject cancelled, fulfilled, refunded, or otherwise transitioned orders.
    if (order.status !== "pending" || !["unpaid", "failed"].includes(order.payment_status)) {
      return NextResponse.json({ error: "This order is no longer awaiting payment." }, { status: 409 });
    }
    const [{ data: secret }, { data: store }, { data: customer }] = await Promise.all([
      admin.from("store_payment_secrets").select("credentials_ciphertext,credentials_iv,credentials_auth_tag,environment").eq("store_id", order.store_id).eq("provider", "payfast").maybeSingle(),
      admin.from("stores").select("slug,name").eq("id", order.store_id).maybeSingle(),
      order.customer_id ? admin.from("customers").select("first_name,last_name").eq("id", order.customer_id).maybeSingle() : Promise.resolve({ data: null })
    ]);
    if (!secret || !store) return NextResponse.json({ error: "PayFast has not been configured for this store." }, { status: 409 });
    const credentials = JSON.parse(decryptSmtpPassword({ password_ciphertext: secret.credentials_ciphertext, password_iv: secret.credentials_iv, password_auth_tag: secret.credentials_auth_tag })) as { merchant_id: string; merchant_key: string; passphrase: string };
    if (!credentials.merchant_id || !credentials.merchant_key || !credentials.passphrase) return NextResponse.json({ error: "PayFast credentials are incomplete. Save the merchant ID, merchant key and passphrase." }, { status: 409 });
    const origin = appUrl(); // Validate callback URLs before creating a pending payment transaction.
    const amount = Number(order.grand_total);
    if (!Number.isFinite(amount) || amount < 5) return NextResponse.json({ error: "PayFast payments must be at least R5.00." }, { status: 400 });
    // Reuse an existing pending provider transaction so repeat clicks/reloads do not
    // create multiple active PayFast references for the same order.
    const { data: existingTx, error: existingTxError } = await admin.from("payment_transactions")
      .select("id,amount,currency,provider_payload")
      .eq("store_id", order.store_id).eq("order_id", order.id).eq("provider", "payfast").eq("status", "pending")
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (existingTxError) return NextResponse.json({ error: "Could not check the existing payment session. Please try again." }, { status: 500 });
    let tx = existingTx;
    if (tx && (Number(tx.amount) !== amount || tx.currency !== order.currency)) {
      return NextResponse.json({ error: "The saved payment session does not match this order total." }, { status: 409 });
    }
    if (!tx) {
      const { data: createdTx, error: txError } = await admin.from("payment_transactions").insert({
        store_id: order.store_id, order_id: order.id, provider: "payfast", amount, currency: order.currency, status: "pending",
        provider_payload: { merchant_payment_id: crypto.randomUUID(), environment: secret.environment }
      }).select("id,amount,currency,provider_payload").single();
      if (txError || !createdTx) return NextResponse.json({ error: "Could not start the payment. Please try again." }, { status: 500 });
      tx = createdTx;
    }
    if (!tx) return NextResponse.json({ error: "Payment session could not be created." }, { status: 500 });
    const buyerFirst = customer?.first_name || "Customer";
    const buyerLast = customer?.last_name || "";
    const fields: Record<string,string> = {
      merchant_id: credentials.merchant_id,
      merchant_key: credentials.merchant_key,
      return_url: `${origin}/s/${store.slug}/checkout?payment=return&ref=${tx.id}`,
      cancel_url: `${origin}/s/${store.slug}/checkout?payment=cancelled`,
      notify_url: `${origin}/api/payments/payfast/itn`,
      name_first: buyerFirst,
      name_last: buyerLast,
      email_address: order.customer_email,
      m_payment_id: String(tx.provider_payload.merchant_payment_id),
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
