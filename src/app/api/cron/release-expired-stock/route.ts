import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function authorised(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const supplied = request.headers.get("authorization") || "";
  return supplied === `Bearer ${secret}`;
}

export async function POST(request: Request) {
  if (!authorised(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({})) as { limit?: unknown };
  const limit = body.limit === undefined ? 100 : Number(body.limit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 1000) {
    return NextResponse.json({ error: "Batch limit must be an integer between 1 and 1000." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("release_expired_order_stock_reservations", {
    p_limit: limit,
  });
  if (error) {
    console.error("Expired stock reservation release failed", error);
    return NextResponse.json({ error: "Expired reservations could not be released." }, { status: 500 });
  }

  return NextResponse.json({ success: true, releasedReservations: Number(data ?? 0) });
}
