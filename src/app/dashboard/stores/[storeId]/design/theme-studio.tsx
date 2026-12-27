"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { STORE_THEMES, type ThemeId } from "@/lib/store-themes";
import { IMPLEMENTED_THEME_IDS } from "@/lib/implemented-storefront-themes";

type Appearance = { accent?: string; background?: string; text?: string; headline?: string; heroDescription?: string; heroEyebrow?: string; heroCta?: string; heroArtLabel?: string; heroImageUrl?: string; logoUrl?: string; faviconUrl?: string; browserTitle?: string };
type Props = { storeId: string; initialTheme: ThemeId; initialAppearance: Appearance; allowedThemes: ThemeId[]; advancedCustomization: boolean };
type Section = "design" | "brand" | "home";
const validHex = (v: string) => /^#[0-9a-fA-F]{6}$/.test(v);

export default function ThemeStudio({ storeId, initialTheme, initialAppearance, allowedThemes, advancedCustomization }: Props) {
  const [selected,setSelected]=useState<ThemeId>(initialTheme);
  const [appearance,setAppearance]=useState<Appearance>(initialAppearance);
  const [section,setSection]=useState<Section>("design");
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
  const sections:[Section,string,string][]=[["design","1","Choose a design"],["brand","2","Add your branding"],["home","3","Edit your homepage"]];
  return <div className="theme-studio merchant-editor">
    <header className="merchant-editor-header"><div><span className="merchant-editor-kicker">YOUR ONLINE STORE</span><h1>Store design</h1><p>Three simple steps to make your shop look and feel like your brand.</p></div><Link href={`/dashboard/stores/${storeId}`} className="merchant-editor-back">← Back to dashboard</Link></header>
    <div className="merchant-editor-steps">{sections.map(([id,num,label])=><button type="button" key={id} onClick={()=>setSection(id)} className={section===id?"current":""}><span>{num}</span>{label}</button>)}</div>
    <main className="merchant-editor-card">
      {section==="design"&&<section><div className="merchant-editor-sectionhead"><div><h2>Choose the look of your store</h2><p>Pick a style you like. You can change it any time.</p></div><span className="merchant-editor-count">{themes.length} designs</span></div><input className="merchant-editor-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by theme or business type…" aria-label="Search themes"/><div className="merchant-theme-grid">{filtered.map(t=>{const active=selected===t.id;const locked=!allowedThemes.includes(t.id);return <button type="button" key={t.id} disabled={locked} onClick={()=>{setSelected(t.id);setMessage(t.name+" selected. Save to apply.");}} className={"merchant-theme-card "+(active?"chosen ":"")+(locked?"locked":"")}><div className="merchant-theme-art" style={{background:t.preview.background,color:t.preview.ink}}><div className="merchant-theme-minihead"><b>{t.name.toUpperCase()}</b><span>SHOP　 MENU</span></div><div className="merchant-theme-hero"><div><small>{t.category}</small><strong>{t.heroHeadline??t.name}</strong><p>{t.description}</p><i>{t.heroCta??"Explore store"} →</i></div><div className="merchant-theme-image" style={{background:t.preview.hero}}/></div><div className="merchant-theme-products"><i/><i/><i/></div></div><div className="merchant-theme-meta"><span><b>{t.name}</b><small>{t.category}</small></span><span className="merchant-theme-choice">{active?"✓ Selected":locked?"Upgrade":"Select theme"}</span></div></button>;})}{!filtered.length&&<p>No themes found. Try another search.</p>}</div></section>}
      {section==="brand"&&<section><h2>Make it your brand</h2><p>Add your logo and choose your main colour. We'll keep the design clean and consistent.</p><div className="merchant-editor-fields"><label>Store logo <small>PNG, JPG or WebP · max 5 MB</small><input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={e=>upload("logo",e.target.files?.[0])}/>{appearance.logoUrl&&<img src={appearance.logoUrl} alt="Your logo" className="merchant-upload-preview"/>}</label><label>Store name in browser tab<input value={appearance.browserTitle??""} maxLength={70} placeholder="Your business name" onChange={e=>setAppearance(a=>({...a,browserTitle:e.target.value}))}/></label><label className="merchant-color-field">Main brand colour <span><input type="color" value={accent} onChange={e=>setAppearance(a=>({...a,accent:e.target.value}))}/><code>{accent.toUpperCase()}</code></span></label>{advancedCustomization&&<><label className="merchant-color-field">Page background <span><input type="color" value={background} onChange={e=>setAppearance(a=>({...a,background:e.target.value}))}/><code>{background.toUpperCase()}</code></span></label><label className="merchant-color-field">Text colour <span><input type="color" value={ink} onChange={e=>setAppearance(a=>({...a,text:e.target.value}))}/><code>{ink.toUpperCase()}</code></span></label></>}</div></section>}
      {section==="home"&&<section><h2>Welcome customers to your store</h2><p>Keep it short and friendly. You can preview your changes before saving.</p><div className="merchant-editor-fields"><label>Main headline<input value={appearance.headline??""} maxLength={90} placeholder={theme.heroHeadline??"Welcome to our store"} onChange={e=>setAppearance(a=>({...a,headline:e.target.value}))}/></label><label>Small heading<input value={appearance.heroEyebrow??""} maxLength={60} placeholder="A little introduction" onChange={e=>setAppearance(a=>({...a,heroEyebrow:e.target.value}))}/></label><label>Short description<textarea value={appearance.heroDescription??""} maxLength={240} rows={3} placeholder="Tell shoppers what you offer" onChange={e=>setAppearance(a=>({...a,heroDescription:e.target.value}))}/></label><label>Button label<input value={appearance.heroCta??""} maxLength={40} placeholder="Shop now" onChange={e=>setAppearance(a=>({...a,heroCta:e.target.value}))}/></label><label>Homepage banner <small>PNG, JPG or WebP · max 5 MB</small><input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={e=>upload("hero",e.target.files?.[0])}/>{appearance.heroImageUrl&&<img src={appearance.heroImageUrl} alt="Homepage banner" className="merchant-upload-preview"/>}</label></div></section>}
      <footer className="merchant-editor-footer"><span role="status">{message}</span><button type="button" onClick={save} disabled={saving||uploading}>{saving?"Saving…":"Save changes"}</button></footer>
    </main>
    <aside className="merchant-editor-help">Your products, prices and orders are not changed when you edit your store design.</aside>
  </div>;
}
