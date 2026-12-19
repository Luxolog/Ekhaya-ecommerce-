"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Domain = { id: string; domain: string; verification_token: string; verification_status: string; ssl_status?: string; is_primary: boolean };
type Registrar = "Domains.co.za" | "HostAfrica" | "Cloudflare" | "Other";
type DnsRecord = { type: string; host: string; value: string };

function StatusBadge({ label, value }: { label: string; value: string }) {
  const normalized = value.toLowerCase();
  const good = ["verified", "active", "issued", "ready"].includes(normalized);
  return <span className={`domain-visual-status ${good ? "success" : "waiting"}`}><span className="status-icon">{good ? "✓" : "⌑"}</span><span><b>{label}</b><strong>{value}</strong></span></span>;
}
function CopyButton({ label, value, onCopy }: { label: string; value: string; onCopy: (label: string, value: string) => void }) {
  return <button type="button" className="domain-copy-btn" onClick={() => onCopy(label, value)}><span aria-hidden="true">▢</span> Copy {label}</button>;
}
export default function DomainSettings({ storeId, initialDomains }: { storeId: string; initialDomains: Domain[] }) {
  const [domains, setDomains] = useState(initialDomains); const [domain, setDomain] = useState(""); const [busy, setBusy] = useState(false);
  const [setupChoice, setSetupChoice] = useState<"domain" | "email" | null>(null);
  const [emailProvider, setEmailProvider] = useState("Domain registrar email");
  const [emailAddresses, setEmailAddresses] = useState<string[]>([""]);
  const [emailNotice, setEmailNotice] = useState("");
  const [message, setMessage] = useState(""); const [registrar, setRegistrar] = useState<Registrar>("Domains.co.za");
  const [dnsConfirmed, setDnsConfirmed] = useState<Record<string, boolean>>({}); const [copied, setCopied] = useState("");
  const [routingDns, setRoutingDns] = useState<Record<string, DnsRecord[]>>({});
  useEffect(() => { try { const saved = window.localStorage.getItem("ekhaya-domain-routing-dns:" + storeId); if (saved) setRoutingDns(JSON.parse(saved) as Record<string, DnsRecord[]>); } catch { /* Ignore unavailable or invalid browser storage. */ } }, [storeId]);
  async function copy(label: string, value: string) { try { await navigator.clipboard.writeText(value); setCopied(label + " copied"); } catch { setCopied("Copy failed — select and copy the value manually."); } }
  async function addDomain(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); const normalized = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
    if (!/^(?=.{4,253}$)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(normalized)) { setMessage("Enter a valid domain name without https:// or a path."); setBusy(false); return; }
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
    if (!dnsConfirmed[id]) { setMessage("Confirm that you added the DNS records before checking."); return; } setBusy(true); setMessage("");
    try { const response = await fetch("/api/stores/" + storeId + "/domains/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domainId: id }) }); const result = await response.json();
      if (!response.ok) throw new Error(result.error || "DNS verification could not be completed.");
      setDomains(domains.map(d => d.id === id ? { ...d, verification_status: "verified" } : d)); setMessage("Ownership verified. Connect hosting to finish setup.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Verification failed."); } setBusy(false);
  }
  return <div className="domain-settings domain-visual-page">
    <div className="domain-visual-intro"><div className="domain-globe-icon" aria-hidden="true">◎</div><div><h1>Domain &amp; Email Setup</h1><p>Choose what you want to configure for your business.</p></div></div>
    <div className="domain-choice-grid"><button type="button" className={"domain-choice-card "+(setupChoice==="domain"?"selected":"")} onClick={()=>setSetupChoice("domain")}><span className="domain-choice-icon">◎</span><strong>Connect a domain</strong><small>Connect your own website address and verify DNS ownership.</small><span className="domain-choice-cta">Set up domain →</span></button><button type="button" className={"domain-choice-card "+(setupChoice==="email"?"selected":"")} onClick={()=>setSetupChoice("email")}><span className="domain-choice-icon">✉</span><strong>Set up business email</strong><small>Choose a mail provider and configure the addresses you want.</small><span className="domain-choice-cta">Set up email →</span></button></div>
    {setupChoice==="domain" && <>
    <form className="domain-add-form domain-visual-add" onSubmit={addDomain}><label>Domain name<input value={domain} onChange={e => setDomain(e.target.value)} placeholder="yourbusiness.co.za" required /></label><button className="button button-primary" disabled={busy}>{busy ? "Please wait…" : "Add domain"}</button></form>
    {message && <p className="domain-feedback" role="status">{message}</p>}{copied && <p className="domain-copy-feedback" role="status">✓ {copied}</p>}
    {domains.length === 0 ? <div className="empty-state"><h3>No custom domain connected</h3><p>Add a domain you own to start verification.</p></div> : <div className="domain-cards">{domains.map(d => {
      const records: DnsRecord[] = [{type:"TXT",host:"_ekhaya-digital."+d.domain,value:d.verification_token},...(routingDns[d.id] || [])];
      const ownershipGood = ["verified","active"].includes(d.verification_status.toLowerCase());
      return <article className="domain-visual-card" key={d.id}>
        <div className="domain-visual-summary"><div className="domain-name-block"><span className="domain-section-kicker">CONNECTED DOMAIN</span><h2><span aria-hidden="true">↗</span> {d.domain}</h2></div><StatusBadge label="Ownership" value={d.verification_status}/><StatusBadge label="SSL Certificate" value={d.ssl_status || "Pending"}/><button type="button" className="domain-refresh-btn" disabled={busy} onClick={() => verify(d.id)}>↻ Re-check Status</button></div>
        <div className="domain-visual-content"><div className="domain-visual-timeline">
          <section className="domain-visual-step"><div className="domain-step-bubble">1</div><div className="domain-step-content"><h3>Access your domain DNS settings</h3><p>Sign in to your domain registrar and open the DNS / DNS Zone settings for <strong>{d.domain}</strong>.</p></div><div className="domain-registrar-select"><label>Where did you buy this domain?<select value={registrar} onChange={e => setRegistrar(e.target.value as Registrar)}><option>Domains.co.za</option><option>HostAfrica</option><option>Cloudflare</option><option>Other</option></select></label></div></section>
          <section className="domain-visual-step"><div className="domain-step-bubble">2</div><div className="domain-step-content domain-step-wide"><h3>Add the DNS records</h3><p>Add the following records exactly as shown below.</p><div className="domain-dns-table-wrap"><table className="domain-dns-table"><thead><tr><th>Type</th><th>Host (Name)</th><th>Value (Points to)</th><th>Action</th></tr></thead><tbody>{records.map((record,i)=>(<tr key={record.type+record.host}><td><span className={"dns-type dns-"+record.type.toLowerCase()}>{record.type}</span></td><td><code>{record.host}</code></td><td><code>{record.value}</code></td><td className="dns-actions"><CopyButton label="Host" value={record.host} onCopy={copy}/><CopyButton label="Value" value={record.value} onCopy={copy}/></td></tr>))}</tbody></table></div><div className="domain-visual-warning"><span aria-hidden="true">⚠</span><div><strong>Important: Do not change or remove your existing website, email (MX) records, or nameservers.</strong><p>Only add the records shown above.</p></div></div></div></section>
          <section className="domain-visual-step"><div className="domain-step-bubble">3</div><div className="domain-step-content"><h3>Verify and connect</h3><p>Once you’ve added the DNS records, tick the box below and click Verify.</p><label className="domain-confirm-check"><input type="checkbox" checked={!!dnsConfirmed[d.id]} onChange={e => setDnsConfirmed({ ...dnsConfirmed, [d.id]: e.target.checked })}/><span>I’ve added the DNS records at my registrar</span></label><div className="domain-verify-actions"><button className="button button-outline" type="button" disabled={busy} onClick={() => verify(d.id)}>Check TXT Ownership</button><button className="button button-primary" type="button" disabled={busy || !dnsConfirmed[d.id] || !ownershipGood} onClick={() => provision(d.id)}>{busy ? "Working…" : "✓ Verify & Connect Domain"}</button></div></div></section>
        </div><aside className="domain-visual-success"><span className="domain-success-check">✓</span><div><h3>Next steps after verification</h3><ul><li>Your domain will be connected to your Ekhaya Digital store.</li><li>An SSL certificate will be issued automatically (HTTPS).</li><li>You’ll be able to use {d.domain} to access your live store.</li></ul></div></aside></div>
      </article>;
    })}</div>}
    </>}
  </div>;
}
