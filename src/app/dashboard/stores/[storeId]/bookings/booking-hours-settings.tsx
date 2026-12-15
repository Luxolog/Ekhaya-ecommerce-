"use client";

import { useEffect, useState } from "react";

type Day = { weekday:number; opens_at:string; closes_at:string; slot_interval_minutes:number; is_active:boolean };
const names=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const defaults: Day[]=names.map((_,weekday)=>({weekday,opens_at:"08:00",closes_at:"17:00",slot_interval_minutes:30,is_active:weekday!==0}));

export default function BookingHoursSettings({storeId}:{storeId:string}) {
  const [hours,setHours]=useState(defaults);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [message,setMessage]=useState("");
  useEffect(()=>{let live=true;fetch(`/api/stores/${storeId}/booking-hours`).then(async r=>{const j=await r.json();if(!r.ok)throw new Error(j.error);if(live&&Array.isArray(j.hours)&&j.hours.length){setHours(defaults.map(d=>{const found=j.hours.find((x:Day)=>x.weekday===d.weekday);return found?{...found}:d;}));}}).catch(e=>{if(live)setMessage(e.message);}).finally(()=>{if(live)setLoading(false);});return()=>{live=false;};},[storeId]);
  function patch(day:number,values:Partial<Day>){setHours(old=>old.map(x=>x.weekday===day?{...x,...values}:x));}
  async function save(){setSaving(true);setMessage("");try{const response=await fetch(`/api/stores/${storeId}/booking-hours`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({hours:hours.map(x=>({weekday:x.weekday,opensAt:x.opens_at,closesAt:x.closes_at,interval:x.slot_interval_minutes,active:x.is_active}))})});const result=await response.json();if(!response.ok)throw new Error(result.error);setMessage("Opening hours saved.");}catch(e){setMessage(e instanceof Error?e.message:"Could not save opening hours.");}finally{setSaving(false);}}
  return <section className="empty-state" style={{marginTop:24}}>
    <h2>Booking availability</h2><p>Set the weekly hours customers can choose from. Times use the store's local timezone.</p>
    {loading?<p>Loading hours…</p>:<div style={{display:"grid",gap:12}}>
      {hours.map(day=><div key={day.weekday} style={{display:"grid",gridTemplateColumns:"minmax(100px,1fr) auto auto auto",gap:10,alignItems:"center"}}>
        <label><input type="checkbox" checked={day.is_active} onChange={e=>patch(day.weekday,{is_active:e.target.checked})}/> {names[day.weekday]}</label>
        <input aria-label={names[day.weekday]+" opening time"} type="time" value={day.opens_at.slice(0,5)} disabled={!day.is_active} onChange={e=>patch(day.weekday,{opens_at:e.target.value})}/>
        <input aria-label={names[day.weekday]+" closing time"} type="time" value={day.closes_at.slice(0,5)} disabled={!day.is_active} onChange={e=>patch(day.weekday,{closes_at:e.target.value})}/>
        <select aria-label={names[day.weekday]+" slot interval"} value={day.slot_interval_minutes} disabled={!day.is_active} onChange={e=>patch(day.weekday,{slot_interval_minutes:Number(e.target.value)})}><option value={15}>15 min</option><option value={30}>30 min</option><option value={60}>60 min</option></select>
      </div>)}
      <button type="button" className="primary-button" disabled={saving} onClick={()=>void save()}>{saving?"Saving…":"Save opening hours"}</button>
      <p role="status">{message}</p>
    </div>}
  </section>;
}
