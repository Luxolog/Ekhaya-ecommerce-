"use client";
import { useState } from "react";
const statuses=["pending","processing","dispatched","delivered","cancelled"];
export default function OrderStatusControl({orderId,storeId,initialStatus}:{orderId:string;storeId:string;initialStatus:string}){
 const [status,setStatus]=useState(initialStatus==="paid"?"processing":initialStatus);const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 async function update(next:string){
  setBusy(true);setError("");
  try{
   const response=await fetch(`/api/stores/${storeId}/orders/${orderId}/fulfillment`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:next})});
   const result=await response.json();
   if(!response.ok)setError(result.error||"Could not update order status.");else setStatus(next);
  }catch{setError("Order status service is temporarily unavailable.");}
  finally{setBusy(false);}
 }
 return <div className="order-status-control"><select aria-label="Order status" value={status} disabled={busy} onChange={e=>update(e.target.value)}>{statuses.map(s=><option key={s} value={s}>{s}</option>)}</select>{error&&<small role="alert">{error}</small>}</div>;
}
