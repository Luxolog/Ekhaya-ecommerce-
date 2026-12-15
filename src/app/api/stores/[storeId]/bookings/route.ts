import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const allowedStatuses = new Set(["requested", "confirmed", "in_progress", "completed", "cancelled", "no_show"]);

export async function PATCH(request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

  const body = await request.json().catch(() => null) as { bookingId?: string; status?: string } | null;
  if (!body || typeof body.bookingId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.bookingId) ||
      typeof body.status !== "string" || !allowedStatuses.has(body.status)) {
    return NextResponse.json({ error: "Choose a valid booking status." }, { status: 400 });
  }

  // RLS authorises only the store owner/admin/manager to update this store's bookings.
  const db = supabase as any;
  const { data, error } = await db.from("service_bookings")
    .update({ status: body.status, cancelled_at: body.status === "cancelled" ? new Date().toISOString() : null })
    .eq("id", body.bookingId)
    .eq("store_id", storeId)
    .select("id,status")
    .maybeSingle();

  if (error) return NextResponse.json({ error: "We could not update this booking. Check that the booking module migration is installed and that you manage this store." }, { status: 400 });
  if (!data) return NextResponse.json({ error: "Booking not found or you do not have permission to update it." }, { status: 404 });
  return NextResponse.json({ success: true, booking: data });
}
