import { NextResponse } from "next/server";
import { activatePlatformSubscription } from "@/lib/paystack/platform-billing";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const reference = url.searchParams.get("reference") || url.searchParams.get("trxref");
  const destination = new URL("/dashboard/billing", new URL(request.url).origin);
  if (!reference) {
    destination.searchParams.set("payment", "missing_reference");
    return NextResponse.redirect(destination);
  }
  try {
    await activatePlatformSubscription(reference);
    destination.searchParams.set("payment", "verified");
  } catch {
    destination.searchParams.set("payment", "pending_verification");
  }
  return NextResponse.redirect(destination);
}
