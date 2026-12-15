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
  // Preview callbacks must always return to the current preview deployment.
  // Never inherit the production canonical URL from shared Vercel Preview settings.
  const isPreview = process.env.VERCEL_ENV === "preview";
  const value = isPreview
    ? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "")
    : (process.env.NEXT_PUBLIC_APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : ""));
  if (!value) throw new Error("The application URL is not configured for this environment.");
  const url = new URL(value);
  if (url.protocol !== "https:" && url.hostname !== "localhost") throw new Error("The application URL must use HTTPS.");
  return url.origin + url.pathname.replace(/\/+$/, "");
}
export async function POST(request: Request) {
  try {
    const { orderId } = await request.json();
    if (typeof orderId !== "string" || !/^[0-9a-f-]{36}$/i.test(orderId)) return NextResponse.json({ error: "Invalid order." }, { status: 400 });
    const admin = createAdminClient();
    const { data: order, error: orderError } = await admin.from("orders").select("id,store_id,order_number,grand_total,currency,customer_email,customer_id,payment_status,payment_method").eq("id", orderId).maybeSingle();
    if (orderError || !order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (order.payment_status === "paid") return NextResponse.json({ error: "This order has already been paid." }, { status: 409 });
    if (order.payment_status !== "unpaid" && order.payment_status !== "pending") return NextResponse.json({ error: "This order is not awaiting PayFast payment." }, { status: 409 });
    if (order.payment_method !== "payfast") return NextResponse.json({ error: "PayFast was not selected for this order." }, { status: 409 });
    const [{ data: secret }, { data: store }, { data: customer }] = await Promise.all([
      admin.from("store_payment_secrets").select("credentials_ciphertext,credentials_iv,credentials_auth_tag,environment,connection_status").eq("store_id", order.store_id).eq("provider", "payfast").maybeSingle(),
      admin.from("stores").select("slug,name").eq("id", order.store_id).maybeSingle(),
      order.customer_id ? admin.from("customers").select("first_name,last_name").eq("id", order.customer_id).maybeSingle() : Promise.resolve({ data: null })
    ]);
    if (!secret || !store || (secret.connection_status !== "verified" && secret.environment !== "sandbox")) return NextResponse.json({ error: "Verify the PayFast connection with a sandbox payment before using live payments." }, { status: 409 });
    const credentials = JSON.parse(decryptSmtpPassword({ password_ciphertext: secret.credentials_ciphertext, password_iv: secret.credentials_iv, password_auth_tag: secret.credentials_auth_tag })) as { merchant_id: string; merchant_key: string; passphrase: string };
    if (!credentials.merchant_id || !credentials.merchant_key || !credentials.passphrase) return NextResponse.json({ error: "PayFast credentials are incomplete. Save the merchant ID, merchant key and passphrase." }, { status: 409 });
    const amount = Number(order.grand_total);
    if (!Number.isFinite(amount) || amount < 5) return NextResponse.json({ error: "PayFast payments must be at least R5.00." }, { status: 400 });
    let tx = await admin.from("payment_transactions")
      .select("id,provider_payload")
      .eq("store_id", order.store_id)
      .eq("order_id", order.id)
      .eq("provider", "payfast")
      .eq("status", "pending")
      .maybeSingle()
      .then(result => result.data);

    if (!tx) {
      const { data: created, error: txError } = await admin.from("payment_transactions").insert({
        store_id: order.store_id, order_id: order.id, provider: "payfast", amount, currency: order.currency, status: "pending",
        provider_payload: { merchant_payment_id: crypto.randomUUID(), environment: secret.environment }
      }).select("id,provider_payload").single();
      if (txError || !created) {
        // A concurrent request may have created the unique pending transaction first.
        const { data: existing } = await admin.from("payment_transactions")
          .select("id,provider_payload")
          .eq("store_id", order.store_id)
          .eq("order_id", order.id)
          .eq("provider", "payfast")
          .eq("status", "pending")
          .maybeSingle();
        if (!existing) return NextResponse.json({ error: "Could not start the payment. Please try again." }, { status: 500 });
        tx = existing;
      } else {
        tx = created;
      }
    }
    if (!tx || typeof tx.provider_payload?.merchant_payment_id !== "string") {
      return NextResponse.json({ error: "The existing payment session is incomplete. Please contact the store." }, { status: 409 });
    }
    const origin = appUrl();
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
