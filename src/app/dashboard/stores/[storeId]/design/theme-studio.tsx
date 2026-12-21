"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { STORE_THEMES, type ThemeId } from "@/lib/store-themes";

type Section = { id: "hero" | "collections" | "products"; visible: boolean; title: string };
type Appearance = { accent?: string; background?: string; text?: string; headline?: string; heroDescription?: string; heroCta?: string; heroEyebrow?: string; heroArt?: "show" | "hide"; sections?: Section[] };
type Props = { storeId: string; initialTheme: ThemeId; initialAppearance: Appearance; allowedThemes: ThemeId[]; advancedCustomization: boolean };
const DEFAULT_SECTIONS: Section[] = [{ id: "hero", visible: true, title: "Welcome" }, { id: "collections", visible: true, title: "Explore collections" }, { id: "products", visible: true, title: "Featured products" }];
const validHex = (value: string) => /^#[0-9a-fA-F]{6}$/.test(value);

export default function ThemeStudio({ storeId, initialTheme, initialAppearance, allowedThemes, advancedCustomization }: Props) {
  const [selected, setSelected] = useState<ThemeId>(initialTheme);
  const [appearance, setAppearance] = useState<Appearance>(initialAppearance);
  const [sections, setSections] = useState<Section[]>(initialAppearance.sections?.length ? initialAppearance.sections : DEFAULT_SECTIONS);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [message, setMessage] = useState("");
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop");
  const selectedTheme = useMemo(() => STORE_THEMES.find((theme) => theme.id === selected) ?? STORE_THEMES[0], [selected]);
  const accent = appearance.accent && validHex(appearance.accent) ? appearance.accent : selectedTheme.preview.accent;
  const background = appearance.background && validHex(appearance.background) ? appearance.background : selectedTheme.preview.background;
  const text = appearance.text && validHex(appearance.text) ? appearance.text : selectedTheme.preview.ink;

  async function saveTheme() {
    setSaving(true); setMessage("");
    try {
      const response = await fetch(`/api/stores/${storeId}/theme`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ themeId: selected, appearance: { ...appearance, sections } }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not save your theme.");
      setMessage("Draft saved with your page sections. It is not live until you publish it.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save your theme."); }
    finally { setSaving(false); }
  }
  async function publishDraft() {
    setPublishing(true); setMessage("");
    try {
      const response = await fetch(`/api/stores/${storeId}/design/publish`, { method: "POST" }); const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not publish the design.");
      setMessage("Design published to your live storefront.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not publish the design."); }
    finally { setPublishing(false); }
  }
  async function rollbackDraft() {
    setPublishing(true); setMessage("");
    try {
      const response = await fetch(`/api/stores/${storeId}/design/rollback`, { method: "POST" }); const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not restore the live design.");
      setSelected(result.draft.themeId); setAppearance(result.draft.appearance ?? {}); setSections(result.draft.appearance?.sections?.length ? result.draft.appearance.sections : DEFAULT_SECTIONS);
      setMessage("Draft restored from the current live storefront design.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not restore the live design."); }
    finally { setPublishing(false); }
  }
  function moveSection(index: number, direction: -1 | 1) {
    setSections((current) => { const next = [...current]; const target = index + direction; if (target < 0 || target >= next.length) return current; [next[index], next[target]] = [next[target], next[index]]; return next; });
  }

  return (
    <div className="theme-studio">
      <div className="theme-studio-heading"><div><div className="eyebrow">THEME LIBRARY</div><h2>Choose your storefront look</h2><p>Switch designs whenever you like. Your products, orders and store details stay unchanged.</p></div><Link className="button button-outline" href={`/dashboard/stores/${storeId}`}>Back to store</Link></div>
      <div className="theme-grid">{STORE_THEMES.map((theme) => { const unlocked = allowedThemes.includes(theme.id); const active = selected === theme.id; return (
        <button type="button" key={theme.id} className={`theme-choice ${active ? "theme-choice-active" : ""} ${!unlocked ? "theme-choice-locked" : ""}`} onClick={() => { if (unlocked) { setSelected(theme.id); setMessage(""); } }} aria-pressed={active} disabled={!unlocked}>
          <div className="theme-preview" data-theme={theme.id} style={{ background: theme.preview.background, color: theme.preview.ink }}><div className="theme-preview-nav"><span>YOUR BRAND</span><span>SHOP　 ABOUT　 BAG</span></div><div className="theme-preview-hero" style={{ background: theme.preview.hero }}><small>{theme.category.toUpperCase()}</small><strong>{theme.heroHeadline || theme.name}</strong><i style={{ background: theme.preview.accent }}>EXPLORE</i></div><div className="theme-preview-products"><span/><span/><span/></div></div>
          <div className="theme-choice-info"><div><strong>{theme.name}</strong><small>{theme.description}</small></div><span className={active ? "theme-selected-mark" : "theme-radio"}>{active ? "✓" : ""}</span></div>{!unlocked && <span className="theme-lock-label">Available on Business and Growth</span>}{active && <span className="theme-active-label">SELECTED</span>}
        </button>); })}
      </div>
      <section className="theme-customizer"><div className="eyebrow">BRAND CUSTOMISATION</div><h2>Make it yours</h2><p>Match your storefront to your existing brand identity. Your selected industry layout and store functionality will remain unchanged.</p>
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
      </section>
      <section className="theme-customizer"><div className="eyebrow">PAGE BUILDER</div><h2>Arrange your storefront sections</h2><p>Show or hide the hero, collections and product areas, rename headings and move sections up or down. Changes are saved as a draft and only go live when published.</p>
        <div className="theme-customizer-grid">{sections.map((section, index) => <div className="section-editor-row" key={section.id}>
          <label>{section.id === "hero" ? "Hero section title" : section.id === "collections" ? "Collections heading" : "Products heading"}<input value={section.title} maxLength={70} onChange={(event) => setSections((current) => current.map((item) => item.id === section.id ? { ...item, title: event.target.value } : item))} /></label>
          <label className="section-visibility"><input type="checkbox" checked={section.visible} onChange={(event) => setSections((current) => current.map((item) => item.id === section.id ? { ...item, visible: event.target.checked } : item))} /> Visible</label>
          <div><button type="button" className="button button-outline" onClick={() => moveSection(index, -1)} disabled={index === 0}>Move up</button> <button type="button" className="button button-outline" onClick={() => moveSection(index, 1)} disabled={index === sections.length - 1}>Move down</button></div>
        </div>)}</div>
      </section>
      <div className="theme-save-row"><span role="status">{message}</span><button className="button button-outline" type="button" onClick={rollbackDraft} disabled={saving || publishing}>{publishing ? "Working…" : "Discard draft / restore live design"}</button><button className="button button-outline" type="button" onClick={saveTheme} disabled={saving || publishing}>{saving ? "Saving…" : "Save draft"}</button><button className="button button-primary" type="button" onClick={publishDraft} disabled={saving || publishing}>{publishing ? "Publishing…" : "Publish design"}</button></div>
      <aside className="theme-live-preview" style={{ background, color: text, borderColor: accent }}><div className="theme-preview-toolbar"><div><div className="eyebrow">UNPUBLISHED DESIGN PREVIEW</div><p>See your draft in desktop and mobile layouts before publishing.</p></div><div role="group" aria-label="Preview device"><button type="button" aria-pressed={previewMode === "desktop"} className={previewMode === "desktop" ? "button button-primary" : "button button-outline"} onClick={() => setPreviewMode("desktop")}>Desktop</button><button type="button" aria-pressed={previewMode === "mobile"} className={previewMode === "mobile" ? "button button-primary" : "button button-outline"} onClick={() => setPreviewMode("mobile")}>Mobile</button></div></div>
        <div className={`theme-preview-canvas ${previewMode === "mobile" ? "theme-preview-canvas-mobile" : "theme-preview-canvas-desktop"}`} style={{ background, color: text, borderColor: accent }}><header><strong>{selectedTheme.name.toUpperCase()}</strong><nav>SHOP　 COLLECTIONS　 CART</nav></header>
          {sections.filter((section) => section.visible).map((section) => section.id === "hero" ? <section key={section.id} style={{ background: selectedTheme.preview.hero }}><small>{(appearance.heroEyebrow?.trim() || selectedTheme.category).toUpperCase()}</small><h3>{appearance.headline?.trim() || selectedTheme.heroHeadline || selectedTheme.name + " for your brand"}</h3><p>{appearance.heroDescription?.trim() || selectedTheme.heroDescription || selectedTheme.description}</p><span style={{ background: accent, color: "#fff" }}>{appearance.heroCta?.trim() || selectedTheme.heroCta || "SHOP COLLECTION"}</span></section> : <section key={section.id}><h3>{section.title || (section.id === "collections" ? "Explore collections" : "Featured products")}</h3><div className="theme-preview-canvas-products"><article/><article/><article/></div></section>)}
        </div>
      </aside>
    </div>
  );
}
