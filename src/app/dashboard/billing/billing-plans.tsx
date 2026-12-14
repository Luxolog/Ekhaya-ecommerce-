"use client";
import { useState } from "react";

type Plan = { code:string; name:string; monthly_price_zar:number; max_stores:number; max_products:number; custom_domain:boolean; professional_email:boolean };
type PayFastResult = { action:string; fields:Record<string,string> };
export default function BillingPlans({plans,activePlan,managePaystack}:{plans:Plan[];activePlan:string|null;managePaystack:boolean}) {
  const [loading,setLoading]=useState<string|null>(null);
  const [error,setError]=useState("");
  async function manageSubscription() {
    setLoading("manage"); setError("");
    try {
      const response=await fetch("/api/billing/paystack/manage",{method:"POST"});
      const result=await response.json();
      if(!response.ok || typeof result.url!=="string") throw new Error(result.error || "Unable to open subscription management.");
      window.location.assign(result.url);
    } catch(e) { setError(e instanceof Error?e.message:"Unable to open subscription management."); setLoading(null); }
  }
  async function checkout(planCode:string,provider:"paystack"|"payfast"|"ikhokha") {
    setLoading(`${planCode}:${provider}`); setError("");
    try {
      const response=await fetch(`/api/billing/${provider}/start`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({planCode})});
      const result=await response.json();
      if(!response.ok) throw new Error(result.error || `Unable to start ${provider} checkout.`);
      if(provider==="paystack" || provider==="ikhokha") {
        if(typeof result.url!=="string") throw new Error(provider==="paystack"?"Paystack did not return a checkout link.":"iKhokha did not return a payment link.");
        window.location.assign(result.url);
        return;
      }
      const payfast=result as PayFastResult;
      if(typeof payfast.action!=="string" || !payfast.fields || typeof payfast.fields!=="object") {
        throw new Error("PayFast did not return a valid checkout form.");
      }
      const form=document.createElement("form");
      form.method="POST";
      form.action=payfast.action;
      form.style.display="none";
      for(const [name,value] of Object.entries(payfast.fields)) {
        const input=document.createElement("input");
        input.type="hidden"; input.name=name; input.value=value;
        form.appendChild(input);
      }
      document.body.appendChild(form);
      form.submit();
    } catch(e) { setError(e instanceof Error?e.message:"Checkout failed."); setLoading(null); }
  }
  return <div className="store-settings-grid">
    {managePaystack && <div className="checkout-payment-note"><strong>Manage recurring subscription</strong><p>Update your saved payment method or manage renewal through Paystack.</p><button className="button button-outline" type="button" onClick={manageSubscription} disabled={!!loading}>{loading==="manage"?"Opening Paystack…":"Manage subscription / update card"}</button></div>}
    {plans.map(plan=><article key={plan.code}>
      <div className="eyebrow">EKHAYA HUB PLAN</div><h2>{plan.name}</h2>
      <p><strong style={{fontSize:"2rem"}}>R{Number(plan.monthly_price_zar).toFixed(0)}</strong> / month</p>
      <p>{plan.max_stores} store{plan.max_stores===1?"":"s"} · Up to {plan.max_products} products</p>
      <p>{plan.custom_domain?"Custom domain included":"Ekhaya subdomain"} · {plan.professional_email?"Professional email included":"Email add-on not included"}</p>
      <div style={{display:"flex",gap:".6rem",flexWrap:"wrap"}}>
        <button className="button button-primary" onClick={()=>checkout(plan.code,"paystack")} disabled={!!loading || !!activePlan}>{loading===`${plan.code}:paystack`?"Connecting…":activePlan?"Already subscribed":"Subscribe monthly with Paystack"}</button>
        <button className="button button-secondary" onClick={()=>checkout(plan.code,"ikhokha")} disabled={!!loading || !!activePlan}>{loading===`${plan.code}:ikhokha`?"Connecting…":activePlan?"Already subscribed":"Pay once with iKhokha"}</button>
        <button className="button button-secondary" onClick={()=>checkout(plan.code,"payfast")} disabled={!!loading || !!activePlan}>{loading===`${plan.code}:payfast`?"Connecting…":activePlan?"Already subscribed":"Pay once with PayFast"}</button>
      </div>
    </article>)}
    {error && <p className="form-error" role="alert">{error}</p>}
  </div>;
}
