import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST() {
  try {
    const session = await createClient();
    const { data: { user } } = await session.auth.getUser();
    if (!user) return NextResponse.json({ error: "Please sign in to manage your subscription." }, { status: 401 });
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) return NextResponse.json({ error: "Paystack is not configured yet." }, { status: 503 });

    const admin = createAdminClient();
    const { data: subscription, error } = await admin.from("store_subscriptions")
      .select("provider_subscription_reference,status")
      .eq("user_id", user.id)
      .eq("billing_provider", "paystack")
      .in("status", ["active","past_due"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !subscription?.provider_subscription_reference) {
      return NextResponse.json({ error: "No active Paystack subscription was found." }, { status: 404 });
    }

    const response = await fetch(
      `https://api.paystack.co/subscription/${encodeURIComponent(subscription.provider_subscription_reference)}/manage/link`,
      { headers: { Authorization: `Bearer ${secret}`, Accept: "application/json" }, cache: "no-store" },
    );
    const result = await response.json().catch(() => null);
    if (!response.ok || result?.status !== true || typeof result?.data?.link !== "string") {
      return NextResponse.json({ error: "Paystack could not create a subscription management link." }, { status: 502 });
    }
    return NextResponse.json({ url: result.data.link });
  } catch (error) {
    console.error("Paystack subscription management link failed", error);
    return NextResponse.json({ error: "Unable to open Paystack subscription management." }, { status: 500 });
  }
}
