"use client";

import { useState } from "react";

type WebsiteContent = {
  headline: string;
  introduction: string;
  aboutTitle: string;
  aboutBody: string;
  services: string;
  callToAction: string;
};

export default function WebsiteEditor({ storeId, initial }: { storeId: string; initial: Partial<WebsiteContent> }) {
  const [content, setContent] = useState<WebsiteContent>({
    headline: initial.headline ?? "",
    introduction: initial.introduction ?? "",
    aboutTitle: initial.aboutTitle ?? "About our business",
    aboutBody: initial.aboutBody ?? "",
    services: initial.services ?? "",
    callToAction: initial.callToAction ?? "Get in touch",
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function update(key: keyof WebsiteContent, value: string) {
    setContent(current => ({ ...current, [key]: value }));
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/stores/${storeId}/website`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(content),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to save website.");
      setMessage("Website content saved. Preview your public page before publishing.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save website.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="website-editor" onSubmit={save}>
      <section className="product-form-section">
        <div className="eyebrow">HOMEPAGE</div>
        <h2>First impression</h2>
        <label>Headline<input required maxLength={100} value={content.headline} onChange={e => update("headline", e.target.value)} placeholder="Your business. Your next chapter." /></label>
        <label>Introduction<textarea required rows={3} maxLength={500} value={content.introduction} onChange={e => update("introduction", e.target.value)} placeholder="Explain what your business does and who you help." /></label>
      </section>
      <section className="product-form-section">
        <div className="eyebrow">ABOUT</div>
        <h2>Tell your story</h2>
        <label>Section heading<input maxLength={100} value={content.aboutTitle} onChange={e => update("aboutTitle", e.target.value)} /></label>
        <label>About your business<textarea rows={5} maxLength={2500} value={content.aboutBody} onChange={e => update("aboutBody", e.target.value)} placeholder="Share your experience, values and what makes your business different." /></label>
      </section>
      <section className="product-form-section">
        <div className="eyebrow">SERVICES</div>
        <h2>What you offer</h2>
        <label>Services or offerings<textarea required rows={5} maxLength={2500} value={content.services} onChange={e => update("services", e.target.value)} placeholder={"Driving lessons\nCode 8 lessons\nLearner test preparation"} /></label>
        <small className="field-hint">Add one service per line. No products, stock, delivery or checkout are required.</small>
      </section>
      <section className="product-form-section">
        <div className="eyebrow">CONTACT</div>
        <h2>Invite customers to contact you</h2>
        <label>Contact button wording<input maxLength={40} value={content.callToAction} onChange={e => update("callToAction", e.target.value)} /></label>
      </section>
      <div className="website-editor-actions">
        <button className="button button-primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Save website content"}</button>
        {message ? <span role="status">{message}</span> : null}
      </div>
    </form>
  );
}
