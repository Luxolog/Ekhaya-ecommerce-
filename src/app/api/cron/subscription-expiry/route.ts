import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("process_expired_platform_subscriptions");
  if (error) {
    console.error("Subscription expiry processing failed:", error.message);
    return NextResponse.json({ error: "Subscription expiry processing failed." }, { status: 500 });
  }

  return NextResponse.json({ success: true, result: data });
}
