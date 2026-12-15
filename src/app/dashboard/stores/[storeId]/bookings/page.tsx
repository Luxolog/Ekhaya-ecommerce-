import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import BookingStatusControl from "./booking-status-control";
import BookingHoursSettings from "./booking-hours-settings";
import BookingTravelSettings from "./booking-travel-settings";

type Booking = {
  id: string;
  booking_reference: string;
  brand_code: string;
  service_name: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  starts_at: string;
  ends_at: string;
  status: string;
  customer_note: string | null;
  customer_address: string | null;
  travel_origin_address: string | null;
  travel_distance_km: number | null;
  travel_drive_minutes: number | null;
  travel_buffer_minutes: number | null;
  travel_required: boolean;
};

const statusLabel = (value: string) => value.replaceAll("_", " ");

export default async function BookingsPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: store } = await supabase.from("stores").select("id,name").eq("id", storeId).maybeSingle();
  if (!store) notFound();

  // The booking migration is intentionally not applied to the shared database yet.
  // RLS on the new tables restricts these records to store managers.
  const db = supabase as any;
  const { data, error } = await db.from("service_bookings")
    .select("id,booking_reference,brand_code,service_name,customer_name,customer_email,customer_phone,starts_at,ends_at,status,customer_note,customer_address,travel_origin_address,travel_distance_km,travel_drive_minutes,travel_buffer_minutes,travel_required")
    .eq("store_id", storeId)
    .order("starts_at", { ascending: true })
    .limit(100);

  const bookings = (data ?? []) as Booking[];
  const migrationPending = Boolean(error);
  const upcoming = bookings.filter((booking) =>
    new Date(booking.starts_at).getTime() >= Date.now() &&
    !["cancelled", "completed", "no_show"].includes(booking.status)
  ).length;

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> ecommerce</span></span></Link>
        <Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">{store.name.toUpperCase()} / SERVICE MANAGEMENT</div>
        <h1>Bookings</h1>
        <BookingHoursSettings storeId={storeId}/>
        <BookingTravelSettings storeId={storeId}/>
        <p className="dashboard-lead">Review customer appointments for your cleaning services and sneaker-care brands.</p>
        {migrationPending ? (
          <div className="empty-state">
            <strong>Booking database is not connected yet.</strong>
            <p>The reusable booking module is prepared on this preview branch. It will appear here after the migration is reviewed and applied to an approved test database. No production database has been changed.</p>
          </div>
        ) : (
          <>
            <div className="dashboard-summary">
              <article><span>ALL BOOKINGS</span><strong>{bookings.length}</strong><small>Latest 100 requests</small></article>
              <article><span>UPCOMING</span><strong>{upcoming}</strong><small>Not cancelled or completed</small></article>
              <article><span>BRANDS</span><strong>{new Set(bookings.map((booking) => booking.brand_code)).size}</strong><small>Brands with bookings</small></article>
            </div>
            {bookings.length ? (
              <div className="orders-list">
                {bookings.map((booking) => (
                  <article className="merchant-order-card" key={booking.id}>
                    <div className="merchant-order-top">
                      <div><span className="eyebrow">{booking.booking_reference} · {booking.brand_code.replaceAll("_", " ")}</span><h2>{booking.service_name}</h2><small>{booking.customer_name} · {booking.customer_email}{booking.customer_phone ? ` · ${booking.customer_phone}` : ""}</small></div>
                      <div className="order-list-actions"><strong>{new Date(booking.starts_at).toLocaleString("en-ZA", { dateStyle: "medium", timeStyle: "short" })}</strong><BookingStatusControl storeId={storeId} bookingId={booking.id} initialStatus={booking.status}/></div>
                    </div>
                    {booking.travel_required && <p className="merchant-order-note">On-site service: {booking.customer_address ?? "Address unavailable"} · Office origin: {booking.travel_origin_address ?? "Not recorded"} · {booking.travel_distance_km ?? "—"} km · {booking.travel_drive_minutes ?? "—"} min drive + {booking.travel_buffer_minutes ?? 15} min allowance.</p>}
                    {booking.customer_note && <p className="merchant-order-note">Customer note: {booking.customer_note}</p>}
                  </article>
                ))}
              </div>
            ) : <div className="empty-state"><h3>No bookings yet.</h3><p>New online service requests will appear here.</p></div>}
          </>
        )}
      </section>
    </main>
  );
}
