import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

// The return reference is a random per-payment bearer token, not the database
// transaction UUID. This prevents public enumeration of payment rows by ID.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const ref = url.searchParams.get("ref");
  if (!ref || !/^[0-9a-f-]{36}$/i.test(ref)) {
    return NextResponse.json({ error: "Invalid payment reference." }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("payment_transactions")
      .select("status,amount,currency,created_at")
      .eq("provider", "payfast")
      .eq("provider_payload->>merchant_payment_id", ref)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ error: "Payment reference not found." }, { status: 404 });
    }

    // The random payment reference is a bearer capability. Limit public status
    // disclosure to the checkout recovery window; older references require
    // the customer to contact the store rather than exposing transaction data.
    const createdAt = Date.parse(data.created_at);
    const referenceMaxAgeMs = 24 * 60 * 60 * 1000;
    if (!Number.isFinite(createdAt) || Date.now() - createdAt > referenceMaxAgeMs || createdAt > Date.now() + 60_000) {
      return NextResponse.json({ error: "This payment reference has expired. Please contact the store for assistance." }, { status: 410, headers: { "Cache-Control": "no-store, private" } });
    }

    return NextResponse.json({
      status: data.status,
      amount: data.amount,
      currency: data.currency
    }, { headers: { "Cache-Control": "no-store, private" } });
  } catch {
    return NextResponse.json({ error: "Payment status is temporarily unavailable." }, { status: 503 });
  }
}
