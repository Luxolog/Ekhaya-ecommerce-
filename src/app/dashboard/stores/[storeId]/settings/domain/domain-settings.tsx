"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Domain = { id: string; domain: string; verification_token: string; verification_status: string; ssl_status?: string; is_primary: boolean };
type Registrar = "Domains.co.za" | "HostAfrica" | "Cloudflare" | "Other";
type DnsRecord = { type: string; host: string; value: string };

function StatusPill({ label, status }: { label: string; status: string }) {
  const good = ["verified", "active", "issued", "ready"].includes(status.toLowerCase());
  return <span className={`domain-status-pill ${good ? "is-good" : "is-pending"}`}><span className="domain-status-dot" />{label}: {status}</span>;
}
function DnsRecordCard({ record, index, copy }: { record: DnsRecord; index: number; copy: (label: string, value: string) => void }) {
  return <div className="domain-record-card"><div className="domain-record-heading"><span className="domain-step-number">{index}</span><strong>{record.type} record</strong><span className="domain-record-tag">Routing</span></div>
    <div className="domain-record-fields"><div className="domain-record-field"><span>Host / Name</span><code>{record.host}</code><button type="button" className="button button-outline" onClick={() => copy(record.type + " host", record.host)}>Copy host</button></div>
    <div className="domain-record-field"><span>Value / Points to</span><code>{record.value}</code><button type="button" className="button button-outline" onClick={() => copy(record.type + " value", record.value)}>Copy value</button></div></div></div>;
}
export default function DomainSettings({ storeId, initialDomains }: { storeId: string; initialDomains: Domain[] }) {
  const [domains, setDomains] = useState(initialDomains); const [domain, setDomain] = useState(""); const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(""); const [registrar, setRegistrar] = useState<Registrar>("Domains.co.za");
  const [dnsConfirmed, setDnsConfirmed] = useState<Record<string, boolean>>({}); const [copied, setCopied] = useState("");
  const [routingDns, setRoutingDns] = useState<Record<string, DnsRecord[]>>({});
  useEffect(() => { try { const saved = window.localStorage.getItem("ekhaya-domain-routing-dns:" + storeId); if (saved) setRoutingDns(JSON.parse(saved) as Record<string, DnsRecord[]>); } catch { /* Ignore unavailable or invalid browser storage. */ } }, [storeId]);
  async function copy(label: string, value: string) { try { await navigator.clipboard.writeText(value); setCopied(label + " copied"); } catch { setCopied("Copy failed — select and copy the value manually."); } }
  async function addDomain(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); const normalized = domain.trim().toLowerCase().replace(/^https?:\\/\\//, "").replace(/\\/$/, "");
    if (!/^(?=.{4,253}$)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(normalized)) { setMessage("Enter a valid domain name without https:// or a path."); setBusy(false); return; }
    const supabase = createClient(); const { data, error } = await supabase.from("store_domains").insert({ store_id: storeId, domain: normalized }).select("id,domain,verification_token,verification_status,ssl_status,is_primary").single();
    if (error) setMessage(error.code === "23505" ? "This domain is already connected to a store." : error.message);
    else { setDomains([data as Domain, ...domains]); setDomain(""); setMessage("Domain added. Start with the TXT ownership record below."); } setBusy(false);
  }
  async function provision(id: string) {
    setBusy(true); setMessage(""); try { const response = await fetch("/api/stores/" + storeId + "/domains/provision", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domainId: id }) }); const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Hosting setup could not be completed.");
      if (Array.isArray(result.dns)) { const next = { ...routingDns, [id]: result.dns }; setRoutingDns(next); try { window.localStorage.setItem("ekhaya-domain-routing-dns:" + storeId, JSON.stringify(next)); } catch { /* Browser storage is optional. */ } }
      setMessage(result.message);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Domain provisioning failed."); } setBusy(false);
  }
  async function verify(id: string) {
    if (!dnsConfirmed[id]) { setMessage("Confirm that you added the TXT ownership record before checking."); return; } setBusy(true); setMessage("");
    try { const response = await fetch("/api/stores/" + storeId + "/domains/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domainId: id }) }); const result = await response.json();
      if (!response.ok) throw new Error(result.error || "DNS verification could not be completed.");
      setDomains(domains.map(d => d.id === id ? { ...d, verification_status: "verified" } : d)); setMessage("Ownership verified. Next, connect the domain to hosting to receive routing records.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Verification failed."); } setBusy(false);
  }
  return <div className="domain-settings">
    <form className="domain-add-form" onSubmit={addDomain}><label>Domain name<input value={domain} onChange={e => setDomain(e.target.value)} placeholder="yourbusiness.co.za" required /></label><button className="button button-primary" disabled={busy}>{busy ? "Please wait…" : "Add domain"}</button></form>
    <div className="domain-registrar-row"><label>Domain registrar<select value={registrar} onChange={e => setRegistrar(e.target.value as Registrar)}><option>Domains.co.za</option><option>HostAfrica</option><option>Cloudflare</option><option>Other</option></select></label><p>Choose where you manage your domain. Records below can be added at any registrar.</p></div>
    {message && <p className="domain-feedback" role="status">{message}</p>}{copied && <p className="domain-copy-feedback" role="status">✓ {copied}</p>}
    {domains.length === 0 ? <div className="empty-state"><h3>No custom domain connected</h3><p>Add a domain you own to start verification.</p></div> : <div className="domain-cards">{domains.map(d => <article className="domain-setup-card" key={d.id}>
      <header className="domain-setup-header"><div><span className="domain-section-kicker">CUSTOM DOMAIN</span><h2>{d.domain}</h2></div><div className="domain-status-list"><StatusPill label="Ownership" status={d.verification_status} /><StatusPill label="SSL" status={d.ssl_status || "pending"} /></div></header>
      <div className="domain-setup-body"><section className="domain-step-card"><div className="domain-step-heading"><span className="domain-step-number">1</span><div><h3>Prove domain ownership</h3><p>Add this TXT record in your {registrar} DNS zone.</p></div></div>
        <div className="domain-record-fields"><div className="domain-record-field"><span>Type</span><code>TXT</code></div><div className="domain-record-field"><span>Host / Name</span><code>_ekhaya-digital.{d.domain}</code><button type="button" className="button button-outline" onClick={() => copy("TXT host", "_ekhaya-digital." + d.domain)}>Copy host</button></div><div className="domain-record-field"><span>Value</span><code>{d.verification_token}</code><button type="button" className="button button-outline" onClick={() => copy("TXT value", d.verification_token)}>Copy value</button></div></div>
        <label className="domain-confirm-check"><input type="checkbox" checked={!!dnsConfirmed[d.id]} onChange={e => setDnsConfirmed({ ...dnsConfirmed, [d.id]: e.target.checked })} /><span>I’ve added the TXT record at my registrar.</span></label>
        <button className="button button-primary domain-action" type="button" disabled={busy || d.verification_status === "verified" || d.verification_status === "active" || !dnsConfirmed[d.id]} onClick={() => verify(d.id)}>{busy ? "Checking…" : d.verification_status === "verified" || d.verification_status === "active" ? "Ownership verified ✓" : "Check TXT ownership"}</button></section>
        {d.verification_status === "verified" && <section className="domain-step-card"><div className="domain-step-heading"><span className="domain-step-number">2</span><div><h3>Connect domain to hosting</h3><p>Register this domain with Render and retrieve the routing records for your DNS zone.</p></div></div><button className="button button-primary domain-action" type="button" disabled={busy} onClick={() => provision(d.id)}>{busy ? "Connecting…" : "Connect to hosting →"}</button></section>}
        {!!routingDns[d.id]?.length && <section className="domain-step-card"><div className="domain-step-heading"><span className="domain-step-number">3</span><div><h3>Point your domain to Ekhaya Digital</h3><p>Add these records at your registrar. Do not remove unrelated DNS records.</p></div></div>{routingDns[d.id].map((record, index) => <DnsRecordCard key={record.type + record.host} record={record} index={index + 3} copy={copy} />)}</section>}
      </div></article>)}</div>}
    <aside className="domain-safety-note"><span className="domain-safety-icon">!</span><div><strong>Important: ownership verification is not activation</strong><p>HTTPS is provisioned after routing records are configured and DNS verification succeeds. Do not change your nameservers, existing website records, or email (MX) records as part of this process. Keep your current website and email intact unless you have a specific approved change.</p></div></aside>
  </div>;
}
