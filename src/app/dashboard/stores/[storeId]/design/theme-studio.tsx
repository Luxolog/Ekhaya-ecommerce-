"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { STORE_THEMES, type ThemeId } from "@/lib/store-themes";

type Appearance = { accent?: string; background?: string; text?: string; headline?: string };
type Props = {
  storeId: string;
  initialTheme: ThemeId;
  initialAppearance: Appearance;
  allowedThemes: ThemeId[];
  advancedCustomization: boolean;
  initialFaviconUrl?: string;
  initialLogoUrl?: string;
};

const validHex = (value: string) => /^#[0-9a-fA-F]{6}$/.test(value);

export default function ThemeStudio({ storeId, initialTheme, initialAppearance, allowedThemes, advancedCustomization, initialFaviconUrl = "", initialLogoUrl = "" }: Props) {
  const [selected, setSelected] = useState<ThemeId>(initialTheme);
  const [appearance, setAppearance] = useState<Appearance>(initialAppearance);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [faviconUrl, setFaviconUrl] = useState(initialFaviconUrl);\n  const [logoUrl, setLogoUrl] = useState(initialLogoUrl);\n  const [logoMessage, setLogoMessage] = useState("");\n  const [logoSaving, setLogoSaving] = useState(false);
  const [faviconMessage, setFaviconMessage] = useState("");
  const [faviconSaving, setFaviconSaving] = useState(false);
  const selectedTheme = useMemo(() => STORE_THEMES.find((theme) => theme.id === selected) ?? STORE_THEMES[0], [selected]);
  const accent = appearance.accent && validHex(appearance.accent) ? appearance.accent : selectedTheme.preview.accent;
  const background = appearance.background && validHex(appearance.background) ? appearance.background : selectedTheme.preview.background;
  const text = appearance.text && validHex(appearance.text) ? appearance.text : selectedTheme.preview.ink;

  async function uploadFavicon(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setFaviconSaving(true); setFaviconMessage("");
    try {
      const form = new FormData(); form.append("favicon", file);
      const response = await fetch(`/api/stores/${storeId}/favicon`, { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not upload favicon.");
      setFaviconUrl(result.faviconUrl); setFaviconMessage("Favicon saved. It will appear on your merchant website.");
    } catch (error) { setFaviconMessage(error instanceof Error ? error.message : "Upload failed."); }
    finally { setFaviconSaving(false); event.target.value = ""; }
  }

  async function uploadLogo(event: React.ChangeEvent<HTMLInputElement>) {\n    const file = event.target.files?.[0]; if (!file) return; setLogoSaving(true); setLogoMessage("");\n    try { const form = new FormData(); form.append("logo", file); const response = await fetch(`/api/stores/${storeId}/logo`, { method: "POST", body: form }); const result = await response.json(); if (!response.ok) throw new Error(result.error ?? "Could not upload logo."); setLogoUrl(result.logoUrl); setLogoMessage("Logo saved for this merchant website."); } catch (error) { setLogoMessage(error instanceof Error ? error.message : "Upload failed."); } finally { setLogoSaving(false); event.target.value = ""; }\n  }\n\n  async function saveTheme() {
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
      <div className="theme-grid">
        {STORE_THEMES.map((theme) => {
          const unlocked = allowedThemes.includes(theme.id);
          const active = selected === theme.id;
          return (
            <button type="button" key={theme.id} className={`theme-choice ${active ? "theme-choice-active" : ""} ${!unlocked ? "theme-choice-locked" : ""}`} onClick={() => { if (unlocked) { setSelected(theme.id); setMessage(""); } }} aria-pressed={active} disabled={!unlocked}>
              <div className="theme-preview" data-theme={theme.id} style={{ background: theme.preview.background, color: theme.preview.ink }}>
                <div className="theme-preview-nav"><span>YOUR BRAND</span><span>SHOP　 ABOUT　 BAG</span></div>
                <div className="theme-preview-hero" style={{ background: theme.preview.hero }}>
                  <small>{theme.category.toUpperCase()}</small>
                  <strong>{theme.id === "luxury" ? "The art of living well." : theme.id === "boutique" ? "Made to be noticed." : theme.id === "beauty" ? "A little more you." : theme.id === "retail" ? "Find your everyday favourites." : theme.id === "driving" ? "Your journey starts here." : theme.id === "insurance" ? "Protection for what matters." : theme.id === "household" ? "Make everyday living easier." : "Good things, thoughtfully chosen."}</strong>
                  <i style={{ background: theme.preview.accent }}>EXPLORE</i>
                </div>
                <div className="theme-preview-products"><span/><span/><span/></div>
              </div>
              <div className="theme-choice-info"><div><strong>{theme.name}</strong><small>{theme.description}</small></div><span className={active ? "theme-selected-mark" : "theme-radio"}>{active ? "✓" : ""}</span></div>
              {!unlocked && <span className="theme-lock-label">Available on Business and Growth</span>}
              {active && <span className="theme-active-label">SELECTED</span>}
            </button>
          );
        })}
      </div>
      <section className="theme-customizer">\n        <div className="eyebrow">WEBSITE BRANDING</div>\n        <h2>Business logo &amp; browser favicon</h2>\n        <p>Manage the logo shown on your merchant website and its browser tab icon. These assets are saved separately for this merchant.</p>\n        <div className="theme-customizer-grid">\n          <label>Business logo (PNG, JPG, WebP or SVG; max 2 MB)<input type="file" accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml" onChange={uploadLogo} disabled={logoSaving} /></label>\n          {logoUrl ? <div><img src={logoUrl} alt="Current merchant logo" width={120} height={60} style={{ objectFit: "contain" }} /><small>Current logo preview</small></div> : <small>No merchant logo uploaded yet.</small>}\n        </div>\n        <div className="theme-save-row"><span role="status">{logoSaving ? "Uploading logo…" : logoMessage}</span></div>\n        <h3>Browser tab favicon</h3>
        <p>Upload a small icon for this merchant website. It is saved for this store only; Ekhaya Digital’s dashboard icon stays the same.</p>
        <div className="theme-customizer-grid">
          <label>Favicon file (PNG, ICO or SVG; max 512 KB)<input type="file" accept=".png,.ico,.svg,image/png,image/x-icon,image/vnd.microsoft.icon,image/svg+xml" onChange={uploadFavicon} disabled={faviconSaving} /></label>
          {faviconUrl ? <div><img src={faviconUrl} alt="Current merchant favicon" width={48} height={48} style={{ objectFit: "contain" }} /><small>Current favicon preview</small></div> : <small>No merchant favicon uploaded. The platform default will be used.</small>}
        </div>
        <div className="theme-save-row"><span role="status">{faviconSaving ? "Uploading…" : faviconMessage}</span></div>
      </section>
      <section className="theme-customizer">
        <div className="eyebrow">BRAND CUSTOMISATION</div>
        <h2>Make it yours</h2>
        <p>Match your storefront to your existing brand identity. Your selected industry layout and store functionality will remain unchanged.</p>
        <div className="theme-customizer-grid">
          <label>Homepage headline<input value={appearance.headline ?? ""} maxLength={90} placeholder="A great headline for your store" onChange={(event) => setAppearance((current) => ({ ...current, headline: event.target.value }))} /></label>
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
