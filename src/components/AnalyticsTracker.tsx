"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
const CONSENT="ekhaya_analytics_consent",VISITOR="ekhaya_analytics_visitor",SESSION="ekhaya_analytics_session";
type Consent="pending"|"accepted"|"rejected";
function uuid():string|null{if(typeof crypto==="undefined"||!crypto.getRandomValues)return null;const b=new Uint8Array(16);crypto.getRandomValues(b);b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;const h=[...b].map(x=>x.toString(16).padStart(2,"0")).join("");return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20);}
function stored(storage:Storage,key:string){let v=storage.getItem(key);if(!v){v=uuid();if(!v)return null;storage.setItem(key,v);}return v;}
export default function AnalyticsTracker(){
 const pathname=usePathname();const [consent,setConsent]=useState<Consent>("pending");
 useEffect(()=>{const v=localStorage.getItem(CONSENT);if(v==="accepted"||v==="rejected")setConsent(v);},[]);
 useEffect(()=>{
  if(consent!=="accepted")return;
  const visitor=stored(localStorage,VISITOR),session=stored(sessionStorage,SESSION);if(!visitor||!session)return;
  const params=new URLSearchParams(location.search),key="ekhaya_analytics_attribution";let attribution:{source:string|null;medium:string|null;campaign:string|null;referrer_host:string|null};
  try{const saved=localStorage.getItem(key);if(saved)attribution=JSON.parse(saved);else{const referrer=(()=>{try{const host=document.referrer?new URL(document.referrer).hostname:null;return host&&host!==location.hostname?host:null;}catch{return null;}})();attribution={source:params.get("utm_source")?.slice(0,100)||null,medium:params.get("utm_medium")?.slice(0,100)||null,campaign:params.get("utm_campaign")?.slice(0,120)||null,referrer_host:referrer};localStorage.setItem(key,JSON.stringify(attribution));}}catch{attribution={source:null,medium:null,campaign:null,referrer_host:null};}
  const send=async(eventType:"page_view"|"service_click",serviceKey?:string)=>{try{const eventId=uuid();if(!eventId)return;await fetch("https://ekhayatech.co.za/api/analytics/events",{method:"POST",headers:{"Content-Type":"application/json"},keepalive:true,credentials:"omit",body:JSON.stringify({event_type:eventType,service_key:serviceKey,event_id:eventId,visitor_id:visitor,session_id:session,page_path:location.pathname,...attribution})});}catch{/* Analytics must not interrupt the storefront. */}};
  void send("page_view");
  const click=(event:MouseEvent)=>{const target=event.target;if(!(target instanceof Element))return;const anchor=target.closest("a");if(!(anchor instanceof HTMLAnchorElement))return;const href=(anchor.getAttribute("href")||"").toLowerCase(),label=(anchor.textContent||"").toLowerCase();if(href.includes("pos")||label.includes("pos"))void send("service_click","ekhaya_pos");else if(href.includes("price-checker")||label.includes("price checker"))void send("service_click","price_checker");else if(href.includes("elevate")||label.includes("elevate"))void send("service_click","digital_solutions");};
  document.addEventListener("click",click,true);return()=>document.removeEventListener("click",click,true);
 },[consent,pathname]);
 if(consent!=="pending")return pathname.includes("inganathi-driving-academy") ? null : <button onClick={()=>setConsent("pending")} aria-label="Manage analytics preferences" style={{position:"fixed",zIndex:9999,right:14,bottom:14,border:"1px solid #8AA1B5",background:"#071B31",color:"#fff",borderRadius:20,padding:"8px 12px",fontSize:11,cursor:"pointer"}}>Privacy settings</button>;
 return <aside role="dialog" aria-label="Analytics preferences" style={{position:"fixed",zIndex:10000,left:16,right:16,bottom:16,maxWidth:760,margin:"0 auto",padding:18,borderRadius:12,background:"#071B31",color:"#fff",boxShadow:"0 12px 40px rgba(0,0,0,.24)",display:"flex",alignItems:"center",gap:16,flexWrap:"wrap"}}>
  <div style={{flex:"1 1 300px"}}><strong style={{display:"block",fontSize:14}}>Your privacy matters</strong><span style={{display:"block",color:"#D3E1EC",fontSize:12,lineHeight:1.6,marginTop:5}}>Allow anonymous analytics to help Ekhaya Digital understand website visits and service interest. Your name and email are not added to visitor analytics. You can continue browsing if you decline.</span><a href="/privacy/" style={{color:"#65C9F0",fontSize:12}}>Read our privacy notice</a></div>
  <div style={{display:"flex",gap:8}}><button onClick={()=>{localStorage.setItem(CONSENT,"rejected");setConsent("rejected");}} style={{border:"1px solid #8AA1B5",background:"transparent",color:"#fff",borderRadius:7,padding:"10px 13px",cursor:"pointer"}}>Decline</button><button onClick={()=>{localStorage.setItem(CONSENT,"accepted");setConsent("accepted");}} style={{border:0,background:"#079BD3",color:"#fff",borderRadius:7,padding:"10px 13px",fontWeight:800,cursor:"pointer"}}>Accept analytics</button></div>
 </aside>;
}
