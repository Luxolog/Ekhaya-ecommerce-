import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ServiceManager from "./service-manager";
import SchedulingManager from "./scheduling-manager";

export default async function ServicesPage({params}:{params:Promise<{storeId:string}>}) {
 const {storeId}=await params; const db=await createClient(); const {data:{user}}=await db.auth.getUser(); if(!user)redirect("/login");
 const {data:store}=await db.from("stores").select("id,name").eq("id",storeId).maybeSingle(); if(!store)notFound();
 const {data:services,error}=await (db as any).from("store_services").select("*").eq("store_id",storeId).order("created_at",{ascending:false});
 if(error) throw new Error("Unable to load services.");
 const [{data:staff},{data:hours},{data:staffHours}]=await Promise.all([
  (db as any).from("store_service_staff").select("*").eq("store_id",storeId).order("created_at",{ascending:true}),
  (db as any).from("store_service_hours").select("*").eq("store_id",storeId).order("weekday",{ascending:true}),
  (db as any).from("store_service_staff_hours").select("*").eq("store_id",storeId).order("weekday",{ascending:true})
 ]);
 return <main className="dashboard-shell"><header className="dashboard-header"><Link className="brand" href={`/dashboard/stores/${storeId}`}>Ekhaya<span className="brand-light"> Hub</span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store dashboard</Link></header><section className="dashboard-content"><div className="eyebrow">{store.name.toUpperCase()} / SERVICES</div><h1>Services</h1><p className="dashboard-lead">Manage services, appointments and quote-based work for your business.</p><ServiceManager storeId={storeId} initialServices={services??[]}/><SchedulingManager storeId={storeId} initialStaff={staff??[]} initialHours={hours??[]} initialStaffHours={staffHours??[]}/></section></main>;
}