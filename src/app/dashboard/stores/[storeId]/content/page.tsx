"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Content = {
  tagline: string; heroTitle: string; heroSubtitle: string; announcement: string;
  aboutTitle: string; aboutText: string; contactEmail: string; contactPhone: string;
};
const empty: Content = { tagline: "", heroTitle: "", heroSubtitle: "", announcement: "", aboutTitle: "", aboutText: "", contactEmail: "", contactPhone: "" };

export default function StorefrontContentEditor({ params }: { params: Promise<{ storeId: string }> }) {
  const [storeId, setStoreId] = useState("");
  const [content, setContent] = useState<Content>(empty);
  useEffect(() => { let cancelled = false; params.then(({ storeId: id }) => { if (!cancelled) setStoreId(id); }).catch(() => setNotice("Unable to load store details.")); return () => { cancelled = true; }; }, [params]);
  useEffect(() => { if (!storeId) return; let cancelled = false; fetch(`/api/stores/${storeId}/content`).then(async (response) => { const result = await response.json(); if (!response.ok) throw new Error(result.error ?? "Unable to load storefront content."); if (!cancelled) setContent({ ...empty, ...(result.content ?? {}) }); }).catch((error) => { if (!cancelled) setNotice(error instanceof Error ? error.message : "Unable to load storefront content."); }); return () => { cancelled = true; }; }, [storeId]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  async function save() {
    setSaving(true); setNotice("");
    try {
      const response = await fetch(`/api/stores/${storeId}/content`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to save content.");
      setNotice("Storefront content saved. It will appear on the public store once the storefront is wired to these settings.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to save content."); }
    finally { setSaving(false); }
  }
  const field = (key: keyof Content, label: string, maxLength: number, placeholder: string) => <label>{label}<input value={content[key]} maxLength={maxLength} placeholder={placeholder} onChange={(event) => setContent((old) => ({ ...old, [key]: event.target.value }))}/></label>;
  return <main className="dashboard-shell"><header className="dashboard-header"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> ecommerce</span></span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link></header><section className="dashboard-content theme-studio-page"><div className="eyebrow">STORE WORKSPACE / CONTENT</div><h1>Storefront content</h1><p className="dashboard-lead">Set your own brand message, homepage copy, announcement and public contact details. Leave a field blank to use the theme’s default or hide that content.</p><div className="theme-customizer"><div className="theme-customizer-grid">{field("tagline","Brand tagline",120,"The Scent of Origin")}{field("heroTitle","Homepage headline",120,"A headline for your store")}{field("heroSubtitle","Homepage supporting text",240,"A short introduction")}{field("announcement","Announcement strip",180,"Promotion or delivery message")}{field("aboutTitle","About section heading",120,"Our story")}<label>About your business<textarea value={content.aboutText} maxLength={1200} rows={6} placeholder="Tell customers about your business and products." onChange={(event) => setContent((old) => ({ ...old, aboutText: event.target.value }))}/></label>{field("contactEmail","Public contact email",180,"orders@example.co.za")}{field("contactPhone","Public contact phone",40,"+27 ...")}</div><div className="theme-save-row"><span role="status">{notice}</span><button className="button button-primary" type="button" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save storefront content"}</button></div></div></section></main>;
}