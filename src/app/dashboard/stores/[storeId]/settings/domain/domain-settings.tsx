"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type DnsRecord = { type: string; name: string; value: string; ttl?: number };
type Domain = { id: string; domain: string; verification_token: string; verification_status: string; routing_status?: string; ssl_status?: string; is_primary: boolean };

export default function DomainSettings({ storeId, initialDomains }: { storeId: string; initialDomains: Domain[] }) {
  const [domains, setDomains] = useState(initialDomains);
  const [domain, setDomain] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [dnsByDomain, setDnsByDomain] = useState<Record<string, DnsRecord[]>>({});

  async function addDomain(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    let normalized = domain.trim().toLowerCase();
    if (normalized.startsWith("https://")) normalized = normalized.slice(8);
    if (normalized.startsWith("http://")) normalized = normalized.slice(7);
    if (normalized.endsWith("/")) normalized = normalized.slice(0, -1);
    const labels = normalized.split(".");
    const validDomain = normalized.length >= 4 && normalized.length <= 253 && labels.length >= 2 && labels.every(label => label.length >= 1 && label.length <= 63 && /^[a-z0-9-]+$/.test(label) && !label.startsWith("-") && !label.endsWith("-"));
    if (!validDomain) {
      setMessage("Enter a valid domain name without https:// or a path."); setBusy(false); return;
    }
    const supabase = createClient();
    const { data, error } = await supabase.from("store_domains").insert({ store_id: storeId, domain: normalized }).select("id,domain,verification_token,verification_status,ssl_status,is_primary").single();
    if (error) setMessage(error.code === "23505" ? "This domain is already connected to a store." : error.message);
    else {
      setDomains([data as Domain, ...domains]); setDomain("");
      setMessage("Domain added. Add the TXT ownership record shown below at your domain DNS provider. Keep existing website routing and MX/email records unchanged.");
    }
    setBusy(false);
  }

  async function verifyOrFetchDns(id: string) {
    setBusyId(id); setMessage("");
    try {
      const response = await fetch("/api/stores/" + storeId + "/domains/verify", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domainId: id })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "DNS verification could not be completed.");
      if (Array.isArray(result.dns_records)) setDnsByDomain(prev => ({ ...prev, [id]: result.dns_records }));
      setDomains(prev => prev.map(d => d.id === id ? { ...d, verification_status: result.verification_status || d.verification_status, routing_status: result.routing_status, ssl_status: result.ssl_status || d.ssl_status } : d));
      setMessage(result.message || "Domain status checked.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Verification failed."); }
    setBusyId(null);
  }

  return <div className="domain-settings">
    <form className="store-form" onSubmit={addDomain}>
      <label>Your domain<input value={domain} onChange={e => setDomain(e.target.value)} placeholder="yourbusiness.co.za" required /></label>
      <button className="button button-primary" disabled={busy}>{busy ? "Please wait…" : "Add domain →"}</button>
    </form>
    {message && <p className="field-hint" role="status">{message}</p>}
    {domains.length === 0 ? <div className="empty-state"><h3>No custom domain added yet.</h3><p>Add the domain you own to begin verification.</p></div> :
      <div className="store-list">{domains.map(d => <article className="store-row" key={d.id}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <strong>{d.domain}</strong>
          <small>Ownership: {d.verification_status} · Routing: {d.routing_status || "not checked"} · SSL: {d.ssl_status || "pending"}</small>
          <div className="domain-dns">
            <small>DNS TXT ownership record</small>
            <code>Host: _ekhaya-digital.{d.domain}</code>
            <code>Value: {d.verification_token}</code>
            <p><strong>Merchant action:</strong> Add this TXT record in your domain host’s DNS panel. Ekhaya Digital handles hosting connection and Vercel configuration. Do not change website or MX/email records until the platform supplies verified routing records.</p>
            <button className="button button-outline" type="button" onClick={() => navigator.clipboard.writeText(`TXT\\nHost: _ekhaya-digital.${d.domain}\\nValue: ${d.verification_token}`)}>Copy TXT record</button>
            {dnsByDomain[d.id]?.length ? <div className="domain-dns"><strong>Hosting DNS records supplied by Ekhaya Digital (from Vercel)</strong>{dnsByDomain[d.id].map((r, i) => <div key={i}><code>Type: {r.type} · Host: {r.name} · Value: {r.value}{r.ttl ? ` · TTL: ${r.ttl}` : ""}</code></div>)}<p>These are provider-returned records, not guessed targets. Add them at your registrar only after checking they won’t disrupt existing services. MX/email records are not included or changed.</p></div> : null}
          </div>
        </div>
        <button className="button button-outline" type="button" disabled={busyId === d.id} onClick={() => verifyOrFetchDns(d.id)}>{busyId === d.id ? "Checking…" : d.verification_status === "verified" || d.verification_status === "active" ? "Check hosting & DNS" : "Verify DNS & get routing records"}</button>
      </article>)}</div>}
    <div className="checkout-payment-note"><strong>Important: ownership verification is not activation.</strong><p>Only Ekhaya Digital manages the shared hosting project. Domain DNS instructions are fetched from the hosting provider. The storefront is not marked live until routing and HTTPS are confirmed. Never change nameservers or MX/email records just to verify ownership.</p></div>
  </div>;
}
