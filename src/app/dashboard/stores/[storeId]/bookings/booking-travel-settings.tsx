"use client";

import { useEffect, useState } from "react";

type TravelSettings={enabled:boolean;origin_address:string;origin_label:string};
export default function BookingTravelSettings({storeId}:{storeId:string}){
 const [settings,setSettings]=useState<TravelSettings>({enabled:false,origin_address:"",origin_label:"Office / business address"});
 const [loading,setLoading]=useState(true);const [saving,setSaving]=useState(false);const [message,setMessage]=useState("");
 useEffect(()=>{let live=true;fetch(`/api/stores/${storeId}/booking-travel`).then(async r=>{const j=await r.json();if(!r.ok)throw new Error(j.error);if(live)setSettings(j.settings);}).catch(e=>{if(live)setMessage(e.message);}).finally(()=>{if(live)setLoading(false);});return()=>{live=false;};},[storeId]);
 async function save(){setSaving(true);setMessage("");try{const r=await fetch(`/api/stores/${storeId}/booking-travel`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(settings)});const j=await r.json();if(!r.ok)throw new Error(j.error);setSettings(j.settings);setMessage("Office starting address saved. New travel estimates will use this address.");}catch(e){setMessage(e instanceof Error?e.message:"Could not save travel settings.");}finally{setSaving(false);}}
 return <section className="empty-state" style={{marginTop:24}}>
  <h2>Travel bookings — office starting address</h2>
  <p>Driving distance and time for customer-address bookings will always start from this office/business address. It will not use the merchant's live location. Updating it affects new bookings only.</p>
  {loading?<p>Loading travel settings…</p>:<>
   <label style={{display:"flex",gap:10,alignItems:"center",margin:"16px 0"}}><input type="checkbox" checked={settings.enabled} onChange={e=>setSettings(s=>({...s,enabled:e.target.checked}))}/> Enable travel-to-customer bookings</label>
   <label style={{display:"block"}}>{settings.origin_label}<input style={{display:"block",width:"100%",marginTop:8}} required minLength={8} maxLength={300} value={settings.origin_address} onChange={e=>setSettings(s=>({...s,origin_address:e.target.value}))} placeholder="Enter full office or business address"/></label>
   <p style={{fontSize:13}}>Customers will be advised of this starting address in their booking confirmation, together with the estimated driving distance and time plus a 15-minute allowance.</p>
   <button type="button" className="primary-button" disabled={saving||settings.origin_address.trim().length<8} onClick={()=>void save()}>{saving?"Saving…":"Save travel settings"}</button>
   <p role="status">{message}</p>
  </>}
 </section>;
}
