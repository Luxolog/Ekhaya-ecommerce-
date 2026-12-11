"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
const statuses=["paid","pending","processing","dispatched","delivered","cancelled"];
export default function OrderStatusControl({orderId,storeId,initialStatus}:{orderId:string;storeId:string;initialStatus:string}){
 const [status,setStatus]=useState(initialStatus);const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 async function update(next:string){setBusy(true);setError("");const supabase=createClient();const {error}=await supabase.rpc("update_store_order_fulfillment",{p_order_id:orderId,p_status:next,p_courier_name:null,p_tracking_number:null,p_tracking_url:null});if(error)setError(error.message);else setStatus(next);setBusy(false);}
 return <div className="order-status-control"><select aria-label="Order status" value={status} disabled={busy} onChange={e=>update(e.target.value)}>{statuses.map(s=><option key={s} value={s} disabled={s==="paid"}>{s}</option>)}</select>{error&&<small role="alert">{error}</small>}</div>;
}