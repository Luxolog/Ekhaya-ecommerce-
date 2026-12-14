import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function jsStringEscape(value: string) {
  return value.replace(/[\\\"']/g, "\\$&").replace(/\u0000/g, "\\0");
}

function signPayload(pathAndBody: string, secret: string) {
  return createHmac("sha256", secret.trim()).update(jsStringEscape(pathAndBody)).digest("hex");
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a.toLowerCase());
  const y = Buffer.from(b.toLowerCase());
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const appId = process.env.IKHOKHA_APP_ID || "";
    const secret = process.env.IKHOKHA_APP_SECRET || "";
    const suppliedAppId = request.headers.get("ik-appid") || "";
    const suppliedSignature = request.headers.get("ik-sign") || "";
    if (!appId || !secret || suppliedAppId !== appId || !suppliedSignature) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const callbackPath = new URL(request.url).pathname;
    const callbackBody = JSON.parse(rawBody) as Record<string, unknown>;
    delete callbackBody.text;
    const expected = signPayload(callbackPath + JSON.stringify(callbackBody), secret);
    if (!safeEqual(suppliedSignature, expected)) {
      return new NextResponse("Invalid callback signature", { status: 400 });
    }

    const data = callbackBody as {
      paylinkID?: string;
      status?: string;
      externalTransactionID?: string;
      responseCode?: string;
    };
    if (!data.paylinkID || !data.externalTransactionID || !data.status) {
      return new NextResponse("Missing callback fields", { status: 400 });
    }

    const admin = createAdminClient();
    const { data: payment, error } = await admin
      .from("platform_subscription_payments")
      .select("id,subscription_id,amount,status,provider_payload")
      .eq("provider", "ikhokha")
      .eq("merchant_payment_id", data.externalTransactionID)
      .maybeSingle();

    if (error || !payment) return new NextResponse("Unknown payment reference", { status: 404 });

    if (data.status === "FAILURE") {
      if (payment.status === "pending") {
        await admin.from("platform_subscription_payments")
          .update({
            status: "failed",
            provider_payload: { ...((payment.provider_payload || {}) as object), ikhokha_callback: data },
          })
          .eq("id", payment.id);
        await admin.from("store_subscriptions")
          .update({ status: "past_due" })
          .eq("id", payment.subscription_id)
          .eq("status", "pending");
      }
      return new NextResponse("OK", { status: 200 });
    }

    if (data.status !== "SUCCESS" || data.responseCode !== "00") {
      return new NextResponse("Payment not successful", { status: 400 });
    }

    // Verify the payment independently with iKhokha before granting paid access.
    const statusUrl = new URL("https://api.ikhokha.com/public-api/v1/api/getStatus/external");
    statusUrl.searchParams.set("externalReference", data.externalTransactionID);
    const statusResponse = await fetch(statusUrl, {
      headers: {
        "IK-APPID": appId,
        "IK-SIGN": signPayload(statusUrl.pathname + statusUrl.search, secret),
      },
      cache: "no-store",
    });
    if (!statusResponse.ok) {
      return new NextResponse("Could not verify payment with iKhokha", { status: 502 });
    }

    const verified = await statusResponse.json();
    const amount = Number(verified.amount) / 100;
    if (
      verified.status !== "PAID" ||
      verified.paylinkID !== data.paylinkID ||
      !Number.isFinite(amount) ||
      Math.abs(amount - Number(payment.amount)) > 0.01
    ) {
      return new NextResponse("Payment verification mismatch", { status: 400 });
    }

    const { data: confirmed, error: confirmError } = await admin.rpc(
      "confirm_platform_subscription_ikhokha",
      {
        p_payment_id: payment.id,
        p_provider_transaction_id: data.paylinkID,
        p_amount: amount,
        p_payload: { ikhokha_callback: data, ikhokha_verified: verified },
      },
    );
    if (confirmError || confirmed !== true) {
      return new NextResponse("Payment could not be confirmed", { status: 409 });
    }

    return new NextResponse("OK", { status: 200 });
  } catch (error) {
    console.error("Platform iKhokha callback failed", error);
    return new NextResponse("Callback processing failed", { status: 500 });
  }
}
