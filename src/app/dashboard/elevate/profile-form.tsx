"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  id?: string; business_name?: string; business_category?: string; business_description?: string;
  public_phone?: string; public_email?: string; website_url?: string | null; service_area?: string;
  google_business_profile_url?: string; google_status?: string; marketing_goal?: string;
} | null;

export default function ElevateProfileForm({storeId,storeName,initial}: {storeId:string;storeName:string;initial:Profile}) {
  const [form,setForm] = useState({
    business_name: initial?.business_name || storeName,
    business_category: initial?.business_category || "",
    business_description: initial?.business_description || "",
    public_phone: initial?.public_phone || "",
    public_email: initial?.public_email || "",
    website_url: initial?.website_url || "",
    service_area: initial?.service_area || "",
    google_business_profile_url: initial?.google_business_profile_url || "",
    google_status: initial?.google_status || "not_started",
    marketing_goal: initial?.marketing_goal || "local_discovery",
  });
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const update = (key:keyof typeof form,value:string) => setForm((old)=>({...old,[key]:value}));
  async function save() {
    setBusy(true);
    setMessage("");
    try {
      const supabase=createClient() as any;
      const {data:auth,error:authError}=await supabase.auth.getUser();
      if(authError||!auth.user){setMessage("Please sign in again.");return;}
      const payload={...form,store_id:storeId,owner_user_id:auth.user.id,updated_at:new Date().toISOString()};
      const {error}=await supabase.from("elevate_marketing_profiles").upsert(payload,{onConflict:"store_id"});
      setMessage(error ? "Couldn’t save yet. Confirm the Elevate database migration has been applied, then retry." : "Business profile saved.");
    } catch {
      setMessage("We couldn't save your profile because of a connection or server issue. Please retry.");
    } finally {
      setBusy(false);
    }
  }
  return <div className="elevate-form">
    <label>Business name<input value={form.business_name} onChange={e=>update("business_name",e.target.value)} required /></label>
    <label>Business category<input value={form.business_category} onChange={e=>update("business_category",e.target.value)} placeholder="e.g. Driving school, salon, cleaning" /></label>
    <label>Business description<textarea value={form.business_description} onChange={e=>update("business_description",e.target.value)} rows={3} placeholder="Describe your products, services and what makes you different." /></label>
    <div className="elevate-fields"><label>Public phone<input value={form.public_phone} onChange={e=>update("public_phone",e.target.value)} /></label><label>Public email<input type="email" value={form.public_email} onChange={e=>update("public_email",e.target.value)} /></label></div>
    <label>Website<input type="url" value={form.website_url} onChange={e=>update("website_url",e.target.value)} placeholder="https://yourbusiness.co.za" /></label>
    <label>Service area / location<input value={form.service_area} onChange={e=>update("service_area",e.target.value)} placeholder="Town, city or areas served" /></label>
    <label>Marketing goal<select value={form.marketing_goal} onChange={e=>update("marketing_goal",e.target.value)}><option value="local_discovery">Get discovered locally</option><option value="website_visits">Drive website visits</option><option value="calls_and_enquiries">Get more calls and enquiries</option><option value="store_sales">Increase online store sales</option></select></label>
    <label>Google Business Profile link (if you already have one)<input type="url" value={form.google_business_profile_url} onChange={e=>update("google_business_profile_url",e.target.value)} placeholder="Paste your Google listing link" /></label>
    <label>Google listing status<select value={form.google_status} onChange={e=>update("google_status",e.target.value)}><option value="not_started">Not started</option><option value="in_progress">Setup in progress</option><option value="verification_pending">Verification pending</option><option value="verified">Verified (merchant-confirmed)</option><option value="needs_attention">Needs attention</option></select></label>
    <button type="button" className="button-primary" onClick={save} disabled={busy}>{busy?"Saving…":"Save Elevate profile"}</button>{message&&<p role="status">{message}</p>}
  </div>;
}
