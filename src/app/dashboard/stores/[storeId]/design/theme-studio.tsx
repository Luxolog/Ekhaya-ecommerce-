"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { STORE_THEMES, type ThemeId } from "@/lib/store-themes";
import { IMPLEMENTED_THEME_IDS } from "@/lib/implemented-storefront-themes";

type Appearance = { accent?: string; background?: string; text?: string; headline?: string; heroDescription?: string; heroEyebrow?: string; heroCta?: string; heroArtLabel?: string; heroImageUrl?: string; logoUrl?: string; faviconUrl?: string; browserTitle?: string };
type Props = {
  storeId: string;
  initialTheme: ThemeId;
  initialAppearance: Appearance;
  allowedThemes: ThemeId[];
  advancedCustomization: boolean;
};

const validHex = (value: string) => /^#[0-9a-fA-F]{6}$/.test(value);

export default function ThemeStudio({ storeId, initialTheme, initialAppearance, allowedThemes, advancedCustomization }: Props) {
  const [selected, setSelected] = useState<ThemeId>(initialTheme);
  const [appearance, setAppearance] = useState<Appearance>(initialAppearance);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [category, setCategory] = useState("All Themes");
  const [search, setSearch] = useState("");
  const [previewTheme, setPreviewTheme] = useState<ThemeId | null>(null);
  const availableThemes = useMemo(() => STORE_THEMES.filter((theme) => IMPLEMENTED_THEME_IDS.has(theme.id)), []);
  const filteredThemes = useMemo(() => availableThemes.filter((theme) => (category === "All Themes" || theme.category.toLowerCase().includes(category.toLowerCase()) || theme.name.toLowerCase().includes(category.toLowerCase())) && (theme.name + " " + theme.category + " " + theme.description).toLowerCase().includes(search.toLowerCase())), [availableThemes, category, search]);
  const previewTarget = availableThemes.find((theme) => theme.id === previewTheme);
  const selectedTheme = useMemo(() => availableThemes.find((theme) => theme.id === selected) ?? availableThemes[0] ?? STORE_THEMES[0], [selected, availableThemes]);
  const accent = appearance.accent && validHex(appearance.accent) ? appearance.accent : selectedTheme.preview.accent;
  const background = appearance.background && validHex(appearance.background) ? appearance.background : selectedTheme.preview.background;
  const text = appearance.text && validHex(appearance.text) ? appearance.text : selectedTheme.preview.ink;

  async function uploadBrandAsset(kind: "hero" | "logo" | "favicon", file?: File) {
    if (!file) return;
    const allowed = kind === "favicon" ? ["image/png", "image/x-icon", "image/vnd.microsoft.icon", "image/svg+xml"] : ["image/png", "image/jpeg", "image/webp"];
    if (!allowed.includes(file.type) || file.size > 5 * 1024 * 1024) { setMessage("Unsupported image type or file exceeds 5 MB."); return; }
    setUploading(true); setMessage("");
    try {
      const data = new FormData(); data.append("file", file); data.append("kind", kind);
      const response = await fetch(`/api/stores/${storeId}/brand-assets`, { method: "POST", body: data });
      const result = await response.json(); if (!response.ok) throw new Error(result.error ?? "Upload failed.");
      const key = kind === "hero" ? "heroImageUrl" : kind === "logo" ? "logoUrl" : "faviconUrl";
      setAppearance((current) => ({ ...current, [key]: result.url })); setMessage(`${kind} uploaded. Save storefront design to apply it.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Upload failed."); }
    finally { setUploading(false); }
  }

  async function saveTheme() {
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/stores/${storeId}/theme`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ themeId: selected, appearance }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not save your theme.");
      setMessage("Your storefront design has been saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save your theme.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="theme-studio">
      <div className="theme-studio-heading">
        <div><div className="eyebrow">THEME LIBRARY</div><h2>Choose your storefront look</h2><p>Switch designs whenever you like. Your products, orders and store details stay unchanged.</p></div>
        <Link className="button button-outline" href={`/dashboard/stores/${storeId}`}>Back to store</Link>
      </div>
      <div className="theme-studio-toolbar">
        <div className="theme-category-tabs">{["All Themes","Fashion","Beauty","Home & Living","Electronics","Food & Beverage","Education","Services","Minimal"].map((item)=><button type="button" key={item} className={category===item?"active":""} onClick={()=>setCategory(item)}>{item}{item==="All Themes"&&<b>{availableThemes.length}</b>}</button>)}</div>
        <label className="theme-search"><span>⌕</span><input value={search} onChange={(event)=>setSearch(event.target.value)} placeholder="Search themes…" aria-label="Search themes"/></label>
      </div>
      <div className="theme-grid">
        {filteredThemes.map((theme)=>{const unlocked=allowedThemes.includes(theme.id);const active=selected===theme.id;return <article key={theme.id} className={"theme-choice "+(active?"theme-choice-active":"")+(unlocked?"":" theme-choice-locked")}>
          <div className="theme-preview" data-layout={theme.layout??theme.id} data-theme={theme.id} style={{background:theme.preview.background,color:theme.preview.ink,"--theme-accent":theme.preview.accent,"--theme-hero":theme.preview.hero} as React.CSSProperties}>
            <div className="theme-preview-nav"><span className="theme-preview-brand">{theme.name.toUpperCase()}</span><span className="theme-preview-menu">SHOP　 DISCOVER　 BAG</span></div>
            <div className="theme-preview-hero"><div className="theme-preview-copy"><small>{theme.heroEyebrow??theme.category.toUpperCase()}</small><strong>{theme.heroHeadline??theme.name}</strong><p>{theme.heroDescription??theme.description}</p><i>{theme.heroCta??"Explore collection"} <b>↗</b></i></div><div className={"theme-preview-art theme-art-"+theme.id} aria-hidden="true"><div className="theme-art-orbit"/><div className="theme-art-object"/><div className="theme-art-leaf leaf-one"/><div className="theme-art-leaf leaf-two"/><div className="theme-art-extra"/><span className="theme-art-caption">{theme.name}</span></div></div>
            <div className="theme-preview-discovery"><span>{theme.category}</span><b>Explore the edit</b><div className="theme-preview-products"><i/><i/><i/></div></div>
          </div><div className="theme-choice-info"><div><strong>{theme.name}</strong><small>{theme.description}</small></div><span className={active?"theme-selected-mark":"theme-radio"}>{active?"✓":""}</span></div>
          <div className="theme-choice-actions"><button type="button" className="theme-preview-action" onClick={()=>setPreviewTheme(theme.id)}>◉ Preview</button><button type="button" className="theme-use-action" disabled={!unlocked} onClick={()=>{setSelected(theme.id);setMessage(theme.name+" selected. Save to apply it to your storefront.");}}>✓ Use Theme</button></div>{!unlocked&&<span className="theme-lock-label">Upgrade plan to unlock</span>}{active&&<span className="theme-active-label">SELECTED</span>}</article>;})}
        {!filteredThemes.length&&<div className="theme-no-results">No themes match your search. Try another keyword.</div>}
      </div>
      {previewTarget&&<div className="theme-preview-modal" role="dialog" aria-modal="true"><button type="button" className="theme-preview-close" onClick={()=>setPreviewTheme(null)}>×</button><div className="theme-preview-modal-heading"><span>STOREFRONT EXPERIENCE PREVIEW</span><h2>{previewTarget.name}</h2><p>{previewTarget.description}</p></div><div className={"theme-preview-large theme-art-"+previewTarget.id} data-theme={previewTarget.id} style={{background:previewTarget.preview.background,color:previewTarget.preview.ink,"--theme-accent":previewTarget.preview.accent,"--theme-hero":previewTarget.preview.hero} as React.CSSProperties}><header><b>{previewTarget.name.toUpperCase()}</b><nav><span>Discover</span><span>Collections</span><span>Shop</span><span>About</span><span>Bag</span></nav></header><section><div><small>{previewTarget.heroEyebrow??previewTarget.category.toUpperCase()}</small><h3>{previewTarget.heroHeadline??previewTarget.name}</h3><p>{previewTarget.heroDescription??previewTarget.description}</p><button>{previewTarget.heroCta??"Explore collection"} →</button></div><div className="theme-preview-modal-art"><div className="theme-art-object"/><div className="theme-art-leaf leaf-one"/><div className="theme-art-leaf leaf-two"/></div></section><footer><b>Featured collection</b><div><i/><i/><i/><i/></div></footer></div><div className="theme-preview-modal-actions"><button className="button button-outline" onClick={()=>setPreviewTheme(null)}>Keep browsing</button><button className="button button-primary" onClick={()=>{setSelected(previewTarget.id);setPreviewTheme(null);setMessage(previewTarget.name+" selected. Save to apply it to your storefront.");}}>Use this theme</button></div></div>}
      <section className="theme-customizer">
        <div className="eyebrow">BRAND CUSTOMISATION</div>
        <h2>Make it yours</h2>
        <p>Match your storefront to your existing brand identity. Your selected industry layout and store functionality will remain unchanged.</p>
        <div className="theme-customizer-grid">
          <label>Browser tab store name<input value={appearance.browserTitle ?? ""} maxLength={70} placeholder="Your shop name" onChange={(event) => setAppearance((current) => ({ ...current, browserTitle: event.target.value }))} /></label>
          <label>Hero / banner image<input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={(event) => uploadBrandAsset("hero", event.target.files?.[0])} />{appearance.heroImageUrl && <img src={appearance.heroImageUrl} alt="Hero preview" style={{maxWidth:"140px",maxHeight:"70px"}}/>}</label>
          <label>Store logo<input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={(event) => uploadBrandAsset("logo", event.target.files?.[0])} />{appearance.logoUrl && <img src={appearance.logoUrl} alt="Logo preview" style={{maxWidth:"140px",maxHeight:"70px"}}/>}</label>
          <label>Favicon<input type="file" accept="image/png,image/x-icon,image/vnd.microsoft.icon,image/svg+xml" disabled={uploading} onChange={(event) => uploadBrandAsset("favicon", event.target.files?.[0])} />{appearance.faviconUrl && <img src={appearance.faviconUrl} alt="Favicon preview" style={{width:"32px",height:"32px"}}/>}</label>
          <label>Homepage headline<input value={appearance.headline ?? ""} maxLength={90} placeholder="A great headline for your store" onChange={(event) => setAppearance((current) => ({ ...current, headline: event.target.value }))} /></label>
          <label>Hero short description<textarea value={appearance.heroDescription ?? ""} maxLength={240} rows={3} placeholder="Describe your store or featured range" onChange={(event) => setAppearance((current) => ({ ...current, heroDescription: event.target.value }))} /></label>
          <label>Hero eyebrow / small heading<input value={appearance.heroEyebrow ?? ""} maxLength={60} placeholder="A short label above your headline" onChange={(event) => setAppearance((current) => ({ ...current, heroEyebrow: event.target.value }))} /></label>
          <label>Hero button text<input value={appearance.heroCta ?? ""} maxLength={40} placeholder="Shop our collection" onChange={(event) => setAppearance((current) => ({ ...current, heroCta: event.target.value }))} /></label>
          <label>Image panel label<input value={appearance.heroArtLabel ?? ""} maxLength={50} placeholder="Text shown over the hero image" onChange={(event) => setAppearance((current) => ({ ...current, heroArtLabel: event.target.value }))} /></label>
          <label>Primary brand colour<input type="color" value={accent} onChange={(event) => setAppearance((current) => ({ ...current, accent: event.target.value }))} /></label>
          <label>Page background<input type="color" value={background} disabled={!advancedCustomization} onChange={(event) => setAppearance((current) => ({ ...current, background: event.target.value }))} /></label>
          <label>Text colour<input type="color" value={text} disabled={!advancedCustomization} onChange={(event) => setAppearance((current) => ({ ...current, text: event.target.value }))} /></label>
        </div>
        {!advancedCustomization && <p className="theme-upgrade-note">Your primary brand colour and homepage headline are available on every plan. Business and Growth also unlock page background and text colour controls.</p>}
        <div className="theme-save-row"><span role="status">{message}</span><button className="button button-primary" type="button" onClick={saveTheme} disabled={saving}>{saving ? "Saving…" : "Save storefront design"}</button></div>
      </section>
      <aside className="theme-live-preview" style={{ background, color: text, borderColor: accent }}>
        <div className="eyebrow">DESIGN PREVIEW</div><h3>{appearance.headline?.trim() || selectedTheme.name + " for your brand"}</h3><p>{selectedTheme.description}</p><span style={{ background: accent, color: "#fff" }}>SHOP COLLECTION</span>
      </aside>
    </div>
  );
}
