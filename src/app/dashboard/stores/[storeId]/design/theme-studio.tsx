"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { STORE_THEMES, type ThemeId } from "@/lib/store-themes";
import { IMPLEMENTED_THEME_IDS } from "@/lib/implemented-storefront-themes";

type Appearance = { accent?: string; background?: string; text?: string; headline?: string; heroDescription?: string; heroEyebrow?: string; heroCta?: string; heroArtLabel?: string; heroImageUrl?: string; logoUrl?: string; faviconUrl?: string; browserTitle?: string };
type Props = { storeId: string; initialTheme: ThemeId; initialAppearance: Appearance; allowedThemes: ThemeId[]; advancedCustomization: boolean };
const validHex = (v: string) => /^#[0-9a-fA-F]{6}$/.test(v);

export default function ThemeStudio({ storeId, initialTheme, initialAppearance, allowedThemes, advancedCustomization }: Props) {
  const [selected,setSelected]=useState<ThemeId>(initialTheme);
  const [appearance,setAppearance]=useState<Appearance>(initialAppearance);
  const [saving,setSaving]=useState(false);
  const [uploading,setUploading]=useState(false);
  const [message,setMessage]=useState("");
  const [search,setSearch]=useState("");
  const themes=useMemo(()=>STORE_THEMES.filter(t=>IMPLEMENTED_THEME_IDS.has(t.id)),[]);
  const filtered=themes.filter(t=>(t.name+" "+t.category+" "+t.description).toLowerCase().includes(search.toLowerCase()));
  const theme=themes.find(t=>t.id===selected)??themes[0]??STORE_THEMES[0];
  const accent=appearance.accent&&validHex(appearance.accent)?appearance.accent:theme.preview.accent;
  const background=appearance.background&&validHex(appearance.background)?appearance.background:theme.preview.background;
  const ink=appearance.text&&validHex(appearance.text)?appearance.text:theme.preview.ink;

  async function upload(kind:"hero"|"logo"|"favicon",file?:File){
    if(!file)return;
    const types=kind==="favicon"?["image/png","image/x-icon","image/vnd.microsoft.icon","image/svg+xml"]:["image/png","image/jpeg","image/webp"];
    if(!types.includes(file.type)||file.size>5*1024*1024){setMessage("Choose a supported image smaller than 5 MB.");return;}
    setUploading(true);setMessage("");
    try{const data=new FormData();data.append("file",file);data.append("kind",kind);const res=await fetch(`/api/stores/${storeId}/brand-assets`,{method:"POST",body:data});const result=await res.json();if(!res.ok)throw new Error(result.error??"Upload failed.");const key=kind==="hero"?"heroImageUrl":kind==="logo"?"logoUrl":"faviconUrl";setAppearance(current=>({...current,[key]:result.url}));setMessage("Image uploaded. Remember to save your changes.");}
    catch(e){setMessage(e instanceof Error?e.message:"Upload failed.");}finally{setUploading(false);}
  }
  async function save(){
    setSaving(true);setMessage("");
    try{const res=await fetch(`/api/stores/${storeId}/theme`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({themeId:selected,appearance})});const result=await res.json();if(!res.ok)throw new Error(result.error??"Couldn't save changes.");setMessage("Your changes are saved.");}
    catch(e){setMessage(e instanceof Error?e.message:"Couldn't save changes.");}finally{setSaving(false);}
  }
  return <div className="theme-studio merchant-editor">
    <header className="merchant-editor-header"><div><span className="merchant-editor-kicker">YOUR ONLINE STORE</span><h1>Design your store</h1><p>Choose a storefront theme, preview its layout and save your design.</p></div><Link href={`/dashboard/stores/${storeId}`} className="merchant-editor-back">← Dashboard</Link></header>
    <main className="merchant-editor-card">
      <section><div className="merchant-editor-sectionhead"><div><h2>Step 1 · Choose your store look</h2><p>Pick a design. You can change it anytime.</p></div><span className="merchant-editor-count">{themes.length} designs</span></div><input className="merchant-editor-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search designs…" aria-label="Search themes"/><div className="merchant-theme-grid">{filtered.map(t=>{const active=selected===t.id;const locked=!allowedThemes.includes(t.id);return <button type="button" key={t.id} disabled={locked} onClick={()=>{setSelected(t.id);setMessage(t.name+" selected. Save your changes to apply.");}} className={"merchant-theme-card "+(active?"chosen ":"")+(locked?"locked":"")}><div className={`merchant-theme-art theme-preview-${t.id}`} style={{background:t.preview.background,color:t.preview.ink}}><div className="merchant-theme-minihead"><b>{t.name}</b><span>STORE PREVIEW</span></div><div className="merchant-theme-hero"><div><small>{t.category}</small><strong>{t.heroHeadline??t.name}</strong><p>{t.description}</p><i>{t.heroCta??"Explore store"}</i></div><div className="merchant-theme-image" style={{background:t.preview.hero}} aria-hidden="true"/></div><div className="merchant-theme-products"><span><b>Featured</b><small>Product collection</small></span><span><b>New arrivals</b><small>Explore products</small></span><span><b>Shop online</b><small>Browse the store</small></span></div></div><div className="merchant-theme-meta"><span><b>{t.name}</b><small>{t.category}</small></span><span className="merchant-theme-choice">{active?"Selected":locked?"Upgrade":"Choose theme"}</span></div></button>;})}{!filtered.length&&<p>No designs found. Try another search.</p>}</div></section>
      <footer className="merchant-editor-footer"><span role="status">{message}</span><button type="button" onClick={save} disabled={saving||uploading}>{saving?"Saving…":"Save and finish"}</button></footer>
    </main><aside className="merchant-editor-help">Your products, prices and orders stay safe. You can edit your store anytime.</aside>
  </div>;
}
