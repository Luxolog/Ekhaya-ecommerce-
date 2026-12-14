"use client";
import { useState } from "react";
type Props={orderId:string;storeId:string;initialStatus:string;courierName:string|null;trackingNumber:string|null;trackingUrl:string|null;dispatchedAt:string|null;deliveredAt:string|null};
export default function FulfillmentControl({orderId,storeId,initialStatus,courierName,trackingNumber,trackingUrl,dispatchedAt,deliveredAt}:Props){
 const [status,setStatus]=useState(initialStatus==="paid"?"processing":initialStatus);const [courier,setCourier]=useState(courierName??"");const [tracking,setTracking]=useState(trackingNumber??"");const [url,setUrl]=useState(trackingUrl??"");const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");const [error,setError]=useState("");
 async function save(){setBusy(true);setError("");setMessage("");try{const response=await fetch(`/api/stores/${storeId}/orders/${orderId}/fulfillment`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({status,courierName:courier||null,trackingNumber:tracking||null,trackingUrl:url||null})});const result=await response.json();if(!response.ok)setError(result.error||"Could not save fulfilment.");else setMessage(result.emailSent?"Fulfilment saved and customer notified.":"Fulfilment saved. Customer email notification is not configured or could not be sent.");}catch{setError("Fulfilment service is temporarily unavailable.");}finally{setBusy(false);}}
 return <section className="merchant-order-card"><h2>Fulfilment & tracking</h2><div className="product-form-grid">
 <label>Fulfilment status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="pending">Pending</option><option value="processing">Processing</option><option value="dispatched">Dispatched</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></label>
 <label>Courier / delivery provider<input maxLength={100} value={courier} onChange={e=>setCourier(e.target.value)} placeholder="e.g. The Courier Guy"/></label>
 <label>Tracking number<input maxLength={120} value={tracking} onChange={e=>setTracking(e.target.value)} placeholder="Enter tracking reference"/></label>
 <label>Tracking link<input type="url" maxLength={500} value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://..."/></label>
 </div><button type="button" className="button button-primary" disabled={busy} onClick={save}>{busy?"Saving…":"Save fulfilment details"}</button>
 {message&&<p role="status">{message}</p>}{error&&<p role="alert">{error}</p>}
 <p className="pricing-footnote">Dispatched: {dispatchedAt?new Date(dispatchedAt).toLocaleString("en-ZA"):"Not yet dispatched"} · Delivered: {deliveredAt?new Date(deliveredAt).toLocaleString("en-ZA"):"Not yet delivered"}</p>
 </section>;
}