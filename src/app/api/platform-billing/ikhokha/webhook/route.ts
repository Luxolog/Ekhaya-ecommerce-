import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createIkoPathSignature, verifyIkoWebhookSignature } from "@/lib/ikhokha-signature.mjs";

export const runtime = "nodejs";

const CALLBACK_PATH = "/api/platform-billing/ikhokha/webhook";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const appId = process.env.IKHOKHA_APP_ID;
  const appSecret = process.env.IKHOKHA_APP_SECRET;
  const receivedAppId = request.headers.get("ik-appid");
  const receivedSignature = request.headers.get("ik-sign");
  if (!appId || !appSecret || receivedAppId !== appId || !receivedSignature) {
    return NextResponse.json({ error: "Invalid iKhokha callback credentials." }, { status: 401 });
  }

  const rawBody = await request.text();
  let payload: Record<string, unknown>;
  try {
    const parsed = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid payload");
    payload = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid callback payload." }, { status: 400 });
  }

  if (!verifyIkoWebhookSignature(CALLBACK_PATH, payload, appSecret, receivedSignature)) {
    return NextResponse.json({ error: "Invalid iKhokha callback signature." }, { status: 401 });
  }

  const paymentId = typeof payload.externalTransactionID === "string" ? payload.externalTransactionID : "";
  const paylinkId = typeof payload.paylinkID === "string" ? payload.paylinkID : String(payload.paylinkID ?? "");
  if (!UUID_PATTERN.test(paymentId) || !paylinkId) {
    return NextResponse.json({ error: "Missing payment reference in iKhokha callback." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: payment, error } = await admin.from("platform_subscription_payments")
    .select("id,subscription_id,user_id,amount,status,provider_transaction_id,provider_payload")
    .eq("id", paymentId).eq("provider", "ikhokha").maybeSingle();
  if (error || !payment) return NextResponse.json({ error: "Payment reference was not found." }, { status: 404 });

  if (payment.status === "succeeded" && payment.provider_transaction_id === paylinkId) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  const providerPayload = (payment.provider_payload ?? {}) as Record<string, unknown>;
  if (payment.status !== "pending" || String(providerPayload.paylinkID ?? "") !== paylinkId) {
    return NextResponse.json({ error: "Callback does not match a pending iKhokha payment." }, { status: 409 });
  }

  const status = String(payload.status ?? "").toUpperCase();
  const responseCode = String(payload.responseCode ?? "");
  if (status === "SUCCESS" && responseCode === "00") {
    const statusUrl = new URL("https://api.ikhokha.com/public-api/v1/api/getStatus/external");
    statusUrl.searchParams.set("externalReference", paymentId);
    const statusResponse = await fetch(statusUrl, {
      headers: {
        "IK-APPID": appId,
        "IK-SIGN": createIkoPathSignature(statusUrl.pathname + statusUrl.search, appSecret),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!statusResponse.ok) {
      return NextResponse.json({ error: "iKhokha payment status could not be verified yet." }, { status: 502 });
    }
    const verified = await statusResponse.json().catch(() => null) as Record<string, unknown> | null;
    const verifiedAmount = Number(verified?.amount) / 100;
    if (
      String(verified?.paylinkID ?? "") !== paylinkId ||
      !Number.isFinite(verifiedAmount) ||
      Math.abs(verifiedAmount - Number(payment.amount)) > 0.01
    ) {
      return NextResponse.json({ error: "iKhokha payment verification did not match the pending payment." }, { status: 409 });
    }
    if (verified?.status !== "PAID") {
      return NextResponse.json({ error: "iKhokha has not confirmed settlement yet. The callback can be retried." }, { status: 503 });
    }

    const { data: confirmed, error: confirmError } = await admin.rpc("confirm_platform_subscription_ikhokha", {
      p_payment_id: payment.id,
      p_provider_transaction_id: paylinkId,
      p_amount: verifiedAmount,
      p_payload: { ikhokha_callback: payload, ikhokha_verified: verified },
    });
    if (confirmError) {
      console.error("iKhokha subscription confirmation failed:", confirmError.message);
      return NextResponse.json({ error: "Payment confirmation could not be completed." }, { status: 500 });
    }
    if (confirmed !== true) return NextResponse.json({ error: "Payment confirmation did not match the pending subscription." }, { status: 409 });
    return NextResponse.json({ received: true, confirmed: true });
  }

  if (["FAILED", "FAILURE", "CANCELLED", "CANCELED"].includes(status) || responseCode !== "00") {
    await admin.from("platform_subscription_payments")
      .update({ status: "failed", provider_payload: payload, updated_at: new Date().toISOString() })
      .eq("id", payment.id).eq("status", "pending");
    await admin.from("store_subscriptions")
      .update({ status: "cancelled", updated_at: new Date().toISOString() })
      .eq("id", payment.subscription_id).eq("status", "pending");
    return NextResponse.json({ received: true, confirmed: false });
  }

  return NextResponse.json({ error: "Unsupported iKhokha callback status." }, { status: 400 });
}
