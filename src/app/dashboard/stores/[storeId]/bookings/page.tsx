import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import BookingManager from "./booking-manager";
export default async function BookingsPage({params}:{params:Promise<{storeId:string}>}){
 const {storeId}=await params;const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const {data:store}=await db.from("stores").select("id,name").eq("id",storeId).maybeSingle();if(!store)notFound();
 const [{data:rows,error},{data:staff,error:staffError}]=await Promise.all([
  (db as any).from("service_bookings").select("*,store_services(name,category)").eq("store_id",storeId).order("requested_start",{ascending:true}).limit(200),
  (db as any).from("store_service_staff").select("id,display_name,is_active").eq("store_id",storeId).order("display_name")
 ]);
 if(error||staffError)throw new Error("Unable to load bookings or team members.");
 return <main className="dashboard-shell"><header className="dashboard-header"><Link className="brand" href={`/dashboard/stores/${storeId}`}>Ekhaya<span className="brand-light"> Hub</span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store dashboard</Link></header><section className="dashboard-content"><div className="eyebrow">{store.name.toUpperCase()} / BOOKINGS</div><h1>Bookings & appointments</h1><p className="dashboard-lead">Review requests, assign team members, confirm appointments and track service work.</p>{rows?.length?<BookingManager storeId={storeId} initialRows={rows} staff={staff??[]}/>:<div className="empty-state"><h3>No booking requests yet</h3><p>When customers request a service appointment, it will appear here.</p></div>}</section></main>;
}