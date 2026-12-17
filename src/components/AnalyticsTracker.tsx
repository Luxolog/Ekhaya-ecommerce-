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
 useEffect(()=>{const open=(event:MouseEvent)=>{const target=event.target;if(target instanceof Element&&target.closest("[data-privacy-settings]")){event.preventDefault();setConsent("pending");}};document.addEventListener("click",open);return()=>document.removeEventListener("click",open);},[]);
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
 if(consent!=="pending")return null;
 return <div role="presentation" style={{position:"fixed",inset:0,zIndex:10000,background:"rgba(7,27,49,.38)",backdropFilter:"blur(2px)",display:"grid",placeItems:"center",padding:20}}><aside role="dialog" aria-modal="true" aria-label="Analytics preferences" style={{width:"100%",maxWidth:560,padding:24,borderRadius:16,background:"#071B31",color:"#fff",boxShadow:"0 18px 60px rgba(0,0,0,.28)",display:"flex",alignItems:"center",gap:18,flexWrap:"wrap"}}>
  <div style={{flex:"1 1 300px"}}><strong style={{display:"block",fontSize:12}}>Your privacy matters</strong><span style={{display:"block",color:"#D3E1EC",fontSize:11,lineHeight:1.45,marginTop:3}}>Allow anonymous analytics to help Ekhaya understand Hub visits and service interest. Your name and email are not added to visitor analytics. You can continue browsing if you decline.</span><a href="/privacy/" style={{color:"#65C9F0",fontSize:11}}>Privacy notice</a></div>
  <div style={{display:"flex",gap:8}}><button onClick={()=>{localStorage.setItem(CONSENT,"rejected");setConsent("rejected");}} style={{border:"1px solid #8AA1B5",background:"transparent",color:"#fff",borderRadius:7,padding:"10px 13px",cursor:"pointer"}}>Decline</button><button onClick={()=>{localStorage.setItem(CONSENT,"accepted");setConsent("accepted");}} style={{border:0,background:"#079BD3",color:"#fff",borderRadius:7,padding:"10px 13px",fontWeight:800,cursor:"pointer"}}>Accept analytics</button></div>
 </aside></div>;
}
