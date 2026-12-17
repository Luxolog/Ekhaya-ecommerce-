import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request: NextRequest) {
  const storeSlug = (request.nextUrl.searchParams.get("store") ?? "").trim().toLowerCase();
  const serviceProductId = (request.nextUrl.searchParams.get("service") ?? "").trim();
  const date = (request.nextUrl.searchParams.get("date") ?? "").trim();

  if (!/^[a-z0-9][a-z0-9-]{1,99}$/.test(storeSlug) ||
      !UUID_PATTERN.test(serviceProductId) || !DATE_PATTERN.test(date) ||
      !Number.isFinite(Date.parse(date + "T00:00:00Z"))) {
    return NextResponse.json({ error: "Please select a valid business, service and date." }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("get_public_service_booking_slots", {
      p_store_slug: storeSlug,
      p_service_product_id: serviceProductId,
      p_date: date,
    });
    if (error) {
      return NextResponse.json({ error: "Availability is temporarily unavailable." }, { status: 503 });
    }
    const slots = (data ?? []).map((slot) => ({
      startsAt: slot.slot_start,
      endsAt: slot.slot_end,
    }));
    return NextResponse.json({ date, slots }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Booking service is not configured yet." }, { status: 503 });
  }
}
