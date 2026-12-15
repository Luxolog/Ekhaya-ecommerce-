"use client";

import { useState } from "react";

type Estimate={originAddress:string;customerAddress:string;distanceKm:number;driveMinutes:number;bufferMinutes:number;estimatedTravelMinutes:number;estimateNotice:string};
export default function TravelEstimate({storeSlug}:{storeSlug:string}){
 const [address,setAddress]=useState("");const [estimate,setEstimate]=useState<Estimate|null>(null);const [error,setError]=useState("");const [loading,setLoading]=useState(false);
 async function calculate(){setLoading(true);setError("");setEstimate(null);try{const response=await fetch("/api/public/booking-travel-estimate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({storeSlug,customerAddress:address})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Unable to calculate travel estimate.");setEstimate(data);}catch(e){setError(e instanceof Error?e.message:"Unable to calculate travel estimate.");}finally{setLoading(false);}}
 return <section className="public-product-description" style={{border:"1px solid currentColor",padding:16,borderRadius:12,marginTop:18}}>
  <h3>Travel-to-customer estimate</h3>
  <p>Enter the service address to estimate driving distance from the business office.</p>
  <label style={{display:"block"}}>Customer service address<input value={address} onChange={e=>setAddress(e.target.value)} maxLength={300} placeholder="Street address, suburb, city" style={{display:"block",width:"100%",marginTop:8}}/></label>
  <button type="button" className="public-store-button" disabled={loading||address.trim().length<8} onClick={()=>void calculate()} style={{marginTop:12}}>{loading?"Calculating…":"Calculate driving estimate"}</button>
  {error&&<p role="alert">{error}</p>}
  {estimate&&<div aria-live="polite" style={{marginTop:14}}>
   <p><strong>Starting office:</strong> {estimate.originAddress}</p>
   <p><strong>Customer destination:</strong> {estimate.customerAddress}</p>
   <p><strong>Driving distance:</strong> {estimate.distanceKm} km</p>
   <p><strong>Estimated driving time:</strong> {estimate.driveMinutes} minutes</p>
   <p><strong>Additional allowance:</strong> {estimate.bufferMinutes} minutes</p>
   <p><strong>Estimated travel allowance:</strong> {estimate.estimatedTravelMinutes} minutes</p>
   <small>{estimate.estimateNotice}</small>
  </div>}
 </section>;
}
