"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type DnsRecord = { type: string; name: string; value: string; ttl?: number };
type Domain = { id: string; domain: string; verification_token: string; verification_status: string; routing_status?: string; ssl_status?: string; is_primary: boolean };

function statusText(d: Domain) {
  if (d.routing_status === "active" && d.ssl_status === "active") return "Live";
  if (d.routing_status === "dns_configured") return "DNS connected — SSL / live check pending";
  if (d.routing_status === "dns_pending" || d.routing_status === "www_hosting_pending") return "DNS records ready — action needed";
  if (d.routing_status === "hosting_conflict") return "Ekhaya Digital is resolving a hosting issue";
  if (d.verification_status === "verified") return "Ownership confirmed — website connection pending";
  return "Waiting for ownership confirmation";
}

function RecordTable({ records, copy }: { records: DnsRecord[]; copy: (text: string) => void }) {
  return <div style={{ overflowX: "auto", marginTop: 16 }}>
    <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 560, textAlign: "left" }}>
      <thead><tr style={{ background: "#f1f5f9" }}>{["Host / Name", "Type", "Value / Target", "TTL", "Action"].map(x => <th key={x} style={{ padding: 12, borderBottom: "1px solid #dbe2ea" }}>{x}</th>)}</tr></thead>
      <tbody>{records.map((r, i) => <tr key={i}>
        <td style={{ padding: 12, borderBottom: "1px solid #e5eaf0" }}>{r.name}</td>
        <td style={{ padding: 12, borderBottom: "1px solid #e5eaf0" }}>{r.type}</td>
        <td style={{ padding: 12, borderBottom: "1px solid #e5eaf0", overflowWrap: "anywhere" }}>{r.value}</td>
        <td style={{ padding: 12, borderBottom: "1px solid #e5eaf0" }}>{r.ttl || "Default"}</td>
        <td style={{ padding: 12, borderBottom: "1px solid #e5eaf0" }}><button className="button button-outline" type="button" onClick={() => copy(`Type: ${r.type}\nHost: ${r.name}\nValue: ${r.value}\nTTL: ${r.ttl || "Default"}`)}>Copy</button></td>
      </tr>)}</tbody>
    </table>
  </div>;
}

