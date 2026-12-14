import { NextResponse } from "next/server";
import { createHmac, randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
const API_PATH = "/public-api/v1/api/payment";

function jsStringEscape(value: string) {
  return value.replace(/[\\\"']/g, "\\$&").replace(/\u0000/g, "\\0");
}

function appOrigin() {
  // Preview callbacks must return to the same preview deployment. Production
  // callbacks must use the canonical public Hub hostname, not VERCEL_URL.
  const previewOrigin = process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "";
  const value = previewOrigin || process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  if (!value) throw new Error("NEXT_PUBLIC_APP_URL is not configured.");
  const url = new URL(value);
  if (url.protocol !== "https:" && url.hostname !== "localhost") {
    throw new Error("HTTPS is required.");
  }
  return url.origin;
}
export async function POST(request: Request) {
  try {
    const session = await createClient();
    const { data: { user } } = await session.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in to continue." }, { status: 401 });
    }

    const body = await request.json();
    const planCode = typeof body.planCode === "string" ? body.planCode : "";
    if (!/^[a-z0-9_-]{2,40}$/.test(planCode)) {
      return NextResponse.json({ error: "Choose a valid plan." }, { status: 400 });
    }

    const appId = process.env.IKHOKHA_APP_ID;
    const appSecret = process.env.IKHOKHA_APP_SECRET;
    if (!appId || !appSecret) {
      return NextResponse.json({ error: "Platform iKhokha credentials are not configured yet." }, { status: 503 });
    }
    // Fail closed: do not create a live charge without an explicit approval switch.
    if (process.env.IKHOKHA_ENVIRONMENT !== "live" || process.env.IKHOKHA_ALLOW_LIVE_PAYMENTS !== "true") {
      return NextResponse.json({ error: "iKhokha checkout is disabled until an approved test mode or authorised live-payment window is configured." }, { status: 503 });
    }

    const admin = createAdminClient();
    const [{ data: plan, error: planError }, { data: existing }] = await Promise.all([
      admin.from("plans")
        .select("code,name,monthly_price_zar,is_active")
        .eq("code", planCode)
        .eq("is_active", true)
        .maybeSingle(),
      admin.from("store_subscriptions")
        .select("id,status")
        .eq("user_id", user.id)
        .neq("plan_code", "free")
        .in("status", ["pending", "active", "trialing"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    if (planError || !plan) {
      return NextResponse.json({ error: "That plan is not available." }, { status: 404 });
    }
    if (existing?.status === "active" || existing?.status === "trialing") {
      return NextResponse.json({ error: "You already have an active subscription. Manage your current plan first." }, { status: 409 });
    }
    if (existing?.status === "pending") {
      return NextResponse.json({ error: "You already have a pending checkout. Please complete it or contact support before starting another." }, { status: 409 });
    }

    const amount = Number(plan.monthly_price_zar);
    if (!Number.isFinite(amount) || amount < 5) {
      return NextResponse.json({ error: "This plan cannot be paid through iKhokha." }, { status: 400 });
    }

    const { data: subscription, error: subError } = await admin.from("store_subscriptions")
      .insert({
        user_id: user.id,
        plan_code: plan.code,
        status: "pending",
        billing_provider: "ikhokha",
        current_period_start: null,
        current_period_end: null,
      })
      .select("id")
      .single();
    if (subError || !subscription) throw new Error("Could not create your subscription checkout.");

    const externalTransactionID = randomUUID();
    const { data: payment, error: paymentError } = await admin.from("platform_subscription_payments")
      .insert({
        subscription_id: subscription.id,
        user_id: user.id,
        provider: "ikhokha",
        merchant_payment_id: externalTransactionID,
        amount,
        currency: "ZAR",
        status: "pending",
      })
      .select("id")
      .single();
    if (paymentError || !payment) throw new Error("Could not create your payment reference.");

    const origin = appOrigin();
    const payload = {
      entityID: appId,
      externalEntityID: user.id,
      amount: Math.round(amount * 100),
      currency: "ZAR",
      requesterUrl: origin,
      description: `Ekhaya Hub ${plan.name} monthly subscription`,
      externalTransactionID,
      paymentReference: payment.id,
      mode: "live",
      urls: {
        callbackUrl: `${origin}/api/billing/ikhokha/callback`,
        successPageUrl: `${origin}/dashboard/billing?payment=return&provider=ikhokha&ref=${payment.id}`,
        failurePageUrl: `${origin}/dashboard/billing?payment=failed&provider=ikhokha&ref=${payment.id}`,
        cancelUrl: `${origin}/dashboard/billing?payment=cancelled&provider=ikhokha&ref=${payment.id}`,
      },
    };

    const rawBody = JSON.stringify(payload);
    const signaturePayload = jsStringEscape(API_PATH + rawBody);
    const signature = createHmac("sha256", appSecret.trim()).update(signaturePayload).digest("hex");
    const response = await fetch(`https://api.ikhokha.com${API_PATH}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "IK-APPID": appId.trim(),
        "IK-SIGN": signature,
      },
      body: rawBody,
      cache: "no-store",
    });

    const result = await response.json();
    if (!response.ok || result.responseCode !== "00" || typeof result.paylinkUrl !== "string") {
      await admin.from("platform_subscription_payments")
        .update({ status: "failed", provider_payload: result })
        .eq("id", payment.id);
      await admin.from("store_subscriptions")
        .update({ status: "past_due" })
        .eq("id", subscription.id);
      return NextResponse.json({ error: "iKhokha could not create the payment link." }, { status: 502 });
    }

    await admin.from("platform_subscription_payments")
      .update({ provider_payload: { paylinkID: result.paylinkID, externalTransactionID } })
      .eq("id", payment.id);

    return NextResponse.json({ url: result.paylinkUrl });
  } catch (error) {
    console.error("Platform iKhokha checkout failed", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to start iKhokha checkout." },
      { status: 500 },
    );
  }
}
