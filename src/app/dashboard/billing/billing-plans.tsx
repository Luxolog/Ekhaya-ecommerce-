"use client";
import { useState } from "react";

type Plan = { code:string; name:string; monthly_price_zar:number; max_stores:number; max_products:number; custom_domain:boolean; professional_email:boolean };
export default function BillingPlans({plans,activePlan}:{plans:Plan[];activePlan:string|null}) {
  const [loading,setLoading]=useState<string|null>(null);
  const [error,setError]=useState("");
  async function checkout(planCode:string) {
    setLoading(planCode); setError("");
    try {
      const response=await fetch("/api/billing/payfast/start",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({planCode})});
      const result=await response.json();
      if(!response.ok) throw new Error(result.error || "Unable to start PayFast checkout.");
      const form=document.createElement("form"); form.method="POST"; form.action=result.action;
      for(const [name,value] of Object.entries(result.fields as Record<string,string>)) {
        const input=document.createElement("input"); input.type="hidden"; input.name=name; input.value=value; form.appendChild(input);
      }
      document.body.appendChild(form); form.submit();
    } catch(e) { setError(e instanceof Error?e.message:"Checkout failed."); setLoading(null); }
  }
  return <div className="store-settings-grid">
    {plans.map(plan=><article key={plan.code}>
      <div className="eyebrow">EKHAYA HUB PLAN</div><h2>{plan.name}</h2>
      <p><strong style={{fontSize:"2rem"}}>R{Number(plan.monthly_price_zar).toFixed(0)}</strong> / month</p>
      <p>{plan.max_stores} store{plan.max_stores===1?"":"s"} · Up to {plan.max_products} products</p>
      <p>{plan.custom_domain?"Custom domain included":"Ekhaya subdomain"} · {plan.professional_email?"Professional email included":"Email add-on not included"}</p>
      <button className="button button-primary" disabled={!!loading || !!activePlan}>{loading===plan.code?"Connecting to PayFast…":activePlan?"Already subscribed":"Choose "+plan.name}</button>
      {!activePlan && <button className="button button-primary" style={{display:"none"}} onClick={()=>checkout(plan.code)} aria-hidden="true">Pay</button>}
      {!activePlan && <div style={{marginTop:12}}><button className="text-link" onClick={()=>checkout(plan.code)} disabled={!!loading}>{loading===plan.code?"Please wait…":"Continue with PayFast →"}</button></div>}
    </article>)}
    {error && <p className="form-error" role="alert">{error}</p>}
  </div>;
}