export default function DomainSettings({ storeId, initialDomains }: { storeId: string; initialDomains: Domain[] }) {
  const [domains, setDomains] = useState(initialDomains);
  const [domain, setDomain] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [dnsByDomain, setDnsByDomain] = useState<Record<string, DnsRecord[]>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  function copy(text: string) { navigator.clipboard.writeText(text); setMessage("Copied. Paste the record into your domain provider's DNS manager."); }

  async function addDomain(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    let normalized = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
    const labels = normalized.split(".");
    const valid = normalized.length >= 4 && normalized.length <= 253 && labels.length >= 2 && labels.every(x => x.length >= 1 && x.length <= 63 && /^[a-z0-9-]+$/.test(x) && !x.startsWith("-") && !x.endsWith("-"));
    if (!valid) { setMessage("Enter a valid domain, for example inganathi.co.za."); setBusy(false); return; }
    const supabase = createClient();
    const { data, error } = await supabase.from("store_domains").insert({ store_id: storeId, domain: normalized }).select("id,domain,verification_token,verification_status,ssl_status,is_primary").single();
    if (error) setMessage(error.code === "23505" ? "This domain is already connected to a store. Contact Ekhaya Digital support if it belongs to you." : "Could not add the domain. Please try again.");
    else { setDomains([data as Domain, ...domains]); setDomain(""); setExpanded(prev => ({ ...prev, [data.id]: true })); setMessage("Domain added. Follow the simple setup steps in its card below."); }
    setBusy(false);
  }

  async function checkDomain(id: string) {
    setBusyId(id); setMessage("");
    try {
      const response = await fetch("/api/stores/" + storeId + "/domains/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domainId: id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Domain check failed. Please check the DNS record and retry.");
      if (Array.isArray(result.dns_records)) setDnsByDomain(prev => ({ ...prev, [id]: result.dns_records }));
      setDomains(prev => prev.map(d => d.id === id ? { ...d, verification_status: result.verification_status || d.verification_status, routing_status: result.routing_status, ssl_status: result.ssl_status || d.ssl_status } : d));
      setMessage(result.message || "Check complete. Review the next step shown in this domain card.");
      setExpanded(prev => ({ ...prev, [id]: true }));
    } catch (e) { setMessage(e instanceof Error ? e.message : "Domain check failed. Please retry."); }
    setBusyId(null);
  }

  return <div className="domain-settings">
    <section className="checkout-payment-note" style={{ marginBottom: 24 }}>
      <strong>Connect your domain to Ekhaya Digital</strong>
      <p>Keep your domain with your current provider. Ekhaya Digital manages the website hosting and connection. You do not need a Vercel account.</p>
      <p>We’ll give you the exact DNS records to add. Your email records stay untouched.</p>
    </section>
    <form className="store-form" onSubmit={addDomain} style={{ maxWidth: 760 }}>
      <label>Domain name<input value={domain} onChange={e => setDomain(e.target.value)} placeholder="yourbusiness.co.za" required /></label>
      <button className="button button-primary" disabled={busy}>{busy ? "Adding domain…" : "Add domain"}</button>
      <small className="field-hint">Example: inganathi.co.za — no https:// or page path.</small>
    </form>
    {message && <p className="field-hint" role="status" style={{ margin: "16px 0" }}>{message}</p>}
    {domains.length === 0 ? <div className="empty-state"><h3>No domains connected</h3><p>Add your business domain above to begin.</p></div> :
      <div style={{ display: "grid", gap: 20, marginTop: 24 }}>{domains.map(d => {
        const verified = d.verification_status === "verified";
        const records = dnsByDomain[d.id] || [];
        return <article key={d.id} className="store-row" style={{ display: "block", padding: 24, border: "1px solid #dbe2ea", borderRadius: 12, background: "#fff" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <div><h2 style={{ margin: 0 }}>{d.domain}</h2><p style={{ margin: "8px 0 0" }}>Status: <strong>{statusText(d)}</strong></p></div>
            <button className="button button-outline" type="button" onClick={() => setExpanded(prev => ({ ...prev, [d.id]: !prev[d.id] }))}>{expanded[d.id] ? "Hide setup" : "Manage domain"}</button>
          </div>
          {expanded[d.id] && <div style={{ marginTop: 24 }}>
            <div style={{ display: "grid", gap: 16 }}>
              <section><h3 style={{ marginBottom: 8 }}>1. Confirm domain ownership</h3><p>Open your domain provider’s DNS manager and add this TXT record. In Domains.co.za, go to Manage Services → Domains → Manage → Manage DNS. In HostAfrica, go to Domains → Manage DNS → select your domain → Add DNS Record.</p>
                <RecordTable records={[{ type: "TXT", name: "_ekhaya-digital", value: d.verification_token, ttl: 3600 }]} copy={copy} />
                <p><small>Some providers automatically add your domain name to the Host field. If yours does, enter just <strong>_ekhaya-digital</strong>, not the full domain. Keep existing MX/email records and nameservers unchanged.</small></p>
                <button className="button button-primary" type="button" disabled={busyId === d.id} onClick={() => checkDomain(d.id)}>{busyId === d.id ? "Checking…" : "I’ve added the TXT record — Verify ownership"}</button>
              </section>
              {verified && <section><h3 style={{ marginBottom: 8 }}>2. Connect the website</h3>{records.length ? <><p>Ownership is confirmed. Add the website records below at your domain provider. If a record already exists for the same host, edit it instead of adding a duplicate.</p><RecordTable records={records} copy={copy} /><p><strong>Do not change MX, email, or nameserver records.</strong></p><button className="button button-primary" type="button" disabled={busyId === d.id} onClick={() => checkDomain(d.id)}>{busyId === d.id ? "Checking website…" : "I’ve updated the website records — Check connection"}</button></> : <p>Ekhaya Digital is preparing the hosting records. Do not change your website DNS yet. Use “Check domain” again once the records are available.</p>}</section>}
              <section className="checkout-payment-note"><strong>Need help?</strong><p>Contact Ekhaya Digital support with your domain name or a screenshot of your DNS page. Never share your registrar password. Ekhaya Digital handles all Vercel hosting setup privately.</p></section>
            </div>
          </div>}
        </article>;
      })}</div>}
  </div>;
}
