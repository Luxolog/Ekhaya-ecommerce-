"use client";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ServiceManager({storeId,initialServices}:{storeId:string;initialServices:any[]}) {
 const [rows,setRows]=useState(initialServices); const [name,setName]=useState(""); const [category,setCategory]=useState(""); const [description,setDescription]=useState(""); const [price,setPrice]=useState(""); const [duration,setDuration]=useState("60"); const [mode,setMode]=useState("appointment"); const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError("");try{const slug=name.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");const db=createClient();const {data,error}=await (db as any).from("store_services").insert({store_id:storeId,name:name.trim(),slug,category:category.trim()||null,description:description.trim()||null,price:Number(price)||0,duration_minutes:Number(duration),booking_mode:mode}).select("*").single();if(error)throw error;setRows([data,...rows]);setName("");setCategory("");setDescription("");setPrice("");}catch(e){setError(e instanceof Error?e.message:"Unable to save service.");}finally{setBusy(false);}}
 async function toggle(row:any){const db=createClient();const {error}=await (db as any).from("store_services").update({is_active:!row.is_active}).eq("id",row.id).eq("store_id",storeId);if(error){setError(error.message);return;}setRows(rows.map(x=>x.id===row.id?{...x,is_active:!x.is_active}:x));}
 return <div className="service-manager">
  <form className="product-form-section" onSubmit={submit}><h2>Add a service</h2><p>Set up any service your business offers. Customers can request an appointment or a quote.</p><div className="product-form-grid">
   <label>Service name<input required maxLength={140} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Deep sneaker clean"/></label>
   <label>Category<input value={category} onChange={e=>setCategory(e.target.value)} placeholder="e.g. Sneaker care"/></label>
   <label>Price (ZAR)<input type="number" min="0" step="0.01" value={price} onChange={e=>setPrice(e.target.value)} placeholder="0 for quote-based"/></label>
   <label>Duration (minutes)<input type="number" min="5" max="1440" step="5" required value={duration} onChange={e=>setDuration(e.target.value)}/></label>
   <label>Booking type<select value={mode} onChange={e=>setMode(e.target.value)}><option value="appointment">Appointment</option><option value="request">Booking request</option><option value="quote">Request a quote</option></select></label>
   <label className="field-wide">Description<textarea rows={3} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Explain what's included in this service."/></label>
  </div>{error&&<p className="form-error" role="alert">{error}</p>}<button className="button button-primary" disabled={busy}>{busy?"Saving…":"Add service →"}</button></form>
  <h2>Your services</h2>{rows.length?<div className="orders-list">{rows.map(row=><article className="merchant-order-card" key={row.id}><div className="merchant-order-top"><div><h3>{row.name}</h3><small>{row.category||"General service"} · {row.duration_minutes} minutes · {row.booking_mode}</small><p>{row.description}</p></div><div className="order-list-actions"><strong>{Number(row.price)===0?"Quote on request":"R "+Number(row.price).toFixed(2)}</strong><button className="button button-outline" type="button" onClick={()=>toggle(row)}>{row.is_active?"Pause listing":"Activate listing"}</button></div></div></article>)}</div>:<div className="empty-state"><h3>No services added yet</h3><p>Add your first service to start accepting customer booking requests.</p></div>}
 </div>;
}
