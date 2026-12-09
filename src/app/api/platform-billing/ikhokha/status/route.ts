import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createIkoPathSignature } from "@/lib/ikhokha-signature.mjs";

export const runtime = "nodejs";

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const appId = process.env.IKHOKHA_APP_ID?.trim();
  const appSecret = process.env.IKHOKHA_APP_SECRET?.trim();
  if (!appId || !appSecret || process.env.IKHOKHA_ENVIRONMENT !== "live") {
    return NextResponse.json({ error: "iKhokha payment status checking is not configured." }, { status: 503 });
  }

  const admin = createAdminClient();
  const { data: payment, error: paymentError } = await admin
    .from("platform_subscription_payments")
    .select("id,subscription_id,amount,status,provider_transaction_id,provider_payload")
    .eq("user_id", user.id)
    .eq("provider", "ikhokha")
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (paymentError) return NextResponse.json({ error: "Unable to load the pending payment." }, { status: 500 });
  if (!payment) return NextResponse.json({ error: "No pending iKhokha payment was found." }, { status: 404 });

  const providerPayload = (payment.provider_payload ?? {}) as Record<string, unknown>;
  const paylinkId = String(providerPayload.paylinkID ?? payment.provider_transaction_id ?? "");
  if (!paylinkId) return NextResponse.json({ error: "The pending payment is missing its iKhokha reference." }, { status: 409 });

  const statusUrl = new URL("https://api.ikhokha.com/public-api/v1/api/getStatus/external");
  statusUrl.searchParams.set("externalReference", payment.id);
  let statusResponse: Response;
  try {
    statusResponse = await fetch(statusUrl, {
      headers: {
        "IK-APPID": appId,
        "IK-SIGN": createIkoPathSignature(statusUrl.pathname + statusUrl.search, appSecret),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    return NextResponse.json({ error: "iKhokha could not be reached. Try again shortly." }, { status: 502 });
  }

  if (!statusResponse.ok) return NextResponse.json({ error: "iKhokha status lookup failed. Try again shortly." }, { status: 502 });
  const verified = await statusResponse.json().catch(() => null) as Record<string, unknown> | null;
  const verifiedAmount = Number(verified?.amount) / 100;

  if (
    String(verified?.paylinkID ?? "") !== paylinkId ||
    !Number.isFinite(verifiedAmount) ||
    Math.abs(verifiedAmount - Number(payment.amount)) > 0.01
  ) {
    return NextResponse.json({ error: "The iKhokha status response did not match this payment." }, { status: 409 });
  }

  if (verified?.status === "PAID") {
    const { data: confirmed, error: confirmError } = await admin.rpc("confirm_platform_subscription_ikhokha", {
      p_payment_id: payment.id,
      p_provider_transaction_id: paylinkId,
      p_amount: verifiedAmount,
      p_payload: { ikhokha_status_check: verified },
    });
    if (confirmError) return NextResponse.json({ error: "Payment was verified but plan activation failed. Contact support." }, { status: 500 });
    if (!confirmed) return NextResponse.json({ error: "Payment confirmation was already processed or is no longer pending." }, { status: 409 });
    return NextResponse.json({ status: "paid" });
  }

  if (["FAILED", "CANCELLED", "EXPIRED"].includes(String(verified?.status ?? "").toUpperCase())) {
    const { error: updatePaymentError } = await admin
      .from("platform_subscription_payments")
      .update({ status: "failed", provider_payload: { ...providerPayload, ikhokha_status_check: verified }, updated_at: new Date().toISOString() })
      .eq("id", payment.id)
      .eq("status", "pending");
    const { error: updateSubscriptionError } = await admin
      .from("store_subscriptions")
      .update({ status: "cancelled", updated_at: new Date().toISOString() })
      .eq("id", payment.subscription_id)
      .eq("status", "pending");
    if (updatePaymentError || updateSubscriptionError) {
      return NextResponse.json({ error: "The failed payment status could not be saved." }, { status: 500 });
    }
    return NextResponse.json({ status: "failed" });
  }

  return NextResponse.json({ status: "pending" });
}
