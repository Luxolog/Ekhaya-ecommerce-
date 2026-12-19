"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Domain = { id: string; domain: string; verification_token: string; verification_status: string; ssl_status?: string; is_primary: boolean };

export default function DomainSettings({ storeId, initialDomains }: { storeId: string; initialDomains: Domain[] }) {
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
    else { setDomains([data as Domain, ...domains]); setDomain(""); setMessage("Domain added. Publish the DNS ownership TXT record below to prove ownership."); }
    setBusy(false);
  }
  async function provision(id: string) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/stores/" + storeId + "/domains/provision", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domainId: id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Hosting setup could not be completed.");
      setMessage(result.message + " DNS record: " + result.dns.type + " | Host: " + result.dns.host + " | Value: " + result.dns.value);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Domain provisioning failed."); }
    setBusy(false);
  }
  async function verify(id: string) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/stores/" + storeId + "/domains/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domainId: id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "DNS verification could not be completed.");
      setDomains(domains.map(d => d.id === id ? { ...d, verification_status: "verified" } : d));
      setMessage("Domain ownership verified. Connect to hosting to register the domain with Render, then add the A, CNAME and TXT records shown below at your DNS registrar.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Verification failed."); }
    setBusy(false);
  }
  return <div className="domain-settings">
    <form className="store-form" onSubmit={addDomain}>
      <label>Your domain<input value={domain} onChange={e => setDomain(e.target.value)} placeholder="yourbusiness.co.za" required /></label>
      <button className="button button-primary" disabled={busy}>{busy ? "Please wait…" : "Add domain →"}</button>
    </form>
    {message && <p className="field-hint" role="status">{message}</p>}
    {domains.length === 0 ? <div className="empty-state"><h3>No custom domain added yet.</h3><p>Add the domain you own to begin verification.</p></div> : <div className="store-list">{domains.map(d => <article className="store-row" key={d.id}><div style={{ minWidth: 0, flex: 1 }}><strong>{d.domain}</strong><small>Ownership: {d.verification_status} · SSL: {d.ssl_status || "pending"}</small><div className="domain-dns"><small>DNS records — add these at your registrar in this order</small><code>1. A | Host: @ | Value: 216.24.57.1</code><code>2. CNAME | Host: www | Value: ekhaya-digital-preview.onrender.com</code><code>3. TXT | Host: _ekhaya-digital.{d.domain} | Value: {d.verification_token}</code></div></div><button className="button button-outline" type="button" disabled={busy || d.verification_status === "verified" || d.verification_status === "active"} onClick={() => verify(d.id)}>Verify DNS</button>{d.verification_status === "verified" && <button className="button button-primary" type="button" disabled={busy} onClick={() => provision(d.id)}>Connect to hosting →</button>}</article>)}</div>}
    <div className="checkout-payment-note"><strong>Important: verification is not activation.</strong><p>After ownership is verified, Ekhaya Digital must connect this domain to your storefront and provision HTTPS. Do not change your nameservers or email (MX) records to complete this ownership check.</p></div>
  </div>;
}
