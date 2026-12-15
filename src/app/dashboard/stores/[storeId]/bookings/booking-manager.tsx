"use client";
import {useState} from "react";
import {createClient} from "@/lib/supabase/client";
type Booking=any;
type Staff={id:string;display_name:string;is_active:boolean};
export default function BookingManager({storeId,initialRows,staff}:{storeId:string;initialRows:Booking[];staff:Staff[]}){
 const [rows,setRows]=useState(initialRows);const [busy,setBusy]=useState<string|null>(null);const [error,setError]=useState("");
 async function update(row:Booking,status:string){
  setBusy(row.id);setError("");
  try{
   const db=createClient();const patch:any={status,updated_at:new Date().toISOString()};
   if(status==="confirmed")patch.confirmed_at=new Date().toISOString();
   if(status==="completed")patch.completed_at=new Date().toISOString();
   const {error}=await (db as any).from("service_bookings").update(patch).eq("id",row.id).eq("store_id",storeId);
   if(error)throw error;
   setRows(current=>current.map(item=>item.id===row.id?{...item,...patch}:item));
  }catch(e){setError(e instanceof Error?e.message:"Unable to update booking.");}
  finally{setBusy(null);}
 }
 async function assign(row:Booking,staffId:string){
  setBusy(row.id);setError("");
  try{
   const db=createClient();const value=staffId||null;
   const {error}=await (db as any).from("service_bookings").update({assigned_staff_id:value,updated_at:new Date().toISOString()}).eq("id",row.id).eq("store_id",storeId);
   if(error)throw error;
   setRows(current=>current.map(item=>item.id===row.id?{...item,assigned_staff_id:value}:item));
  }catch(e){setError(e instanceof Error?e.message:"Unable to assign team member.");}
  finally{setBusy(null);}
 }
 return <div className="orders-list">{error&&<p className="form-error" role="alert">{error}</p>}{rows.map((b:Booking)=><article className="merchant-order-card" key={b.id}><div className="merchant-order-top"><div><span className="eyebrow">{b.booking_reference}</span><h2>{b.customer_name} · {b.store_services?.name}</h2><small>{new Date(b.requested_start).toLocaleString("en-ZA",{dateStyle:"medium",timeStyle:"short"})} – {new Date(b.requested_end).toLocaleTimeString("en-ZA",{timeStyle:"short"})}</small><p>{b.customer_phone}{b.customer_email?" · "+b.customer_email:""}</p><p>{b.customer_notes}</p><p>{b.service_address}</p><label className="field-label">Assigned team member<select value={b.assigned_staff_id??""} disabled={busy===b.id} onChange={e=>assign(b,e.target.value)}><option value="">Unassigned</option>{staff.filter(person=>person.is_active||person.id===b.assigned_staff_id).map(person=><option key={person.id} value={person.id}>{person.display_name}{person.is_active?"":" (inactive)"}</option>)}</select></label></div><div className="order-list-actions"><span className={`status-pill status-${b.status}`}>{b.status}</span><strong>{b.quoted_price==null?"Price to confirm":"R "+Number(b.quoted_price).toFixed(2)}</strong>{b.status==="requested"&&<><button className="button button-primary" disabled={busy===b.id} onClick={()=>update(b,"confirmed")}>Confirm booking</button><button className="button button-outline" disabled={busy===b.id} onClick={()=>update(b,"declined")}>Decline</button></>}{b.status==="confirmed"&&<button className="button button-primary" disabled={busy===b.id} onClick={()=>update(b,"in_progress")}>Start job</button>}{b.status==="in_progress"&&<button className="button button-primary" disabled={busy===b.id} onClick={()=>update(b,"completed")}>Mark completed</button>}{["requested","confirmed","in_progress"].includes(b.status)&&<button className="button button-outline" disabled={busy===b.id} onClick={()=>update(b,"cancelled")}>Cancel</button>}</div></div></article>)}</div>;
}
