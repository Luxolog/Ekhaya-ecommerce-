import Link from "next/link";
import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import PublicBookingForm from "./public-booking-form";
export default async function PublicBookPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const db=await createClient();const {data:store}=await db.from("storefront_stores").select("id,name,slug,timezone").eq("slug",slug).maybeSingle();if(!store)notFound();
 const {data:services,error}=await (db as any).from("store_services").select("id,name,description,price,duration_minutes,booking_mode").eq("store_id",store.id).eq("is_active",true).order("name");if(error)throw new Error("Unable to load services.");
 return <main className="dashboard-shell"><header className="dashboard-header"><Link className="brand" href={`/s/${slug}`}>{store.name}</Link><Link className="signout-button" href={`/s/${slug}`}>← Back to business</Link></header><section className="dashboard-content"><div className="eyebrow">{store.name.toUpperCase()} / APPOINTMENTS</div><h1>Book a service.</h1><p className="dashboard-lead">Choose a service and send a booking request directly to the business.</p>{services?.length?<PublicBookingForm storeId={store.id} timezone={store.timezone||"Africa/Johannesburg"} services={services}/>:<div className="empty-state"><h3>Bookings are not available yet.</h3><p>This business has not listed any bookable services.</p></div>}</section></main>;
}