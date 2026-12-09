import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createIkoSignature } from "@/lib/ikhokha-signature.mjs";

export const runtime = "nodejs";

const IKHOKHA_ENDPOINT = "https://api.ikhokha.com/public-api/v1/api/payment";
const CALLBACK_PATH = "/api/platform-billing/ikhokha/webhook";

async function markPaymentFailed(admin: ReturnType<typeof createAdminClient>, paymentId: string, subscriptionId: string, payload: unknown) {
  await admin.from("platform_subscription_payments")
    .update({ status: "failed", provider_payload: payload, updated_at: new Date().toISOString() })
    .eq("id", paymentId).eq("status", "pending");
  await admin.from("store_subscriptions")
    .update({ status: "cancelled", updated_at: new Date().toISOString() })
    .eq("id", subscriptionId).eq("status", "pending");
}

export async function POST(request: Request) {
  const session = await createClient();
  const { data: userData } = await session.auth.getUser();
  const user = userData.user;
  if (!user) return NextResponse.json({ error: "Please sign in to manage your subscription." }, { status: 401 });
  if (!user.email_confirmed_at) return NextResponse.json({ error: "Verify your email before upgrading your plan." }, { status: 403 });

  const body = await request.json().catch(() => null) as { planCode?: unknown } | null;
  if (typeof body?.planCode !== "string" || !/^[a-z0-9_-]{2,40}$/.test(body.planCode)) {
    return NextResponse.json({ error: "Choose a valid subscription plan." }, { status: 400 });
  }

  const appId = process.env.IKHOKHA_APP_ID;
  const appSecret = process.env.IKHOKHA_APP_SECRET;
  if (!appId || !appSecret) {
    return NextResponse.json({ error: "iKhokha online payments are not configured for this environment." }, { status: 503 });
  }
  if (process.env.IKHOKHA_ENVIRONMENT !== "live" || process.env.IKHOKHA_ALLOW_LIVE_PAYMENTS !== "true") {
    return NextResponse.json({ error: "iKhokha live checkout is disabled pending explicit owner approval." }, { status: 503 });
  }

  const admin = createAdminClient();
  const { data: plan, error: planError } = await admin.from("plans")
    .select("code,name,monthly_price_zar,is_active")
    .eq("code", body.planCode).eq("is_active", true).maybeSingle();
  if (planError || !plan) return NextResponse.json({ error: "The selected plan is unavailable." }, { status: 404 });

  const monthlyPrice = Number(plan.monthly_price_zar);
  if (!Number.isFinite(monthlyPrice) || monthlyPrice <= 0) {
    return NextResponse.json({ error: "The Free plan does not require payment." }, { status: 400 });
  }

  const { data: pending } = await admin.from("platform_subscription_payments")
    .select("id,subscription_id,provider_payload")
    .eq("user_id", user.id).eq("provider", "ikhokha").eq("status", "pending")
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (pending) {
    const pendingPayload = (pending.provider_payload ?? {}) as Record<string, unknown>;
    if (typeof pendingPayload.paylinkUrl === "string") {
      return NextResponse.json({
        error: "You already have an iKhokha payment pending. Continue that payment before starting another.",
        pending: true,
      }, { status: 409 });
    }
    await markPaymentFailed(admin, pending.id, pending.subscription_id, { reason: "Superseded before checkout link was created." });
  }

  const { data: subscription, error: subscriptionError } = await admin.from("store_subscriptions")
    .insert({
      user_id: user.id,
      plan_code: plan.code,
      status: "pending",
      billing_provider: "ikhokha",
      current_period_start: null,
      current_period_end: null,
      cancel_at_period_end: false,
    })
    .select("id").single();
  if (subscriptionError || !subscription) {
    return NextResponse.json({ error: "Could not start the subscription. Please retry." }, { status: 500 });
  }

  const { data: payment, error: paymentError } = await admin.from("platform_subscription_payments")
    .insert({
      subscription_id: subscription.id,
      user_id: user.id,
      provider: "ikhokha",
      amount: monthlyPrice,
      currency: "ZAR",
      status: "pending",
      provider_payload: { planCode: plan.code },
    })
    .select("id").single();
  if (paymentError || !payment) {
    await admin.from("store_subscriptions").update({ status: "cancelled" }).eq("id", subscription.id);
    return NextResponse.json({ error: "Could not create the payment record. Please retry." }, { status: 500 });
  }

  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://hub.ekhayatech.co.za").replace(/\/+$/, "");
  const callbackUrl = baseUrl + CALLBACK_PATH;
  const requestBody = {
    entityID: appId,
    externalEntityID: user.id,
    amount: Math.round(monthlyPrice * 100),
    currency: "ZAR",
    requesterUrl: baseUrl + "/dashboard/billing",
    mode: "live",
    externalTransactionID: payment.id,
    paymentReference: "EKHAYA-" + payment.id.slice(0, 8).toUpperCase(),
    description: "Ekhaya Hub " + plan.name + " plan - 30 days",
    urls: {
      callbackUrl,
      successPageUrl: baseUrl + "/dashboard/billing?payment=success&paymentId=" + payment.id,
      failurePageUrl: baseUrl + "/dashboard/billing?payment=failed&paymentId=" + payment.id,
      cancelUrl: baseUrl + "/dashboard/billing?payment=cancelled&paymentId=" + payment.id,
    },
  };

  try {
    const signature = createIkoSignature(new URL(IKHOKHA_ENDPOINT).pathname, requestBody, appSecret);
    const response = await fetch(IKHOKHA_ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json", "IK-APPID": appId, "IK-SIGN": signature },
      body: JSON.stringify(requestBody),
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    const providerPayload = await response.json().catch(() => ({})) as Record<string, unknown>;
    const paylinkId = String(providerPayload.paylinkID ?? "");
    const checkoutUrl = typeof providerPayload.paylinkUrl === "string" ? providerPayload.paylinkUrl : "";
    let trustedCheckoutUrl = "";
    try {
      const parsed = new URL(checkoutUrl);
      const allowedHost = ["ikhokha.com", "ikhokha.co.za", "ikhokha.red"].some(
        (suffix) => parsed.hostname === suffix || parsed.hostname.endsWith("." + suffix),
      );
      if (parsed.protocol === "https:" && allowedHost) trustedCheckoutUrl = parsed.toString();
    } catch { /* Reject malformed provider URLs. */ }
    if (!response.ok || String(providerPayload.responseCode) !== "00" || !paylinkId || !trustedCheckoutUrl) {
      await markPaymentFailed(admin, payment.id, subscription.id, providerPayload);
      return NextResponse.json({ error: "iKhokha could not create the payment link. No subscription has been activated." }, { status: 502 });
    }

    const { error: updateError } = await admin.from("platform_subscription_payments")
      .update({
        provider_transaction_id: paylinkId,
        provider_payload: { ...providerPayload, paylinkID: paylinkId, paylinkUrl: trustedCheckoutUrl, externalTransactionID: payment.id },
        updated_at: new Date().toISOString(),
      })
      .eq("id", payment.id).eq("status", "pending");
    if (updateError) {
      await markPaymentFailed(admin, payment.id, subscription.id, { reason: "Could not persist iKhokha payment link." });
      return NextResponse.json({ error: "The payment link was created but could not be safely recorded. Contact support before retrying." }, { status: 500 });
    }

    return NextResponse.json({ checkoutUrl: trustedCheckoutUrl, paymentId: payment.id });
  } catch (error) {
    await markPaymentFailed(admin, payment.id, subscription.id, { reason: error instanceof Error ? error.message : "iKhokha request failed" });
    return NextResponse.json({ error: "Unable to connect to iKhokha. No subscription has been activated." }, { status: 502 });
  }
}
