"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type DnsRecord = { type: string; name: string; value: string; ttl?: number };
type Domain = { id: string; domain: string; verification_token: string; verification_status: string; routing_status?: string; ssl_status?: string; is_primary: boolean };

function statusText(domain: Domain) {
  if (domain.routing_status === "active" && domain.ssl_status === "active") return "Website live";
  if (domain.routing_status === "dns_configured" || domain.routing_status === "dns_pending") return "DNS instructions ready";
  if (domain.routing_status === "hosting_conflict") return "Ekhaya Digital is resolving a hosting setup issue";
  if (domain.verification_status === "verified") return "Domain ownership confirmed";
  return "Waiting for domain ownership confirmation";
}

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
    if (!validDomain) { setMessage("Enter your domain name only, for example inganathi.co.za."); setBusy(false); return; }
    const supabase = createClient();
    const { data, error } = await supabase.from("store_domains").insert({ store_id: storeId, domain: normalized }).select("id,domain,verification_token,verification_status,ssl_status,is_primary").single();
    if (error) setMessage(error.code === "23505" ? "This domain is already connected to a store. Contact Ekhaya Digital support if it belongs to your business." : "We could not add this domain. Please try again or contact support.");
    else { setDomains([data as Domain, ...domains]); setDomain(""); setMessage("Step 1 complete. Follow the instructions in your new domain card below."); }
    setBusy(false);
  }

  async function verifyOrFetchDns(id: string) {
    setBusyId(id); setMessage("");
    try {
      const response = await fetch("/api/stores/" + storeId + "/domains/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domainId: id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "We could not check the domain yet. Please review the DNS record and try again.");
      if (Array.isArray(result.dns_records)) setDnsByDomain(prev => ({ ...prev, [id]: result.dns_records }));
      setDomains(prev => prev.map(d => d.id === id ? { ...d, verification_status: result.verification_status || d.verification_status, routing_status: result.routing_status, ssl_status: result.ssl_status || d.ssl_status } : d));
      setMessage(result.message || "Domain check complete. Follow the next step shown below.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Domain check failed. Please try again."); }
    setBusyId(null);
  }

  return <div className="domain-settings">
    <section className="checkout-payment-note">
      <strong>Connect your website domain — Ekhaya Digital will guide you</strong>
      <p>You keep your domain at your current registrar (for example Domains.co.za, Afrihost or xneelo). Ekhaya Digital manages website hosting and connection for you. You do not need a Vercel account.</p>
      <p><strong>Important:</strong> We will only ask you to add specific DNS records. Do not change nameservers or email/MX records. Your email service should stay as it is.</p>
    </section>
    <form className="store-form" onSubmit={addDomain}>
      <label>Step 1 — Enter the domain you own<input value={domain} onChange={e => setDomain(e.target.value)} placeholder="inganathi.co.za" required /></label>
      <button className="button button-primary" disabled={busy}>{busy ? "Adding domain…" : "Connect my domain →"}</button>
      <small className="field-hint">Enter the domain only, without www, https:// or a page address.</small>
    </form>
    {message && <p className="field-hint" role="status">{message}</p>}
    {domains.length === 0 ? <div className="empty-state"><h3>No domain connected yet</h3><p>Add your business domain above to get your exact DNS instructions.</p></div> :
      <div className="store-list">{domains.map(d => <article className="store-row" key={d.id}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <strong>{d.domain}</strong>
          <p><strong>Current status:</strong> {statusText(d)}</p>
          <div className="domain-dns">
            <h3>Step 2 — Confirm you own this domain</h3>
            <p>Sign in to the company where you bought or manage your domain. Open its <strong>DNS Management</strong> or <strong>DNS Records</strong> page and add the record below. Look for “Add Record”.</p>
            <div><strong>Record to add</strong><code>Type: TXT</code><code>Host / Name: _ekhaya-digital.{d.domain}</code><code>Value / Content: {d.verification_token}</code><code>TTL: Default (or 3600, if required)</code></div>
            <button className="button button-outline" type="button" onClick={() => navigator.clipboard.writeText(`TXT\nHost / Name: _ekhaya-digital.${d.domain}\nValue / Content: ${d.verification_token}\nTTL: Default or 3600`)}>Copy ownership record</button>
            <p><strong>After saving the TXT record:</strong> wait a little for your registrar to publish it, then return here and click the button below. If you cannot find DNS settings, contact your domain registrar and ask them to add this TXT record for you.</p>
            <h3>Step 3 — Click to check your domain</h3>
            <button className="button button-primary" type="button" disabled={busyId === d.id} onClick={() => verifyOrFetchDns(d.id)}>{busyId === d.id ? "Checking your domain…" : "I added the TXT record — Check domain"}</button>
            {dnsByDomain[d.id]?.length ? <div className="domain-dns">
              <h3>Step 4 — Connect your website to Ekhaya Digital</h3>
              <p>Ownership is confirmed. Ekhaya Digital has now fetched the hosting provider’s exact website DNS records for your domain. Go back to your registrar’s DNS page and add or update only the records listed here.</p>
              {dnsByDomain[d.id].map((r, i) => <div key={i} className="checkout-payment-note"><strong>Website record {i + 1}</strong><code>Type: {r.type}</code><code>Host / Name: {r.name}</code><code>Value / Target: {r.value}</code><code>TTL: {r.ttl || "Registrar default"}</code><button className="button button-outline" type="button" onClick={() => navigator.clipboard.writeText(`${r.type}\nHost / Name: ${r.name}\nValue / Target: ${r.value}\nTTL: ${r.ttl || "Default"}`)}>Copy this record</button></div>)}
              <p><strong>Do not delete or edit MX, mail, or unrelated records.</strong> If a website record already exists for the same host, update that record to the value shown above rather than creating a duplicate.</p>
              <h3>Step 5 — We finish the connection</h3>
              <p>Once the website records are saved, click “Check domain” again. Ekhaya Digital will check the DNS connection and hosting status. We will show “Website live” only after routing and HTTPS are confirmed. DNS changes can take time to spread across the internet.</p>
              <button className="button button-outline" type="button" disabled={busyId === d.id} onClick={() => verifyOrFetchDns(d.id)}>{busyId === d.id ? "Checking…" : "Check domain connection"}</button>
            </div> : null}
          </div>
        </div>
      </article>)}</div>}
    <div className="checkout-payment-note"><strong>Need help?</strong><p>Send Ekhaya Digital support a screenshot of your registrar’s DNS page. Never share your registrar password. Merchants do not need Vercel access—Ekhaya Digital manages the hosting setup.</p></div>
  </div>;
}
