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
      .select("status,amount,currency")
      .eq("provider", "payfast")
      .eq("provider_payload->>merchant_payment_id", ref)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ error: "Payment reference not found." }, { status: 404 });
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
