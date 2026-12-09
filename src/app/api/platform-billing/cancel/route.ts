import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await createClient();
  const { data: userData } = await session.auth.getUser();
  const user = userData.user;
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const body = await request.json().catch(() => null) as { cancelAtPeriodEnd?: unknown } | null;
  if (typeof body?.cancelAtPeriodEnd !== "boolean") {
    return NextResponse.json({ error: "A valid cancellation choice is required." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: subscription, error } = await admin.from("store_subscriptions")
    .select("id,plan_code,status,current_period_end,billing_provider")
    .eq("user_id", user.id)
    .neq("plan_code", "free")
    .in("status", ["active", "trialing"])
    .order("created_at", { ascending: false })
    .limit(1).maybeSingle();

  if (error || !subscription) return NextResponse.json({ error: "No active paid plan was found." }, { status: 404 });
  if (subscription.billing_provider === "ikhokha") {
    return NextResponse.json({ error: "iKhokha plans are one-off payments and expire automatically; there is no recurring charge to cancel." }, { status: 409 });
  }
  if (!subscription.current_period_end) {
    return NextResponse.json({ error: "This subscription has no scheduled period end. Contact support to change it." }, { status: 409 });
  }

  const { error: updateError } = await admin.from("store_subscriptions")
    .update({ cancel_at_period_end: body.cancelAtPeriodEnd, updated_at: new Date().toISOString() })
    .eq("id", subscription.id).eq("user_id", user.id).eq("status", subscription.status);
  if (updateError) return NextResponse.json({ error: "Could not update the subscription. Please retry." }, { status: 500 });

  return NextResponse.json({ success: true, cancelAtPeriodEnd: body.cancelAtPeriodEnd, currentPeriodEnd: subscription.current_period_end });
}
