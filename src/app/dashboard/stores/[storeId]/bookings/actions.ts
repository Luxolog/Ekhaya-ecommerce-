"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const transitions: Record<string, readonly string[]> = {
  requested: ["confirmed", "declined", "cancelled"],
  confirmed: ["in_progress", "cancelled"],
  in_progress: ["completed", "cancelled"],
  completed: [], cancelled: [], declined: [],
};

function parseSouthAfricanLocalDateTime(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) throw new Error("Choose a valid local date and time.");
  const parsed = new Date(`${value}:00+02:00`);
  if (!Number.isFinite(parsed.getTime())) throw new Error("Choose a valid local date and time.");
  return parsed;
}

async function authorize(storeId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Please sign in to manage bookings.");
  const [{ data: store }, { data: member }] = await Promise.all([
    supabase.from("stores").select("id,owner_user_id").eq("id", storeId).maybeSingle(),
    supabase.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle(),
  ]);
  if (!store || (store.owner_user_id !== user.id && !["owner", "admin", "manager"].includes(member?.role ?? ""))) {
    throw new Error("You do not have permission to manage this store.");
  }
  return supabase as any;
}

export async function updateBookingStatus(storeId: string, bookingId: string, status: string) {
  const supabase = await authorize(storeId);
  const { data: current, error: readError } = await supabase.from("service_bookings").select("status").eq("id", bookingId).eq("store_id", storeId).maybeSingle();
  if (readError || !current) throw new Error("Booking not found.");
  if (!transitions[current.status]?.includes(status)) throw new Error(`Cannot move a ${current.status} booking to ${status}.`);
  const { error } = await supabase.from("service_bookings").update({ status, updated_at: new Date().toISOString() }).eq("id", bookingId).eq("store_id", storeId).eq("status", current.status);
  if (error) throw new Error("Could not update booking status.");
  revalidatePath(`/dashboard/stores/${storeId}/bookings`);
}

export async function saveBookingHours(storeId: string, fd: FormData) {
  const supabase = await authorize(storeId);
  const weekday = Number(fd.get("weekday"));
  const opensAt = String(fd.get("opens_at") ?? "");
  const closesAt = String(fd.get("closes_at") ?? "");
  const interval = Number(fd.get("slot_interval_minutes"));
  const active = fd.get("is_active") === "on";
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6 ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(opensAt) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(closesAt) ||
      closesAt <= opensAt || !Number.isInteger(interval) || interval < 5 || interval > 240) {
    throw new Error("Check weekday, opening/closing times and slot interval.");
  }
  const { error } = await supabase.from("service_booking_hours").upsert({
    store_id: storeId, weekday, opens_at: opensAt, closes_at: closesAt,
    slot_interval_minutes: interval, is_active: active, updated_at: new Date().toISOString(),
  }, { onConflict: "store_id,weekday" });
  if (error) throw new Error("Could not save booking hours. Confirm the booking database migration is applied.");
  revalidatePath(`/dashboard/stores/${storeId}/bookings`);
}

export async function addBookingBlackout(storeId: string, fd: FormData) {
  const supabase = await authorize(storeId);
  const start = String(fd.get("starts_at") ?? "");
  const end = String(fd.get("ends_at") ?? "");
  const reason = String(fd.get("reason") ?? "").trim().slice(0, 160);
  if (!start || !end || !Number.isFinite(Date.parse(start)) || !Number.isFinite(Date.parse(end)) || Date.parse(end) <= Date.parse(start)) {
    throw new Error("Choose a valid blackout start and end.");
  }
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.from("service_booking_blackouts").insert({
    store_id: storeId, starts_at: startDate.toISOString(), ends_at: endDate.toISOString(), reason: reason || null, created_by: user?.id,
  });
  if (error) throw new Error("Could not save blackout. Confirm the booking database migration is applied.");
  revalidatePath(`/dashboard/stores/${storeId}/bookings`);
}

export async function deleteBookingBlackout(storeId: string, blackoutId: string) {
  const supabase = await authorize(storeId);
  const { error } = await supabase.from("service_booking_blackouts").delete().eq("id", blackoutId).eq("store_id", storeId);
  if (error) throw new Error("Could not remove blackout.");
  revalidatePath(`/dashboard/stores/${storeId}/bookings`);
}

export async function saveBookingTravelSettings(storeId: string, fd: FormData) {
  const supabase = await authorize(storeId);
  const travelRequired = fd.get("travel_required") === "on";
  const origin = String(fd.get("travel_origin") ?? "").trim().slice(0, 500);
  const buffer = Number(fd.get("travel_buffer_minutes"));
  if (!Number.isInteger(buffer) || buffer < 0 || buffer > 120) throw new Error("Travel buffer must be between 0 and 120 minutes.");
  if (travelRequired && origin.length < 8) throw new Error("Enter a valid business travel origin before enabling travel scheduling.");
  const { error } = await supabase.from("service_booking_settings").upsert({
    store_id: storeId, travel_required: travelRequired, travel_origin: origin || null,
    travel_buffer_minutes: buffer, updated_at: new Date().toISOString(),
  }, { onConflict: "store_id" });
  if (error) throw new Error("Could not save travel settings. Confirm the booking settings migration is applied.");
  revalidatePath(`/dashboard/stores/${storeId}/bookings`);
}
