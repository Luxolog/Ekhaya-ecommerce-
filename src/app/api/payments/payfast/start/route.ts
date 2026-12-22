import { NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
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
  const value = process.env.NEXT_PUBLIC_APP_URL || "";
  if (!value) throw new Error("NEXT_PUBLIC_APP_URL is not configured.");
  const url = new URL(value);
  if (url.protocol !== "https:" && url.hostname !== "localhost") throw new Error("The application URL must use HTTPS.");
  return url.origin;
}
export async function POST(request: Request) {
  try {
    const { orderId, checkoutToken } = await request.json();
    if (typeof orderId !== "string" || !/^[0-9a-f-]{36}$/i.test(orderId) || typeof checkoutToken !== "string" || !/^[0-9a-f]{64}$/i.test(checkoutToken)) return NextResponse.json({ error: "Invalid checkout authorization." }, { status: 400 });
    const admin = createAdminClient();
    const { data: order, error: orderError } = await admin.from("orders").select("id,store_id,order_number,grand_total,currency,customer_email,customer_id,payment_status,status,checkout_token_hash").eq("id", orderId).maybeSingle();
    if (orderError || !order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    const expectedTokenHash = typeof order.checkout_token_hash === "string" ? order.checkout_token_hash : "";
    const suppliedTokenHash = createHash("sha256").update(checkoutToken).digest("hex");
    const expectedBytes = Buffer.from(expectedTokenHash, "hex");
    const suppliedBytes = Buffer.from(suppliedTokenHash, "hex");
    if (expectedBytes.length !== suppliedBytes.length || expectedBytes.length !== 32 || !timingSafeEqual(expectedBytes, suppliedBytes)) return NextResponse.json({ error: "Checkout authorization failed. Please return to the storefront and try again." }, { status: 403 });
    if (order.payment_status === "paid") return NextResponse.json({ error: "This order has already been paid." }, { status: 409 });
    if (order.status !== "pending") return NextResponse.json({ error: "Payment can only be started for a pending order. Please contact the merchant if you need help." }, { status: 409 });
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
    // Consume the guest checkout capability atomically before creating a payment session.
    // The conditional update makes simultaneous requests unable to start multiple sessions.
    const { data: claimedOrder, error: claimError } = await admin.from("orders")
      .update({ checkout_token_hash: null })
      .eq("id", order.id)
      .eq("checkout_token_hash", expectedTokenHash)
      .select("id")
      .maybeSingle();
    if (claimError || !claimedOrder) return NextResponse.json({ error: "This checkout authorization has already been used. Please contact the store if payment did not open." }, { status: 409 });

    const { data: tx, error: txError } = await admin.from("payment_transactions").insert({
      store_id: order.store_id, order_id: order.id, provider: "payfast", amount, currency: order.currency, status: "pending",
      provider_payload: { merchant_payment_id: crypto.randomUUID(), environment: secret.environment }
    }).select("id,provider_payload").single();
    if (txError || !tx) return NextResponse.json({ error: "Could not start the payment. Please try again." }, { status: 500 });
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
