"use client";

import "./seo.css";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Product = { id:string; name:string; slug:string; description:string; metadata:unknown };
type Image = { product_id:string; alt_text:string|null };
type Props = { storeId:string; storeName:string; slug:string; description:string; initialSeo:{title:string;description:string;noindex:boolean;socialImageUrl:string}; products:Product[]; images:Image[] };

export default function StoreSeoSettings({storeId,storeName,slug,description,initialSeo,products,images}:Props) {
  const supabase=useMemo(()=>createClient(),[]);
  const router=useRouter();
  const [title,setTitle]=useState(initialSeo.title);
  const [metaDescription,setMetaDescription]=useState(initialSeo.description);
  const [noindex,setNoindex]=useState(initialSeo.noindex);
  const [socialImageUrl,setSocialImageUrl]=useState(initialSeo.socialImageUrl);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const missingDescriptions=products.filter(p=>!p.description.trim()).length;
  const missingAlt=images.filter(i=>!i.alt_text?.trim()).length;
  const duplicateNames=products.length-new Set(products.map(p=>p.name.trim().toLowerCase())).size;
  const effectiveTitle=title.trim()||storeName;
  const effectiveDescription=metaDescription.trim()||description||"Explore products from "+storeName+".";
  async function save(){
    setBusy(true);setMessage("");
    try {
      const {data:auth}=await supabase.auth.getUser();
      if(!auth.user) throw new Error("Please sign in again.");
      const {data:store,error:readError}=await supabase.from("stores").select("settings,owner_user_id").eq("id",storeId).single();
      if(readError||!store||store.owner_user_id!==auth.user.id) throw new Error("You do not have permission to change these SEO settings.");
      const settings=store.settings&&typeof store.settings==="object"&&!Array.isArray(store.settings)?store.settings as Record<string,unknown>:{};
      const next={...settings,seo:{title:title.trim(),description:metaDescription.trim(),noindex,socialImageUrl:socialImageUrl.trim()}};
      const {error}=await supabase.from("stores").update({settings:next}).eq("id",storeId).eq("owner_user_id",auth.user.id);
      if(error) throw error;
      setMessage("SEO settings saved.");
      router.refresh();
    } catch(e){setMessage(e instanceof Error?e.message:"Unable to save SEO settings.");}
    finally{setBusy(false);}
  }
  return <div className="seo-dashboard">
    <div className="dashboard-summary">
      <article><span>SEO HEALTH CHECKS</span><strong>{(missingDescriptions?1:0)+(missingAlt?1:0)+(duplicateNames?1:0)}</strong><small>Areas to review</small></article>
      <article><span>PRODUCTS REVIEWED</span><strong>{products.length}</strong><small>In this store</small></article>
      <article><span>SEARCH VISIBILITY</span><strong>{noindex?"Hidden":"Enabled"}</strong><small>{noindex?"Search engines asked not to index":"Eligible for indexing when published"}</small></article>
    </div>
    <section className="product-form-section">
      <div className="product-section-heading"><span>01</span><div><h2>Google search appearance</h2><p>Set a clear title and description that explain what customers will find.</p></div></div>
      <label>SEO page title<input maxLength={70} value={title} onChange={e=>setTitle(e.target.value)} placeholder={storeName+" | Official Online Store"}/><small>{title.length}/70 characters · Aim for a concise, distinctive title.</small></label>
      <label>Meta description<textarea maxLength={160} rows={3} value={metaDescription} onChange={e=>setMetaDescription(e.target.value)} placeholder="Describe your store and what makes it useful to customers."/><small>{metaDescription.length}/160 characters · Write naturally and accurately.</small></label>
      <div className="seo-search-preview"><span>SEARCH RESULT PREVIEW</span><strong>{effectiveTitle}</strong><small>hub.ekhayatech.co.za/s/{slug}</small><p>{effectiveDescription}</p></div>
    </section>
    <section className="product-form-section">
      <div className="product-section-heading"><span>02</span><div><h2>Social sharing</h2><p>Use an image that represents your brand when the store link is shared.</p></div></div>
      <label>Social sharing image URL<input type="url" value={socialImageUrl} onChange={e=>setSocialImageUrl(e.target.value)} placeholder="https://yourdomain.co.za/share-image.jpg"/><small>Use a publicly accessible image, ideally 1200 × 630 pixels. A dedicated image upload will be added separately.</small></label>
    </section>
    <section className="product-form-section">
      <div className="product-section-heading"><span>03</span><div><h2>Search visibility</h2><p>Published stores can be discovered by search engines unless you opt out.</p></div></div>
      <label className="seo-toggle"><input type="checkbox" checked={noindex} onChange={e=>setNoindex(e.target.checked)}/><span><strong>Ask search engines not to index this store</strong><small>Applies a noindex instruction and excludes the store from the sitemap. Search engines may take time to reflect changes.</small></span></label>
    </section>
    <section className="product-form-section">
      <div className="product-section-heading"><span>04</span><div><h2>SEO health checks</h2><p>Practical content checks based on your current catalogue.</p></div></div>
      <ul className="seo-audit-list">
        <li><span>{missingDescriptions===0?"✓":"!"}</span><div><strong>{missingDescriptions} product descriptions missing</strong><small>Add useful, original descriptions to help customers and search engines understand your products.</small></div></li>
        <li><span>{missingAlt===0?"✓":"!"}</span><div><strong>{missingAlt} product images missing alt text</strong><small>Describe the visible product in each image. Avoid keyword stuffing.</small></div></li>
        <li><span>{duplicateNames===0?"✓":"!"}</span><div><strong>{duplicateNames} duplicate product names</strong><small>Give similar products distinct, accurate names where appropriate.</small></div></li>
      </ul>
      <p className="field-hint">Product-specific SEO title and description editing, image alt-text editing and keyword research are separate follow-on controls; this screen currently reports catalogue gaps rather than changing product records.</p>
    </section>
    {message?<p role="status" className="field-hint">{message}</p>:null}
    <button className="button button-primary" type="button" disabled={busy} onClick={save}>{busy?"Saving…":"Save SEO settings →"}</button>
  </div>;
}
