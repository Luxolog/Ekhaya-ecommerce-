import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type HoursInput = { weekday: number; opensAt: string; closesAt: string; interval: number; active: boolean };

export async function GET(_request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  const { data, error } = await (db as any).from("service_booking_hours")
    .select("weekday,opens_at,closes_at,slot_interval_minutes,is_active")
    .eq("store_id", storeId).order("weekday");
  if (error) return NextResponse.json({ error: "Booking hours are unavailable. Confirm the booking module migration is installed." }, { status: 503 });
  return NextResponse.json({ hours: data ?? [] });
}

export async function PUT(request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

  const body = await request.json().catch(() => null) as { hours?: HoursInput[] } | null;
  if (!body || !Array.isArray(body.hours) || body.hours.length !== 7) {
    return NextResponse.json({ error: "Provide all seven days of opening hours." }, { status: 400 });
  }
  const seen = new Set<number>();
  for (const item of body.hours) {
    if (!Number.isInteger(item.weekday) || item.weekday < 0 || item.weekday > 6 || seen.has(item.weekday) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(item.opensAt) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(item.closesAt) ||
      item.closesAt <= item.opensAt || ![15,30,60].includes(item.interval) || typeof item.active !== "boolean") {
      return NextResponse.json({ error: "Check each day's times and slot interval. Closing must be after opening." }, { status: 400 });
    }
    seen.add(item.weekday);
  }

  const rows = body.hours.map((item) => ({
    store_id: storeId, weekday: item.weekday, opens_at: item.opensAt,
    closes_at: item.closesAt, slot_interval_minutes: item.interval, is_active: item.active,
  }));
  const { error } = await (db as any).from("service_booking_hours")
    .upsert(rows, { onConflict: "store_id,weekday" });
  if (error) return NextResponse.json({ error: "Could not save hours. Ensure you manage this store and the booking migration is installed." }, { status: 400 });
  return NextResponse.json({ success: true });
}
