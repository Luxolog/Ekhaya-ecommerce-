import { NextResponse } from "next/server";
import { activatePlatformSubscription, verifyPaystackWebhook } from "@/lib/paystack/platform-billing";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const rawBody = await request.text();
  if (!verifyPaystackWebhook(rawBody, request.headers)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }
  let event: { event?: string; data?: { reference?: string } };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }
  if (event.event === "charge.success" && event.data?.reference) {
    try {
      await activatePlatformSubscription(event.data.reference);
    } catch (error) {
      console.error("Paystack billing webhook processing failed:", error);
      return NextResponse.json({ error: "Webhook could not be processed." }, { status: 500 });
    }
  }
  return NextResponse.json({ received: true });
}
