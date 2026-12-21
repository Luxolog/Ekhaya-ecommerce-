"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { STORE_THEMES, type ThemeId } from "@/lib/store-themes";

type Appearance = { accent?: string; background?: string; text?: string; headline?: string; heroDescription?: string; heroCta?: string; heroEyebrow?: string; heroArt?: "show" | "hide" };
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
  const [publishing, setPublishing] = useState(false);
  const [message, setMessage] = useState("");
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop");
  const selectedTheme = useMemo(() => STORE_THEMES.find((theme) => theme.id === selected) ?? STORE_THEMES[0], [selected]);
  const accent = appearance.accent && validHex(appearance.accent) ? appearance.accent : selectedTheme.preview.accent;
  const background = appearance.background && validHex(appearance.background) ? appearance.background : selectedTheme.preview.background;
  const text = appearance.text && validHex(appearance.text) ? appearance.text : selectedTheme.preview.ink;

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
      setMessage("Draft saved. It is not live until you publish it.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save your theme.");
    } finally {
      setSaving(false);
    }
  }

  async function publishDraft() {
    setPublishing(true);
    setMessage("");
    try {
      const response = await fetch(`/api/stores/${storeId}/design/publish`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not publish the design.");
      setMessage("Design published to your live storefront.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not publish the design.");
    } finally {
      setPublishing(false);
    }
  }

  async function rollbackDraft() {
    setPublishing(true);
    setMessage("");
    try {
      const response = await fetch(`/api/stores/${storeId}/design/rollback`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not restore the live design.");
      setSelected(result.draft.themeId);
      setAppearance(result.draft.appearance ?? {});
      setMessage("Draft restored from the current live storefront design.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not restore the live design.");
    } finally {
      setPublishing(false);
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
      <section className="theme-customizer">
        <div className="eyebrow">BRAND CUSTOMISATION</div>
        <h2>Make it yours</h2>
        <p>Match your storefront to your existing brand identity. Your selected industry layout and store functionality will remain unchanged.</p>
        <div className="theme-customizer-grid">
          <label>Homepage headline<input value={appearance.headline ?? ""} maxLength={90} placeholder="A great headline for your store" onChange={(event) => setAppearance((current) => ({ ...current, headline: event.target.value }))} /></label>
          <label>Hero description<textarea value={appearance.heroDescription ?? ""} maxLength={240} rows={3} placeholder="Tell visitors what makes your store special" onChange={(event) => setAppearance((current) => ({ ...current, heroDescription: event.target.value }))} /></label>
          <label>Hero button text<input value={appearance.heroCta ?? ""} maxLength={35} placeholder="Shop now" onChange={(event) => setAppearance((current) => ({ ...current, heroCta: event.target.value }))} /></label>
          <label>Hero eyebrow / section label<input value={appearance.heroEyebrow ?? ""} maxLength={60} placeholder="THE OFFICIAL ONLINE STORE" onChange={(event) => setAppearance((current) => ({ ...current, heroEyebrow: event.target.value }))} /></label>
          <label>Hero artwork visibility<select value={appearance.heroArt ?? "show"} onChange={(event) => setAppearance((current) => ({ ...current, heroArt: event.target.value as "show" | "hide" }))}><option value="show">Show decorative artwork</option><option value="hide">Hide artwork for a clean layout</option></select></label>
          <label>Primary brand colour<input type="color" value={accent} onChange={(event) => setAppearance((current) => ({ ...current, accent: event.target.value }))} /></label>
          <label>Page background<input type="color" value={background} disabled={!advancedCustomization} onChange={(event) => setAppearance((current) => ({ ...current, background: event.target.value }))} /></label>
          <label>Text colour<input type="color" value={text} disabled={!advancedCustomization} onChange={(event) => setAppearance((current) => ({ ...current, text: event.target.value }))} /></label>
        </div>
        {!advancedCustomization && <p className="theme-upgrade-note">Your primary brand colour and homepage headline are available on every plan. Business and Growth also unlock page background and text colour controls.</p>}
        <div className="theme-save-row"><span role="status">{message}</span><button className="button button-outline" type="button" onClick={rollbackDraft} disabled={saving || publishing}>{publishing ? "Working…" : "Discard draft / restore live design"}</button><button className="button button-outline" type="button" onClick={saveTheme} disabled={saving || publishing}>{saving ? "Saving…" : "Save draft"}</button><button className="button button-primary" type="button" onClick={publishDraft} disabled={saving || publishing}>{publishing ? "Publishing…" : "Publish design"}</button></div>
      </section>
      <aside className="theme-live-preview" style={{ background, color: text, borderColor: accent }}>
        <div className="theme-preview-toolbar"><div><div className="eyebrow">UNPUBLISHED DESIGN PREVIEW</div><p>See your draft in desktop and mobile layouts before publishing.</p></div><div role="group" aria-label="Preview device"><button type="button" aria-pressed={previewMode === "desktop"} className={previewMode === "desktop" ? "button button-primary" : "button button-outline"} onClick={() => setPreviewMode("desktop")}>Desktop</button><button type="button" aria-pressed={previewMode === "mobile"} className={previewMode === "mobile" ? "button button-primary" : "button button-outline"} onClick={() => setPreviewMode("mobile")}>Mobile</button></div></div>
        <div className={`theme-preview-canvas ${previewMode === "mobile" ? "theme-preview-canvas-mobile" : "theme-preview-canvas-desktop"}`} style={{ background, color: text, borderColor: accent }}>
          <header><strong>{selectedTheme.name.toUpperCase()}</strong><nav>SHOP　 COLLECTIONS　 CART</nav></header>
          <section style={{ background: selectedTheme.preview.hero }}><small>{(appearance.heroEyebrow?.trim() || selectedTheme.category).toUpperCase()}</small><h3>{appearance.headline?.trim() || selectedTheme.heroHeadline || selectedTheme.name + " for your brand"}</h3><p>{appearance.heroDescription?.trim() || selectedTheme.heroDescription || selectedTheme.description}</p><span style={{ background: accent, color: "#fff" }}>{appearance.heroCta?.trim() || selectedTheme.heroCta || "SHOP COLLECTION"}</span></section>
          {appearance.heroArt !== "hide" && <div className="theme-preview-canvas-products"><article/><article/><article/></div>}
        </div>
      </aside>
    </div>
  );
}
