"use client";

import { useEffect, useState } from "react";

type Slot = { slot_start: string; slot_end: string };
export default function ServiceBookingForm({storeSlug,serviceProductId,serviceName}:{storeSlug:string;serviceProductId:string;serviceName:string}) {
  const [date,setDate]=useState(""); const [slots,setSlots]=useState<Slot[]>([]);
  const [startAt,setStartAt]=useState(""); const [name,setName]=useState("");
  const [email,setEmail]=useState(""); const [phone,setPhone]=useState("");
  const [note,setNote]=useState(""); const [loading,setLoading]=useState(false);
  const [message,setMessage]=useState(""); const [error,setError]=useState(""); const [travelEnabled,setTravelEnabled]=useState(false); const [customerAddress,setCustomerAddress]=useState(""); const [travelSummary,setTravelSummary]=useState<{officeAddress:string;distanceKm:number;driveMinutes:number;bufferMinutes:number}|null>(null);
  useEffect(()=>{ if(!date)return; let active=true; setSlots([]);setStartAt("");
    fetch(`/api/public/service-bookings?storeSlug=${encodeURIComponent(storeSlug)}&serviceProductId=${encodeURIComponent(serviceProductId)}&date=${date}`)
      .then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not load availability.");return d;})
      .then(d=>{if(active){setSlots(d.slots??[]);setTravelEnabled(Boolean(d.travelEnabled));}}).catch(e=>{if(active)setError(e.message);});
    return()=>{active=false;};
  },[date,storeSlug,serviceProductId]);
  async function submit(e:React.FormEvent){e.preventDefault();setLoading(true);setError("");setMessage("");
    try{const r=await fetch("/api/public/service-bookings",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({storeSlug,serviceProductId,customerName:name,customerEmail:email,customerPhone:phone,startAt,customerNote:note,customerAddress})});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"Booking could not be submitted.");
      setMessage(`${d.message} Reference: ${d.bookingReference}`);setTravelSummary(d.travel??null);setStartAt("");
    }catch(e){setError(e instanceof Error?e.message:"Booking could not be submitted.");}finally{setLoading(false);}
  }
  return <form onSubmit={submit} className="public-product-description" style={{border:"1px solid currentColor",padding:16,borderRadius:12,marginTop:18}}>
    <h3>Request an appointment</h3><p>Service: <strong>{serviceName}</strong>. Your request is not confirmed until the business approves it.</p>
    <label>Appointment date<input type="date" required value={date} min={new Date().toISOString().slice(0,10)} onChange={e=>{setDate(e.target.value);setError("");}} /></label>
    {date&&<label style={{display:"block",marginTop:10}}>Available time<select required value={startAt} onChange={e=>setStartAt(e.target.value)}><option value="">Choose a time</option>{slots.map(s=><option key={s.slot_start} value={s.slot_start}>{new Date(s.slot_start).toLocaleTimeString("en-ZA",{hour:"2-digit",minute:"2-digit",timeZone:"Africa/Johannesburg"})}</option>)}</select></label>}
    {date&&slots.length===0&&<p>No available times were returned for this date.</p>}
    {travelEnabled&&<label style={{display:"block",marginTop:10}}>Service address<input required minLength={8} maxLength={300} value={customerAddress} onChange={e=>setCustomerAddress(e.target.value)} placeholder="Street address, suburb, city" /></label>}\n    <label style={{display:"block",marginTop:10}}>Full name<input required minLength={2} maxLength={120} value={name} onChange={e=>setName(e.target.value)} /></label>
    <label style={{display:"block",marginTop:10}}>Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} /></label>
    <label style={{display:"block",marginTop:10}}>Phone number<input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} /></label>
    <label style={{display:"block",marginTop:10}}>Additional details<textarea maxLength={1000} value={note} onChange={e=>setNote(e.target.value)} /></label>
    <button className="public-store-button" type="submit" disabled={loading||!startAt||(travelEnabled&&customerAddress.trim().length<8)} style={{marginTop:12}}>{loading?"Submitting…":"Request booking"}</button>
    {error&&<p role="alert">{error}</p>}{message&&<div role="status"><p>{message}</p>{travelSummary&&<p>Travel estimate saved with your request: {travelSummary.distanceKm} km from {travelSummary.officeAddress}; approximately {travelSummary.driveMinutes} minutes driving plus a {travelSummary.bufferMinutes}-minute allowance.</p>}</div>}
  </form>;
}
