"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Domain = { id: string; domain: string; verification_token: string; verification_status: string; ssl_status?: string; is_primary: boolean };

export default function DomainSettings({ storeId, initialDomains }: { storeId: string; initialDomains: Domain[] }) {
  const [domains, setDomains] = useState(initialDomains);
  const [domain, setDomain] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "info">("info");

  async function addDomain(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setMessage(""); setMessageType("info");
    const normalized = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
    if (!/^(?=.{4,253}$)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(normalized)) {
      setMessage("Enter a valid domain name without https:// or a path."); setMessageType("error"); setBusy(false); return;
    }
    const supabase = createClient();
    const { data, error } = await supabase.from("store_domains")
      .insert({ store_id: storeId, domain: normalized })
      .select("id,domain,verification_token,verification_status,ssl_status,is_primary").single();
    if (error) {
      setMessage(error.code === "23505" ? "This domain is already connected to a store." : error.message);
      setMessageType("error");
    } else {
      setDomains([data as Domain, ...domains]); setDomain("");
      setMessage("Domain added. Publish the DNS TXT record below to prove ownership."); setMessageType("success");
    }
    setBusy(false);
  }

  async function verify(id: string) {
    setBusy(true); setMessage("Checking the public DNS record…"); setMessageType("info");
    try {
      const response = await fetch("/api/stores/" + storeId + "/domains/verify", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domainId: id }), cache: "no-store",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "DNS verification failed (HTTP " + response.status + ").");
      setDomains((current) => current.map((item) => item.id === id
        ? { ...item, verification_status: result.verification_status || "verified" } : item));
      setMessage(result.note || "Domain ownership verified. DNS routing and HTTPS activation are separate steps.");
      setMessageType("success");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Verification failed. Please retry.");
      setMessageType("error");
    } finally {
      setBusy(false);
    }
  }

  return <div className="domain-settings">
    <form className="store-form" onSubmit={addDomain}>
      <label>Your domain<input value={domain} onChange={e => setDomain(e.target.value)} placeholder="yourbusiness.co.za" required /></label>
      <button className="button button-primary" disabled={busy}>{busy ? "Please wait…" : "Add domain →"}</button>
    </form>
    {message && <p className={messageType === "error" ? "domain-message domain-message-error" : "domain-message"} role={messageType === "error" ? "alert" : "status"} aria-live="polite">{message}</p>}
    {domains.length === 0 ? <div className="empty-state"><h3>No custom domain added yet.</h3><p>Add the domain you own to begin verification.</p></div> : <div className="store-list">{domains.map(d => <article className="store-row" key={d.id}>
      <div style={{ minWidth: 0, flex: 1 }}>
        <strong>{d.domain}</strong>
        <small>Ownership: {d.verification_status} · SSL: {d.ssl_status || "pending"}</small>
        <div className="domain-dns"><small>DNS TXT record</small><code>Host: _ekhaya-hub.{d.domain}</code><code>Value: {d.verification_token}</code></div>
      </div>
      <button className="button button-outline" type="button" disabled={busy || d.verification_status === "verified" || d.verification_status === "active"} onClick={() => verify(d.id)}>
        {busy ? "Checking DNS…" : d.verification_status === "verified" || d.verification_status === "active" ? "Ownership verified" : "Verify DNS"}
      </button>
    </article>)}</div>}
    <div className="checkout-payment-note">
        <strong>Next: attach the domain to Vercel and configure DNS.</strong>
        <p>Ownership verification confirms that you control the domain. The domain must also be added to the Ekhaya Hub Vercel project before it can route to your store. Open Vercel Project Settings → Domains, add this exact domain, then copy the A or CNAME record values Vercel recommends for it. Use those exact values rather than a generic target.</p>
        <p><a href="https://vercel.com/luxolog/ekhaya-hub/settings/domains" target="_blank" rel="noreferrer">Open Ekhaya Hub domain settings in Vercel ↗</a></p>
        <p>Automatic domain attachment from the merchant dashboard is not enabled yet. For now, Ekhaya must attach the domain to the project. Do not change nameservers or delete existing MX/email records. If the root domain already hosts a website, connect a subdomain such as shop.yourdomain.co.za instead.</p>
        <p>Vercel provisions HTTPS after the domain is attached and its DNS configuration is verified.</p>
      </div>
  </div>;
}
