"use client";

import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Platform = "not_connected" | "woocommerce" | "shopify" | "wordpress" | "custom" | "other";

export default function ElevateAccountForm({ initialName, initialUrl, initialPlatform }: {
  initialName: string; initialUrl: string; initialPlatform: Platform;
}) {
  const [businessName, setBusinessName] = useState(initialName);
  const [websiteUrl, setWebsiteUrl] = useState(initialUrl);
  const [platform, setPlatform] = useState<Platform>(initialPlatform);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const name = businessName.trim();
    const url = websiteUrl.trim();
    if (!name || name.length > 160) {
      setError("Enter your business name (up to 160 characters).");
      return;
    }
    if (url) {
      try {
        const parsed = new URL(url);
        if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("invalid");
      } catch {
        setError("Enter a valid website address starting with https:// or http://.");
        return;
      }
    }
    setSaving(true);
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Please sign in again to save your Elevate profile.");
      const db = supabase as any;
      const { error: saveError } = await db.from("elevate_accounts").upsert({
        user_id: user.id,
        business_name: name,
        website_url: url || null,
        website_platform: url ? platform : "not_connected",
        onboarding_status: url ? "connection_pending" : "ready",
      }, { onConflict: "user_id" });
      if (saveError) throw saveError;
      setMessage(url
        ? "Profile saved. Your website is recorded; data connection and sync still need to be configured and verified."
        : "Profile saved. You can use Elevate without connecting a website; add one whenever you're ready.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save your Elevate profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="auth-form elevate-profile-form">
      <label>Business name<input required maxLength={160} value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Your business name" /></label>
      <label>Website (optional)<input type="url" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} placeholder="https://yourbusiness.co.za" /></label>
      <label>Website platform
        <select value={platform} onChange={(e) => setPlatform(e.target.value as Platform)}>
          <option value="not_connected">No website yet / not connected</option>
          <option value="woocommerce">WooCommerce</option>
          <option value="shopify">Shopify</option>
          <option value="wordpress">WordPress</option>
          <option value="custom">Custom website</option>
          <option value="other">Other platform</option>
        </select>
      </label>
      {error && <div className="form-error" role="alert">{error}</div>}
      {message && <div className="success-panel" role="status"><strong>Saved</strong><p>{message}</p></div>}
      <button className="button button-primary auth-submit" disabled={saving}>{saving ? "Saving…" : "Save Elevate profile"} <span>→</span></button>
    </form>
  );
}
