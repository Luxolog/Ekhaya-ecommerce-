import { NextRequest, NextResponse } from "next/server";
import "server-only";
import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const maxDuration = 60;

function authorised(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!secret || !supplied) return false;
  const expected = Buffer.from(secret);
  const actual = Buffer.from(supplied);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function POST(request: NextRequest) {
  if (!authorised(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = createAdminClient() as unknown as { rpc: (name: string, args: Record<string, unknown>) => Promise<{ data: number | null; error: { message: string } | null }> };
  const [expiry, dispatch] = await Promise.all([
    db.rpc("expire_stale_payfast_reservations", { p_cutoff: new Date().toISOString() }),
    db.rpc("dispatch_paid_order_fulfillment_events", { p_batch_size: 50 }),
  ]);
  if (expiry.error || dispatch.error) {
    console.error("PayFast reconciliation failed", {
      reservationFailed: Boolean(expiry.error),
      dispatchFailed: Boolean(dispatch.error),
    });
    return NextResponse.json({
      error: "PayFast reconciliation did not complete.",
    }, { status: 500 });
  }
  return NextResponse.json({
    released_reservations: expiry.data ?? 0,
    dispatched_fulfillment_events: dispatch.data ?? 0,
  });
}

export async function GET(request: NextRequest) {
  return POST(request);
}