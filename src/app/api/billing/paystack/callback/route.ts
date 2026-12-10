import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function billingUrl(request: Request, status: "return" | "failed") {
  const origin = process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : new URL(request.url).origin);
  const url = new URL("/dashboard/billing", origin);
  url.searchParams.set("payment", status);
  url.searchParams.set("provider", "paystack");
  return url;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const reference = url.searchParams.get("reference") || url.searchParams.get("trxref") || "";
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret || !reference || reference.length > 100) {
    return NextResponse.redirect(billingUrl(request, "failed"));
  }

  try {
    const admin = createAdminClient();
    const { data: payment, error: paymentError } = await admin
      .from("platform_subscription_payments")
      .select("id,subscription_id,user_id,merchant_payment_id,amount,currency,status")
      .eq("provider", "paystack")
      .eq("merchant_payment_id", reference)
      .maybeSingle();
    if (paymentError || !payment) return NextResponse.redirect(billingUrl(request, "failed"));

    const response = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${secret}`, Accept: "application/json" }, cache: "no-store" },
    );
    const result = await response.json().catch(() => null);
    const data = result?.data;
    const expectedAmount = Math.round(Number(payment.amount) * 100);
    if (
      !response.ok ||
      result?.status !== true ||
      data?.status !== "success" ||
      data?.reference !== reference ||
      data?.currency !== "ZAR" ||
      Number(data?.amount) !== expectedAmount
    ) {
      return NextResponse.redirect(billingUrl(request, "failed"));
    }

    const subscription = data.subscription && typeof data.subscription === "object" ? data.subscription : {};
    const customer = data.customer && typeof data.customer === "object" ? data.customer : {};
    const periodEnd = typeof subscription.next_payment_date === "string"
      ? subscription.next_payment_date
      : null;
    const providerTransactionId = data.id !== undefined ? String(data.id) : reference;
    const { data: confirmed, error: confirmError } = await admin.rpc(
      "confirm_platform_subscription_paystack",
      {
        p_payment_id: payment.id,
        p_provider_transaction_id: providerTransactionId,
        p_amount: Number(data.amount) / 100,
        p_payload: {
          reference,
          transaction_id: providerTransactionId,
          status: data.status,
          amount: data.amount,
          currency: data.currency,
          subscription_code: typeof subscription.subscription_code === "string" ? subscription.subscription_code : null,
          customer_code: typeof customer.customer_code === "string" ? customer.customer_code : null,
        },
        p_subscription_reference: typeof subscription.subscription_code === "string" ? subscription.subscription_code : null,
        p_customer_reference: typeof customer.customer_code === "string" ? customer.customer_code : null,
        p_period_end: periodEnd,
      },
    );
    if (confirmError || confirmed !== true) {
      console.error("Paystack callback could not confirm payment", confirmError);
      return NextResponse.redirect(billingUrl(request, "failed"));
    }
    return NextResponse.redirect(billingUrl(request, "return"));
  } catch (error) {
    console.error("Paystack callback verification failed", error);
    return NextResponse.redirect(billingUrl(request, "failed"));
  }
}
