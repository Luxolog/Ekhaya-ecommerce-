"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Domain = { id: string; domain: string; verification_token: string; verification_status: string; ssl_status?: string; is_primary: boolean };

export default function DomainSettings({ storeId, initialDomains, canUseCustomDomain }: { storeId: string; initialDomains: Domain[]; canUseCustomDomain: boolean }) {
  const [domains, setDomains] = useState(initialDomains);
  const [domain, setDomain] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function addDomain(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const normalized = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
    if (!/^(?=.{4,253}$)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(normalized)) { setMessage("Enter a valid domain name without https:// or a path."); setBusy(false); return; }
    const supabase = createClient();
    const { data, error } = await supabase.from("store_domains").insert({ store_id: storeId, domain: normalized }).select("id,domain,verification_token,verification_status,ssl_status,is_primary").single();
    if (error) setMessage(error.code === "23505" ? "This domain is already connected to a store." : error.message);
    else { setDomains([data as Domain, ...domains]); setDomain(""); setMessage("Domain added. Publish the DNS TXT record below to prove ownership."); }
    setBusy(false);
  }
  async function verify(id: string) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/stores/" + storeId + "/domains/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domainId: id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "DNS verification could not be completed.");
      setDomains(domains.map(d => d.id === id ? { ...d, verification_status: "verified" } : d));
      setMessage("Domain ownership verified. Platform routing and SSL activation still need to be completed before the domain can serve your live store.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Verification failed."); }
    setBusy(false);
  }
  return <div className="domain-settings">
    {canUseCustomDomain ? <form className="store-form" onSubmit={addDomain}>
      <label>Your domain<input value={domain} onChange={e => setDomain(e.target.value)} placeholder="yourbusiness.co.za" required /></label>
      <button className="button button-primary" disabled={busy}>{busy ? "Please wait…" : "Add domain →"}</button>
    </form> : <div className="empty-state"><h3>Custom domains are locked on this plan.</h3><p>Your store remains available on its Ekhaya Hub subdomain. Upgrade to Business or Scale to connect your own domain.</p></div>}
    {message && <p className="field-hint" role="status">{message}</p>}
    {domains.length > 0 && <div className="store-list">{domains.map(d => <article className="store-row" key={d.id}><div style={{ minWidth: 0, flex: 1 }}><strong>{d.domain}</strong><small>Ownership: {d.verification_status} · SSL: {d.ssl_status || "pending"}</small><div className="domain-dns"><small>DNS TXT record</small><code>Host: _ekhaya-hub.{d.domain}</code><code>Value: {d.verification_token}</code></div></div>{canUseCustomDomain && <button className="button button-outline" type="button" disabled={busy || d.verification_status === "verified" || d.verification_status === "active"} onClick={() => verify(d.id)}>Verify DNS</button>}</article>)}</div>}
    {canUseCustomDomain && <><div className="checkout-payment-note"><strong>Important: verification is not activation.</strong><p>After ownership is verified, Ekhaya Hub still needs to attach the domain to the Vercel project, route it to your storefront and provision HTTPS. Do not change your nameservers or email (MX) records to complete this ownership check.</p></div><div className="checkout-payment-note"><strong>Next: attach the domain to the Hub project.</strong><p>Open Vercel Project Settings → Domains, add this exact domain and copy the DNS targets Vercel displays for it. Use those exact A or CNAME values; do not rely on generic DNS examples. HTTPS is provisioned after Vercel confirms the domain configuration.</p><p><a href="https://vercel.com/luxolog/ekhaya-hub/settings/domains" target="_blank" rel="noreferrer">Open Ekhaya Hub domain settings in Vercel →</a></p><p>Automatic attachment from the merchant dashboard is not enabled yet. Ekhaya must attach the domain. If your root domain already hosts a website, use a subdomain such as shop.yourbusiness.co.za instead.</p></div></>}
  </div>;
}
