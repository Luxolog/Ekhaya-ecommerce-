"use client";

import { useState } from "react";

type Blueprint = {
  businessName: string;
  businessDescription: string;
  homepageHeadline: string;
  homepageIntro: string;
  themeRecommendation: string;
  primaryColor: string;
  categories: string[];
  pages: { title: string; purpose: string; draftCopy: string }[];
  productDrafts: { name: string; description: string; category: string; price: null }[];
  merchantQuestions: string[];
};

export default function LuxoloBuilderClient() {
  const [businessBrief, setBusinessBrief] = useState("");
  const [blueprint, setBlueprint] = useState<Blueprint | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function prepareDraft(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBlueprint(null);
    setLoading(true);
    try {
      const response = await fetch("/api/luxolo/store-blueprint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessBrief }),
      });
      const result = await response.json() as { blueprint?: Blueprint; error?: string };
      if (!response.ok || !result.blueprint) throw new Error(result.error || "Luxolo couldn't prepare your draft.");
      setBlueprint(result.blueprint);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function update<K extends keyof Blueprint>(key: K, value: Blueprint[K]) {
    setBlueprint((current) => current ? { ...current, [key]: value } : current);
  }

  return (
    <div className="luxolo-builder">
      <section className="store-settings-grid">
        <article>
          <div className="eyebrow">YOUR BUSINESS, YOUR STORE</div>
          <h2>Tell Luxolo what you do.</h2>
          <p>Describe your business, what you sell or offer, who your customers are, and the style you like. Luxolo will prepare a store blueprint for you to review.</p>
          <form className="store-form" onSubmit={prepareDraft}>
            <label>Business description
              <textarea rows={7} required minLength={30} maxLength={2_000} value={businessBrief} onChange={(event) => setBusinessBrief(event.target.value)} placeholder="I run a Pretoria-based clothing business selling casual wear, sneakers and accessories. My customers are young adults. I want a modern, bold storefront with easy product browsing." />
            </label>
            <small className="field-hint">Include only information you want to use in your store draft. Don't enter passwords, payment credentials or private customer information.</small>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button-primary auth-submit" type="submit" disabled={loading || businessBrief.trim().length < 30}>{loading ? "Luxolo is preparing your draft…" : "Build my store draft →"}</button>
          </form>
        </article>
        <article>
          <div className="eyebrow">WHAT LUXOLO PREPARES</div>
          <h2>A starting point, not a finished store.</h2>
          <ul>
            <li>Business name and short description</li>
            <li>Homepage headline and introduction</li>
            <li>Suggested theme and brand accent</li>
            <li>Product categories and page drafts</li>
            <li>Up to five sample product descriptions</li>
            <li>Questions for details you need to confirm</li>
          </ul>
          <p className="field-hint">Luxolo won't invent your final prices, stock, payment details, delivery charges, passwords or legal policies. You review and confirm every detail before publishing.</p>
        </article>
      </section>

      {blueprint && <section className="store-settings-grid luxolo-blueprint-review" aria-live="polite">
        <article>
          <div className="eyebrow">DRAFT BLUEPRINT / REVIEW</div>
          <h2>Make it yours before using it.</h2>
          <label>Business name<input maxLength={80} value={blueprint.businessName} onChange={(event) => update("businessName", event.target.value)} /></label>
          <label>Business description<textarea rows={3} maxLength={300} value={blueprint.businessDescription} onChange={(event) => update("businessDescription", event.target.value)} /></label>
          <label>Homepage headline<input maxLength={100} value={blueprint.homepageHeadline} onChange={(event) => update("homepageHeadline", event.target.value)} /></label>
          <label>Homepage introduction<textarea rows={4} maxLength={500} value={blueprint.homepageIntro} onChange={(event) => update("homepageIntro", event.target.value)} /></label>
          <label>Suggested theme<select value={blueprint.themeRecommendation} onChange={(event) => update("themeRecommendation", event.target.value)}>{["minimal", "retail", "luxury", "boutique", "beauty", "driving", "insurance", "household"].map((theme) => <option key={theme} value={theme}>{theme}</option>)}</select></label>
          <label>Brand accent color<input type="color" value={blueprint.primaryColor} onChange={(event) => update("primaryColor", event.target.value)} /></label>
          <label>Categories<textarea rows={3} value={blueprint.categories.join("\n")} onChange={(event) => update("categories", event.target.value.split("\n").map((value) => value.trim()).filter(Boolean).slice(0, 8))} /></label>
          <p className="field-hint">This blueprint is currently a reviewable draft. It has not created a store, saved changes to your account, or published anything.</p>
        </article>
        <article>
          <div className="eyebrow">PAGE & PRODUCT IDEAS</div>
          <h2>Draft content</h2>
          {blueprint.pages.map((page, index) => <div key={index}><strong>{page.title}</strong><p>{page.purpose}</p><p>{page.draftCopy}</p></div>)}
          {blueprint.productDrafts.map((product, index) => <div key={index}><strong>{product.name}</strong><p>{product.category}</p><p>{product.description}</p><small className="field-hint">Price: merchant to confirm</small></div>)}
          <div className="eyebrow">DETAILS TO CONFIRM</div>
          <ul>{blueprint.merchantQuestions.map((question, index) => <li key={index}>{question}</li>)}</ul>
        </article>
      </section>}
    </div>
  );
}
