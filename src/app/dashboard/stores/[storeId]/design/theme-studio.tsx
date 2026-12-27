"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { STORE_THEMES, type ThemeId } from "@/lib/store-themes";
import { IMPLEMENTED_THEME_IDS } from "@/lib/implemented-storefront-themes";

type Appearance = { accent?: string; background?: string; text?: string; headline?: string; heroDescription?: string; heroEyebrow?: string; heroCta?: string; heroArtLabel?: string; heroImageUrl?: string; logoUrl?: string; faviconUrl?: string; browserTitle?: string };
type Props = { storeId: string; initialTheme: ThemeId; initialAppearance: Appearance; allowedThemes: ThemeId[]; advancedCustomization: boolean };
type Section = "themes" | "brand" | "homepage" | "preview";
const validHex = (value: string) => /^#[0-9a-fA-F]{6}$/.test(value);

export default function ThemeStudio({ storeId, initialTheme, initialAppearance, allowedThemes, advancedCustomization }: Props) {
  const [selected, setSelected] = useState<ThemeId>(initialTheme);
  const [appearance, setAppearance] = useState<Appearance>(initialAppearance);
  const [section, setSection] = useState<Section>("themes");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const themes = useMemo(() => STORE_THEMES.filter(theme => IMPLEMENTED_THEME_IDS.has(theme.id)), []);
  const filtered = themes.filter(theme => (theme.name + " " + theme.category + " " + theme.description).toLowerCase().includes(search.toLowerCase()));
  const theme = themes.find(item => item.id === selected) ?? themes[0] ?? STORE_THEMES[0];
  const accent = appearance.accent && validHex(appearance.accent) ? appearance.accent : theme.preview.accent;
  const background = appearance.background && validHex(appearance.background) ? appearance.background : theme.preview.background;
  const ink = appearance.text && validHex(appearance.text) ? appearance.text : theme.preview.ink;
  const nav: { id: Section; title: string; sub: string }[] = [
    { id: "themes", title: "Theme & Layout", sub: "Choose your store design" },
    { id: "brand", title: "Branding", sub: "Logo and brand colours" },
    { id: "homepage", title: "Homepage", sub: "Banner and welcome text" },
    { id: "preview", title: "Store Preview", sub: "Review your changes" },
  ];

  async function upload(kind: "hero" | "logo" | "favicon", file?: File) {
    if (!file) return;
    const types = kind === "favicon" ? ["image/png", "image/x-icon", "image/vnd.microsoft.icon", "image/svg+xml"] : ["image/png", "image/jpeg", "image/webp"];
    if (!types.includes(file.type) || file.size > 5 * 1024 * 1024) { setMessage("Please use a supported image under 5 MB."); return; }
    setUploading(true); setMessage("");
    try {
      const data = new FormData(); data.append("file", file); data.append("kind", kind);
      const response = await fetch(`/api/stores/${storeId}/brand-assets`, { method: "POST", body: data });
      const result = await response.json(); if (!response.ok) throw new Error(result.error ?? "Upload failed.");
      const key = kind === "hero" ? "heroImageUrl" : kind === "logo" ? "logoUrl" : "faviconUrl";
      setAppearance(current => ({ ...current, [key]: result.url })); setMessage("Image uploaded. Save changes to apply it.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Image upload failed."); }
    finally { setUploading(false); }
  }

  async function save() {
    setSaving(true); setMessage("");
    try {
      const response = await fetch(`/api/stores/${storeId}/theme`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ themeId: selected, appearance }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error ?? "Could not save changes.");
      setMessage("Saved successfully. Your storefront design is updated.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save changes."); }
    finally { setSaving(false); }
  }

  return <div className="theme-studio theme-studio-simple">
    <header className="theme-studio-heading"><div><div className="eyebrow">STORE EDITOR</div><h2>Make your store yours</h2><p>Choose a design, add your branding and edit your homepage. Your products and orders stay safe.</p></div><Link className="button button-outline" href={`/dashboard/stores/${storeId}`}>← Store dashboard</Link></header>
    <div className="theme-editor-layout">
      <nav className="theme-editor-nav" aria-label="Store editor sections">{nav.map(item => <button type="button" key={item.id} className={section === item.id ? "active" : ""} onClick={() => setSection(item.id)}><b>{item.title}</b><small>{item.sub}</small></button>)}</nav>
      <main className="theme-editor-panel">
        {section === "themes" && <section><div className="theme-editor-title"><div><h2>Choose a storefront design</h2><p>25 distinct themes. Pick one to see it in your preview.</p></div><span>{themes.length} designs</span></div><label className="theme-search"><span>⌕</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search designs…" aria-label="Search themes"/></label><div className="theme-grid">{filtered.map(item => {const locked = !allowedThemes.includes(item.id); const active = selected === item.id; return <button type="button" key={item.id} disabled={locked} onClick={() => { setSelected(item.id); setMessage(item.name + " selected. Save changes to apply."); }} className={"theme-choice " + (active ? "theme-choice-active" : "") + (locked ? " theme-choice-locked" : "")}><div className="theme-preview" style={{background:item.preview.background,color:item.preview.ink}}><div className="theme-preview-nav"><b>{item.name.toUpperCase()}</b><span>SHOP　 MENU</span></div><div className="theme-preview-hero"><div><small>{item.category}</small><strong>{item.heroHeadline ?? item.name}</strong><p>{item.description}</p><i>{item.heroCta ?? "Explore collection"} →</i></div><div className="theme-preview-art" style={{background:item.preview.hero}}><span>{item.category}</span></div></div><div className="theme-preview-products"><i/><i/><i/></div></div><div className="theme-choice-info"><span><strong>{item.name}</strong><small>{item.category} · {item.description}</small></span><b>{active ? "✓ Selected" : locked ? "🔒 Upgrade" : "Choose"}</b></div></button>;})}{!filtered.length && <p>No designs found. Try a different search.</p>}</div></section>}
        {section === "brand" && <section><h2>Your brand</h2><p>Keep your store consistent with your business identity.</p><div className="theme-customizer-grid"><label>Store logo<input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={event => upload("logo",event.target.files?.[0])}/>{appearance.logoUrl && <img src={appearance.logoUrl} alt="Uploaded logo" style={{maxWidth:140,maxHeight:70}}/>}</label><label>Browser tab name<input value={appearance.browserTitle ?? ""} maxLength={70} placeholder="Your store name" onChange={event => setAppearance(current => ({...current,browserTitle:event.target.value}))}/></label><label>Favicon<input type="file" accept="image/png,image/x-icon,image/vnd.microsoft.icon,image/svg+xml" disabled={uploading} onChange={event => upload("favicon",event.target.files?.[0])}/>{appearance.faviconUrl && <img src={appearance.faviconUrl} alt="Favicon" style={{width:32,height:32}}/>}</label><label>Brand colour<input type="color" value={accent} onChange={event => setAppearance(current => ({...current,accent:event.target.value}))}/></label><label>Page background<input type="color" value={background} disabled={!advancedCustomization} onChange={event => setAppearance(current => ({...current,background:event.target.value}))}/></label><label>Text colour<input type="color" value={ink} disabled={!advancedCustomization} onChange={event => setAppearance(current => ({...current,text:event.target.value}))}/></label></div>{!advancedCustomization && <p className="theme-upgrade-note">Advanced background and text colours require an eligible plan.</p>}</section>}
        {section === "homepage" && <section><h2>Homepage content</h2><p>Set the welcome message customers see when they visit your store.</p><div className="theme-customizer-grid"><label>Main headline<input value={appearance.headline ?? ""} maxLength={90} placeholder={theme.heroHeadline ?? "Welcome to our store"} onChange={event => setAppearance(current => ({...current,headline:event.target.value}))}/></label><label>Small heading<input value={appearance.heroEyebrow ?? ""} maxLength={60} placeholder="A short label above the headline" onChange={event => setAppearance(current => ({...current,heroEyebrow:event.target.value}))}/></label><label>Short description<textarea value={appearance.heroDescription ?? ""} maxLength={240} rows={3} placeholder="Tell customers what makes your store special" onChange={event => setAppearance(current => ({...current,heroDescription:event.target.value}))}/></label><label>Button text<input value={appearance.heroCta ?? ""} maxLength={40} placeholder="Shop our collection" onChange={event => setAppearance(current => ({...current,heroCta:event.target.value}))}/></label><label>Banner image<input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={event => upload("hero",event.target.files?.[0])}/>{appearance.heroImageUrl && <img src={appearance.heroImageUrl} alt="Homepage banner" style={{maxWidth:180,maxHeight:90}}/>}</label><label>Image panel label<input value={appearance.heroArtLabel ?? ""} maxLength={50} placeholder="Optional image caption" onChange={event => setAppearance(current => ({...current,heroArtLabel:event.target.value}))}/></label></div></section>}
        {section === "preview" && <section><h2>Storefront preview</h2><p>Review your selected design and content before saving.</p><div className="theme-live-preview" style={{background,color:ink,borderColor:accent}}><div className="eyebrow">{appearance.heroEyebrow || theme.category}</div><h3>{appearance.headline?.trim() || theme.heroHeadline || theme.name}</h3><p>{appearance.heroDescription?.trim() || theme.description}</p>{appearance.heroImageUrl && <img src={appearance.heroImageUrl} alt="Store banner" style={{maxWidth:"100%",maxHeight:260,objectFit:"cover"}}/>}<span style={{background:accent,color:"#fff"}}>{appearance.heroCta || theme.heroCta || "Shop collection"}</span><small>Selected design: {theme.name}</small></div></section>}
        <footer className="theme-editor-save"><span role="status">{message}</span><button className="button button-primary" type="button" onClick={save} disabled={saving || uploading}>{saving ? "Saving…" : "Save changes"}</button></footer>
      </main>
    </div>
  </div>;
}
