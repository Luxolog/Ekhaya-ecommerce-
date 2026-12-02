import { NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
function encode(value: string) {
  return encodeURIComponent(value.trim()).replace(/%20/g, "+").replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
}
function sign(fields: Record<string,string>, passphrase: string) {
  const body = Object.entries(fields).filter(([,v]) => v !== "").map(([k,v]) => `${k}=${encode(v)}`).join("&");
  return createHash("md5").update(passphrase ? `${body}&passphrase=${encode(passphrase)}` : body).digest("hex");
}
function appOrigin() {
  const value = process.env.NEXT_PUBLIC_APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  if (!value) throw new Error("NEXT_PUBLIC_APP_URL is not configured.");
  const url = new URL(value);
  if (url.protocol !== "https:" && url.hostname !== "localhost") throw new Error("HTTPS is required.");
  return url.origin;
}
export async function POST(request: Request) {
  try {
    const session = await createClient();
    const { data: { user } } = await session.auth.getUser();
    if (!user) return NextResponse.json({ error: "Please sign in to continue." }, { status: 401 });
    const body = await request.json();
    const planCode = typeof body.planCode === "string" ? body.planCode : "";
    if (!/^[a-z0-9_-]{2,40}$/.test(planCode)) return NextResponse.json({ error: "Choose a valid plan." }, { status: 400 });

    const merchantId = process.env.PAYFAST_MERCHANT_ID;
    const merchantKey = process.env.PAYFAST_MERCHANT_KEY;
    const passphrase = process.env.PAYFAST_PASSPHRASE || "";
    const environment = process.env.PAYFAST_ENVIRONMENT === "live" ? "live" : "sandbox";
    if (!merchantId || !merchantKey) return NextResponse.json({ error: "Platform PayFast credentials are not configured yet." }, { status: 503 });

    const admin = createAdminClient();
    const [{ data: plan, error: planError }, { data: existing }] = await Promise.all([
      admin.from("plans").select("code,name,monthly_price_zar,is_active").eq("code", planCode).eq("is_active", true).maybeSingle(),
      admin.from("store_subscriptions").select("id,status").eq("user_id", user.id).in("status", ["pending","active","trialing"]).order("created_at", { ascending: false }).limit(1).maybeSingle()
    ]);
    if (planError || !plan) return NextResponse.json({ error: "That plan is not available." }, { status: 404 });
    if (existing?.status === "active" || existing?.status === "trialing") return NextResponse.json({ error: "You already have an active subscription. Manage your current plan first." }, { status: 409 });
    const amount = Number(plan.monthly_price_zar);
    if (!Number.isFinite(amount) || amount < 5) return NextResponse.json({ error: "This plan cannot be paid through PayFast." }, { status: 400 });

    const { data: subscription, error: subscriptionError } = await admin.from("store_subscriptions").insert({
      user_id: user.id, plan_code: plan.code, status: "pending", billing_provider: "payfast",
      current_period_start: null, current_period_end: null
    }).select("id").single();
    if (subscriptionError || !subscription) throw new Error("Could not create your subscription checkout.");

    const merchantPaymentId = randomUUID();
    const { data: payment, error: paymentError } = await admin.from("platform_subscription_payments").insert({
      subscription_id: subscription.id, user_id: user.id, merchant_payment_id: merchantPaymentId, amount, currency: "ZAR", status: "pending"
    }).select("id").single();
    if (paymentError || !payment) throw new Error("Could not create your payment reference.");

    const origin = appOrigin();
    const fields: Record<string,string> = {
      merchant_id: merchantId,
      merchant_key: merchantKey,
      return_url: `${origin}/dashboard/billing?payment=return&ref=${payment.id}`,
      cancel_url: `${origin}/dashboard/billing?payment=cancelled&ref=${payment.id}`,
      notify_url: `${origin}/api/billing/payfast/itn`,
      email_address: user.email || "",
      m_payment_id: merchantPaymentId,
      amount: amount.toFixed(2),
      item_name: `Ekhaya Hub ${plan.name} monthly subscription`,
      custom_str1: payment.id,
      custom_str2: user.id
    };
    const action = environment === "sandbox" ? "https://sandbox.payfast.co.za/eng/process" : "https://www.payfast.co.za/eng/process";
    return NextResponse.json({ action, fields: { ...fields, signature: sign(fields, passphrase) } });
  } catch (error) {
    console.error("Platform PayFast checkout failed", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to start checkout." }, { status: 500 });
  }
}
