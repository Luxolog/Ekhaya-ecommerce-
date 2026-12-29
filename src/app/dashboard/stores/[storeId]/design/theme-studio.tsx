"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { STORE_THEMES, type ThemeId } from "@/lib/store-themes";
import { IMPLEMENTED_THEME_IDS } from "@/lib/implemented-storefront-themes";

type Appearance = { accent?: string; background?: string; text?: string; headline?: string; heroDescription?: string; heroEyebrow?: string; heroCta?: string; heroArtLabel?: string; heroImageUrl?: string; logoUrl?: string; faviconUrl?: string; browserTitle?: string; sections?: StudioSection[]; promoTitle?: string; promoText?: string; promoButton?: string; promoUrl?: string; testimonialsTitle?: string; testimonialsText?: string };
type Props = { storeId: string; initialTheme: ThemeId; initialAppearance: Appearance; allowedThemes: ThemeId[]; advancedCustomization: boolean };
const validHex = (v: string) => /^#[0-9a-fA-F]{6}$/.test(v);

export default function ThemeStudio({ storeId, initialTheme, initialAppearance, allowedThemes, advancedCustomization }: Props) {
  const [selected,setSelected]=useState<ThemeId>(initialTheme);
  type StudioSection={id:"hero"|"collections"|"products"|"promo"|"testimonials";visible:boolean};
  const defaultSections:StudioSection[]=[{id:"hero",visible:true},{id:"collections",visible:true},{id:"products",visible:true},{id:"promo",visible:false},{id:"testimonials",visible:false}];
  const defaultSections:StudioSection[]=[{id:"hero",visible:true},{id:"collections",visible:true},{id:"products",visible:true},{id:"promo",visible:false},{id:"testimonials",visible:false}];
  const [appearance,setAppearance]=useState<Appearance>({...initialAppearance,sections:initialAppearance.sections?.length?initialAppearance.sections as StudioSection[]:defaultSections});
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
  const headline=appearance.headline?.trim()||theme.heroHeadline||theme.name;
  const heroDescription=appearance.heroDescription?.trim()||theme.heroDescription||theme.description;
  const heroEyebrow=appearance.heroEyebrow?.trim()||theme.heroEyebrow||theme.category;
  const heroCta=appearance.heroCta?.trim()||theme.heroCta||"Explore store";

  function addSection(id:"promo"|"testimonials"){setAppearance(current=>{const sections=[...(current.sections??defaultSections)];if(sections.some(section=>section.id===id))return current;return {...current,sections:[...sections,{id,visible:true}]};});setMessage("Section added. Save to publish it on your storefront.");}\n  function moveSection(index:number,direction:-1|1){setAppearance(current=>{const sections=[...(current.sections??defaultSections)];const target=index+direction;if(target<0||target>=sections.length)return current;[sections[index],sections[target]]=[sections[target],sections[index]];return {...current,sections};});setMessage("Section order changed. Save to apply it.");}
  function toggleSection(index:number){setAppearance(current=>({...current,sections:(current.sections??defaultSections).map((section,i)=>i===index?{...section,visible:!section.visible}:section)}));setMessage("Section visibility changed. Save to apply it.");}
  function edit<K extends keyof Appearance>(key:K,value:Appearance[K]){setAppearance(current=>({...current,[key]:value}));setMessage("Unsaved design changes.");}
  async function upload(kind:"hero"|"logo"|"favicon",file?:File){
    if(!file)return;
    const types=kind==="favicon"?["image/png","image/x-icon","image/vnd.microsoft.icon","image/svg+xml"]:["image/png","image/jpeg","image/webp"];
    if(!types.includes(file.type)||file.size>5*1024*1024){setMessage("Choose a supported image smaller than 5 MB.");return;}
    setUploading(true);setMessage("");
    try{const data=new FormData();data.append("file",file);data.append("kind",kind);const res=await fetch(`/api/stores/${storeId}/brand-assets`,{method:"POST",body:data});const result=await res.json();if(!res.ok)throw new Error(result.error??"Upload failed.");const key=kind==="hero"?"heroImageUrl":kind==="logo"?"logoUrl":"faviconUrl";edit(key,result.url);setMessage("Image uploaded. Remember to save your changes.");}
    catch(e){setMessage(e instanceof Error?e.message:"Upload failed.");}finally{setUploading(false);}
  }
  async function save(){
    setSaving(true);setMessage("");
    try{const res=await fetch(`/api/stores/${storeId}/theme`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({themeId:selected,appearance})});const result=await res.json();if(!res.ok)throw new Error(result.error??"Couldn't save changes.");setMessage("Your changes are saved.");}
    catch(e){setMessage(e instanceof Error?e.message:"Couldn't save changes.");}finally{setSaving(false);}
  }
  return <div className="theme-studio merchant-editor">
    <header className="merchant-editor-header"><div><span className="merchant-editor-kicker">YOUR ONLINE STORE</span><h1>Design your store</h1><p>Choose a theme, customise your storefront message and preview changes before saving.</p></div><Link href={`/dashboard/stores/${storeId}`} className="merchant-editor-back">← Dashboard</Link></header>
    <main className="merchant-editor-card">
      <section><div className="merchant-editor-sectionhead"><div><h2>Step 1 · Choose your store look</h2><p>Pick a design. You can change it anytime.</p></div><span className="merchant-editor-count">{themes.length} designs</span></div><input className="merchant-editor-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search designs…" aria-label="Search themes"/><div className="merchant-theme-grid">{filtered.map(t=>{const active=selected===t.id;const locked=!allowedThemes.includes(t.id);return <button type="button" key={t.id} disabled={locked} onClick={()=>{setSelected(t.id);setMessage(t.name+" selected. Preview it and save to apply.");}} className={"merchant-theme-card "+(active?"chosen ":"")+(locked?"locked":"")}><div className={`merchant-theme-art theme-preview-${t.id}`} style={{background:t.preview.background,color:t.preview.ink}}><div className="merchant-theme-minihead"><b>{t.name}</b><span>THEME PREVIEW</span></div><div className="merchant-theme-hero"><div><small>{t.category}</small><strong>{t.heroHeadline??t.name}</strong><p>{t.description}</p><i>{t.heroCta??"Explore store"}</i></div><div className="merchant-theme-image" style={{background:t.preview.hero}} aria-hidden="true"/></div><div className="merchant-theme-products"><span><b>Featured</b><small>Product collection</small></span><span><b>New arrivals</b><small>Explore products</small></span><span><b>Shop online</b><small>Browse the store</small></span></div></div><div className="merchant-theme-meta"><span><b>{t.name}</b><small>{t.category}</small></span><span className="merchant-theme-choice">{active?"Selected":locked?"Upgrade":"Choose theme"}</span></div></button>;})}{!filtered.length&&<p>No designs found. Try another search.</p>}</div></section>
      <section className="merchant-studio-customizer"><div className="merchant-editor-sectionhead"><div><h2>Step 2 · Build and arrange page sections</h2><p>Move sections up or down, or hide them. Save to apply your changes to the actual storefront homepage.</p></div></div><div className="merchant-studio-section-actions"><button type="button" onClick={()=>addSection("promo")}>+ Promo banner</button><button type="button" onClick={()=>addSection("testimonials")}>+ Testimonials / story</button></div><div className="merchant-studio-section-list">{(appearance.sections??defaultSections).map((section,index)=><div className="merchant-studio-section-row" key={section.id}><strong>{section.id==="hero"?"Welcome / hero":section.id==="collections"?"Collections":section.id==="products"?"Featured products":section.id==="promo"?"Promo banner":"Testimonials / story"}</strong><label><input type="checkbox" checked={section.visible} onChange={()=>toggleSection(index)}/> Visible</label><button type="button" disabled={index===0} onClick={()=>moveSection(index,-1)}>↑</button><button type="button" disabled={index===(appearance.sections??defaultSections).length-1} onClick={()=>moveSection(index,1)}>↓</button></div>)}</div><div className="merchant-editor-sectionhead"><div><h2>Step 2 · Customise your storefront</h2><p>These changes update the preview immediately. Save when you're ready.</p></div></div>
        <div className="merchant-studio-fields">
          <label>Welcome headline<input maxLength={90} value={appearance.headline??theme.heroHeadline??theme.name} onChange={e=>edit("headline",e.target.value)} placeholder="Your store headline"/></label>
          <label>Short description<textarea rows={3} maxLength={240} value={appearance.heroDescription??theme.heroDescription??theme.description} onChange={e=>edit("heroDescription",e.target.value)} placeholder="Describe your store"/></label>
          <label>Small heading<input maxLength={60} value={appearance.heroEyebrow??theme.heroEyebrow??theme.category} onChange={e=>edit("heroEyebrow",e.target.value)} placeholder="e.g. Welcome to our store"/></label>
          <label>Button label<input maxLength={40} value={appearance.heroCta??theme.heroCta??"Explore store"} onChange={e=>edit("heroCta",e.target.value)} placeholder="Shop now"/></label>
          <label>Hero image <input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={e=>upload("hero",e.target.files?.[0])}/><small>PNG, JPG or WebP · max 5 MB</small></label>
          <label>Brand accent<input type="color" value={accent} onChange={e=>edit("accent",e.target.value)}/></label>
          {advancedCustomization&&<><label>Page background<input type="color" value={background} onChange={e=>edit("background",e.target.value)}/></label><label>Text colour<input type="color" value={ink} onChange={e=>edit("text",e.target.value)}/></label></>}
        </div>
      </section>
      <section className="merchant-studio-customizer"><div className="merchant-editor-sectionhead"><div><h2>Step 3 · Section content</h2><p>Personalise optional promo and story blocks.</p></div></div><div className="merchant-studio-fields">{(appearance.sections??defaultSections).some(s=>s.id==="promo")&&<><label>Promo title<input value={appearance.promoTitle??""} onChange={e=>edit("promoTitle",e.target.value)}/></label><label>Promo message<textarea value={appearance.promoText??""} onChange={e=>edit("promoText",e.target.value)}/></label><label>Promo button<input value={appearance.promoButton??""} onChange={e=>edit("promoButton",e.target.value)}/></label><label>Promo destination URL<input value={appearance.promoUrl??""} onChange={e=>edit("promoUrl",e.target.value)}/></label></>}{(appearance.sections??defaultSections).some(s=>s.id==="testimonials")&&<><label>Story / testimonials heading<input value={appearance.testimonialsTitle??""} onChange={e=>edit("testimonialsTitle",e.target.value)}/></label><label>Story / testimonials text<textarea value={appearance.testimonialsText??""} onChange={e=>edit("testimonialsText",e.target.value)}/></label></>}</div></section>
      <section className="merchant-studio-live-preview"><div className="merchant-editor-sectionhead"><div><h2>Live design preview</h2><p>Illustrative preview of your selected theme and edited hero content.</p></div><span className="merchant-editor-count">Preview</span></div>
        <div className="merchant-studio-preview" style={{background, color:ink}}>
          <div className="merchant-studio-preview-nav"><strong>{appearance.logoUrl?<img src={appearance.logoUrl} alt="Store logo"/>:theme.name}</strong><span>Home&nbsp;&nbsp; Shop&nbsp;&nbsp; Collections&nbsp;&nbsp; Contact</span></div>
          <div className="merchant-studio-preview-hero"><div><small style={{color:accent}}>{heroEyebrow}</small><h2>{headline}</h2><p>{heroDescription}</p><span style={{background:accent,color:"#fff"}}>{heroCta}</span></div>{appearance.heroImageUrl?<img src={appearance.heroImageUrl} alt="Store hero"/>:<div className="merchant-studio-preview-art" style={{background:theme.preview.hero}}/>}</div>
          <div className="merchant-studio-preview-products"><article/><article/><article/></div>
        </div>
      </section>
      <footer className="merchant-editor-footer"><span role="status">{message}</span><button type="button" onClick={save} disabled={saving||uploading}>{saving?"Saving…":"Save design"}</button></footer>
    </main><aside className="merchant-editor-help">Your products, prices and orders stay safe. You can edit your store anytime.</aside>
  </div>;
}
