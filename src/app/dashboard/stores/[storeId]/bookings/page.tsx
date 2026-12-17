import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateBookingStatus, saveBookingHours, addBookingBlackout, deleteBookingBlackout } from "./actions";

const statusOptions = ["requested", "confirmed", "in_progress", "completed", "cancelled", "declined"];
const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function BookingsPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const db = supabase as any;
  const { data: store } = await supabase.from("stores").select("id,name,owner_user_id").eq("id", storeId).maybeSingle();
  if (!store) notFound();
  const { data: member } = await supabase.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle();
  if (store.owner_user_id !== user.id && !["owner", "admin", "manager"].includes(member?.role ?? "")) notFound();

  const [{ data: bookings, error: bookingError }, { data: hours }, { data: blackouts }] = await Promise.all([
    db.from("service_bookings").select("id,service_product_id,customer_name,customer_email,customer_phone,customer_address,starts_at,ends_at,status,travel_required,travel_drive_minutes,travel_buffer_minutes,customer_note,created_at").eq("store_id", storeId).order("starts_at", { ascending: true }).limit(100),
    db.from("service_booking_hours").select("weekday,opens_at,closes_at,slot_interval_minutes,is_active").eq("store_id", storeId).order("weekday"),
    db.from("service_booking_blackouts").select("id,starts_at,ends_at,reason").eq("store_id", storeId).order("starts_at").limit(50),
  ]);
  if (bookingError) return <main className="dashboard-content"><Link href={`/dashboard/stores/${storeId}`}>← Store overview</Link><h1>Bookings</h1><p>Booking database tables are not available yet. Apply and validate the approved booking migrations in a test database first.</p></main>;
  const rows = bookings ?? [];
  return <main className="dashboard-shell"><header className="dashboard-header"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> ecommerce</span></span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link></header>
  <section className="dashboard-content"><div className="eyebrow">{store.name.toUpperCase()} / SERVICE BOOKINGS</div><h1>Bookings & availability</h1><p className="dashboard-lead">Manage appointment requests, weekly opening hours and dates when your business is unavailable.</p>
  <div className="dashboard-summary order-summary"><article><span>ALL BOOKINGS</span><strong>{rows.length}</strong><small>Latest 100 appointments</small></article><article><span>REQUESTED</span><strong>{rows.filter((b:any)=>b.status==="requested").length}</strong><small>Awaiting merchant review</small></article><article><span>CONFIRMED</span><strong>{rows.filter((b:any)=>b.status==="confirmed").length}</strong><small>Scheduled appointments</small></article></div>
  <section className="catalogue-plan-panel"><div><span className="eyebrow">WEEKLY OPENING HOURS</span><strong>Set availability</strong><p>One schedule per weekday. Use 24-hour local store time.</p></div></section>
  <form action={saveBookingHours.bind(null,storeId)} className="form-grid"><label>Weekday<select name="weekday" required>{weekdays.map((d,i)=><option value={i} key={i}>{d}</option>)}</select></label><label>Opens<input type="time" name="opens_at" defaultValue="09:00" required/></label><label>Closes<input type="time" name="closes_at" defaultValue="17:00" required/></label><label>Slot interval (minutes)<input type="number" name="slot_interval_minutes" min="5" max="240" step="5" defaultValue="30" required/></label><label className="checkbox-label"><input type="checkbox" name="is_active" defaultChecked/> Active day</label><button className="button button-primary" type="submit">Save weekly hours</button></form>
  {hours?.length ? <div className="orders-list">{hours.map((h:any)=><article className="merchant-order-card" key={h.weekday}><strong>{weekdays[h.weekday]}</strong><p>{h.is_active? `${h.opens_at.slice(0,5)} – ${h.closes_at.slice(0,5)} · ${h.slot_interval_minutes}-minute slots`:"Closed"}</p></article>)}</div>:<p>No weekly schedule saved yet. Add opening hours above to make appointment slots available.</p>}
  <section className="catalogue-plan-panel"><div><span className="eyebrow">BLACKOUT DATES</span><strong>Block unavailable time</strong><p>Holidays, leave or other periods when appointments should not be offered.</p></div></section>
  <form action={addBookingBlackout.bind(null,storeId)} className="form-grid"><label>Starts<input type="datetime-local" name="starts_at" required/></label><label>Ends<input type="datetime-local" name="ends_at" required/></label><label>Reason<input type="text" name="reason" maxLength={160} placeholder="Optional note"/></label><button className="button button-primary" type="submit">Add blackout</button></form>
  {blackouts?.length ? <div className="orders-list">{blackouts.map((b:any)=><article className="merchant-order-card" key={b.id}><strong>{new Date(b.starts_at).toLocaleString("en-ZA",{dateStyle:"medium",timeStyle:"short"})} – {new Date(b.ends_at).toLocaleString("en-ZA",{dateStyle:"medium",timeStyle:"short"})}</strong><p>{b.reason||"Unavailable"}</p><form action={deleteBookingBlackout.bind(null,storeId,b.id)}><button className="button button-secondary" type="submit">Remove blackout</button></form></article>)}</div>:<p>No blackout periods added.</p>}
  <h2>Appointment requests</h2>{rows.length ? <div className="orders-list">{rows.map((b:any)=><article className="merchant-order-card" key={b.id}><div className="merchant-order-top"><div><span className="eyebrow">{b.status.toUpperCase()}</span><h2>{b.customer_name}</h2><p>{new Date(b.starts_at).toLocaleString("en-ZA",{dateStyle:"full",timeStyle:"short"})} – {new Date(b.ends_at).toLocaleTimeString("en-ZA",{timeStyle:"short"})}</p><small>{b.customer_email}{b.customer_phone? ` · ${b.customer_phone}`:""}</small></div></div><p><b>Service ID:</b> {b.service_product_id}</p><p><b>Address:</b> {b.customer_address}</p>{b.travel_required&&<p><b>Travel:</b> {b.travel_drive_minutes} minutes driving + {b.travel_buffer_minutes} min buffer</p>}{b.customer_note&&<p><b>Customer note:</b> {b.customer_note}</p>}<form action={updateBookingStatus.bind(null,storeId,b.id)} className="form-grid"><label>Status<select name="status" defaultValue={b.status}>{statusOptions.map(s=><option value={s} key={s}>{s.replace("_"," ")}</option>)}</select></label><button className="button button-primary" type="submit">Update booking</button></form></article>)}</div>:<div className="empty-state"><h3>No bookings yet</h3><p>When customers submit service appointment requests from your published storefront, they will appear here.</p></div>}
  <p className="pricing-footnote">Customer contact and address details are visible to authorized store managers only. Status changes update booking availability.</p></section></main>;
}
