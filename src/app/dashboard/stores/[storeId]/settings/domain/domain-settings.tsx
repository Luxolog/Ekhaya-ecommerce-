"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type DnsRecord = { type: string; name: string; value: string; ttl?: number };
type Domain = { id: string; domain: string; verification_token: string; verification_status: string; routing_status?: string; ssl_status?: string; is_primary: boolean };

function statusText(d: Domain) {
  if (d.routing_status === "active" && d.ssl_status === "active") return "Website live";
  if (d.routing_status === "dns_configured") return "Website connected — checking security";
  if (d.routing_status === "dns_pending" || d.routing_status === "www_hosting_pending") return "DNS setup needed";
  if (d.routing_status === "hosting_conflict") return "We’re fixing a hosting connection issue";
  if (d.verification_status === "verified") return "Domain ownership confirmed";
  return "Setup not complete";
}
function RecordTable({ records, copy }: { records: DnsRecord[]; copy: (text: string) => void }) {
  return <div style={{ overflowX: "auto", marginTop: 16 }}>
    <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 500, textAlign: "left" }}>
      <thead><tr style={{ background: "#f1f5f9" }}>{["Host", "Type", "Value", "TTL", "Copy"].map(x => <th key={x} style={{ padding: 12, borderBottom: "1px solid #dbe2ea" }}>{x}</th>)}</tr></thead>
      <tbody>{records.map((r, i) => <tr key={i}>
        <td style={{ padding: 12, borderBottom: "1px solid #e5eaf0" }}>{r.name}</td><td style={{ padding: 12, borderBottom: "1px solid #e5eaf0" }}>{r.type}</td>
        <td style={{ padding: 12, borderBottom: "1px solid #e5eaf0", overflowWrap: "anywhere" }}>{r.value}</td><td style={{ padding: 12, borderBottom: "1px solid #e5eaf0" }}>{r.ttl || "Default"}</td>
        <td style={{ padding: 12, borderBottom: "1px solid #e5eaf0" }}><button className="button button-outline" type="button" onClick={() => copy(r.value)}>Copy value</button></td>
      </tr>)}</tbody>
    </table>
  </div>;
}
export default function DomainSettings({ storeId, initialDomains }: { storeId: string; initialDomains: Domain[] }) {
  const [domains, setDomains] = useState(initialDomains); const [domain, setDomain] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(""); const [dnsByDomain, setDnsByDomain] = useState<Record<string, DnsRecord[]>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({}); const [provider, setProvider] = useState<Record<string, string>>({});
  async function copy(text: string) { try { await navigator.clipboard.writeText(text); setMessage("Copied. Paste it into the matching DNS field."); } catch { setMessage("Copy is blocked by this browser. Select the text and copy it manually; do not change any other DNS record."); } }
  async function addDomain(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const normalized = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
    const labels = normalized.split(".");
    const valid = normalized.length >= 4 && normalized.length <= 253 && labels.length >= 2 && labels.every(x => x.length >= 1 && x.length <= 63 && /^[a-z0-9-]+$/.test(x) && !x.startsWith("-") && !x.endsWith("-"));
    if (!valid) { setMessage("Enter a valid domain, such as inganathi.co.za."); setBusy(false); return; }
    const supabase = createClient();
    const { data, error } = await supabase.from("store_domains").insert({ store_id: storeId, domain: normalized }).select("id,domain,verification_token,verification_status,ssl_status,is_primary").single();
    if (error) setMessage(error.code === "23505" ? "This domain is already connected to a store. If it is yours, contact Ekhaya Digital support." : "We couldn’t add this domain. Please try again.");
    else { setDomains([data as Domain, ...domains]); setDomain(""); setExpanded(p => ({ ...p, [data.id]: true })); setMessage("Domain added. Complete the guided setup below."); }
    setBusy(false);
  }
  async function checkDomain(id: string, resultTab: Window | null = null) {
    setBusyId(id); setMessage("");
    try {
      const response = await fetch("/api/stores/" + storeId + "/domains/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domainId: id }) });
      const result = await response.json().catch(() => ({})); if (!response.ok) throw new Error(result.error || result.message || "We couldn’t verify the DNS record yet. Please try again.");
      if (Array.isArray(result.dns_records)) setDnsByDomain(p => ({ ...p, [id]: result.dns_records }));
      setDomains(p => p.map(d => d.id === id ? { ...d, verification_status: result.verification_status || d.verification_status, routing_status: result.routing_status, ssl_status: result.ssl_status || d.ssl_status } : d));
      setMessage(result.message || "Check complete. We’ve updated your next step.");
      setExpanded(p => ({ ...p, [id]: true }));
      // DNS ownership is not proof that the storefront is routed or HTTPS-ready.
      // Keep the merchant in the dashboard until routing_status and ssl_status are active.
      if (resultTab) resultTab.close();
    } catch (e) { setMessage(e instanceof Error ? e.message : "Check failed. Please try again."); }
    setBusyId(null);
  }
  return <div className="domain-settings">
    <section className="checkout-payment-note" style={{ marginBottom: 24, padding: 24 }}>
      <strong style={{ fontSize: 22 }}>Let’s connect your website — one small step at a time</strong>
      <p>You do not need to know anything about websites or coding. Ekhaya Digital will tell you what to copy, where to paste it, and when to click next.</p>
      <p><strong>We will not change your email, MX records, or nameservers. You do not need a Vercel account.</strong></p>
      <ol style={{ paddingLeft: 24, lineHeight: 1.8 }}>
        <li>Tell us your website address.</li><li>Copy one small code into your domain provider.</li><li>Come back here and let Ekhaya check it.</li><li>We’ll show the website connection details when they are ready.</li>
      </ol>
    </section>
    <form className="store-form" onSubmit={addDomain} style={{ maxWidth: 760 }}>
      <label>Website domain<input value={domain} onChange={e => setDomain(e.target.value)} placeholder="yourbusiness.co.za" required /></label>
      <button className="button button-primary" disabled={busy}>{busy ? "Preparing your domain…" : "Set up my domain →"}</button>
      <small className="field-hint">Enter the domain only—no www, https:// or page address.</small>
    </form>
    {message && <p className="field-hint" role="status" style={{ margin: "16px 0", padding: 12, background: "#eef6ff", borderRadius: 8 }}>{message}</p>}
    {domains.length === 0 ? <div className="empty-state"><h3>No domain connected yet</h3><p>Add your domain above to start. We’ll guide you through each step.</p></div> :
      <div style={{ display: "grid", gap: 20, marginTop: 24 }}>{domains.map(d => {
        const verified = d.verification_status === "verified"; const records = dnsByDomain[d.id] || [];
        const live = d.routing_status === "active" && d.ssl_status === "active";
        return <article key={d.id} className="store-row" style={{ display: "block", padding: 24, border: "1px solid #dbe2ea", borderRadius: 12, background: "#fff" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <div><h2 style={{ margin: 0 }}>{d.domain}</h2><p style={{ margin: "8px 0 0" }}> <strong>{statusText(d)}</strong></p></div>
            {!live && <button className="button button-primary" type="button" onClick={() => setExpanded(p => ({ ...p, [d.id]: !p[d.id] }))}>{expanded[d.id] ? "Close setup" : "Continue setup →"}</button>}
          </div>
          {live && <p style={{ marginTop: 20 }}>Your domain is connected and secure. Visitors can now reach your website here.</p>}
          {expanded[d.id] && !live && <div style={{ marginTop: 28, display: "grid", gap: 24 }}>
            <section style={{ padding: 20, background: "#f8fafc", borderRadius: 10 }}>
              <h3>Step 1 of 2 · Add a small ownership note</h3>
              <p><strong>In simple words:</strong> we are putting a tiny “I own this domain” note in your domain account. This does not move or change your website.</p>
              <div style={{ marginTop: 18 }}>
                  <h4 style={{ marginBottom: 10 }}>DNS records to add at your domain provider</h4>
                  <p>Enter each record in the provider’s DNS table using the matching Host, Type, Value and TTL fields.</p>
                  <RecordTable records={[{ type: "TXT", name: "_ekhaya-digital", value: d.verification_token, ttl: 3600 }]} copy={copy} />
                  <p><strong>Website A and CNAME records:</strong> Ekhaya will display the exact hosting targets here after it verifies this TXT record and attaches your domain to the hosting project. We will not guess an IP or target hostname.</p>
                </div>
                <div style={{ display: "grid", gap: 12, marginTop: 18 }}>
                <div style={{ padding: 16, background: "#fff", border: "1px solid #dbe2ea", borderRadius: 8 }}>
                  <strong>1. The Name (where the note goes)</strong><p style={{ margin: "8px 0" }}><code>_ekhaya-digital</code></p>
                  <button className="button button-outline" type="button" onClick={() => copy("_ekhaya-digital")}>Copy Name</button>
                </div>
                <div style={{ padding: 16, background: "#fff", border: "1px solid #dbe2ea", borderRadius: 8 }}>
                  <strong>2. The Value (the secret code proving it’s yours)</strong><p style={{ margin: "8px 0", overflowWrap: "anywhere" }}><code>{d.verification_token}</code></p>
                  <button className="button button-outline" type="button" onClick={() => copy(d.verification_token)}>Copy Code</button>
                </div>
                <div style={{ padding: 16, background: "#fff", border: "1px solid #dbe2ea", borderRadius: 8 }}>
                  <strong>3. Record type</strong><p>Choose <code>TXT</code></p><strong>4. TTL</strong><p>Choose <code>3600</code> or leave the provider’s default.</p>
                </div>
              </div>
              <p><small>If your provider automatically adds the domain name, enter only <strong>_ekhaya-digital</strong>. Never change nameservers or email/MX records.</small></p>
              <label style={{ display: "block", marginTop: 20, maxWidth: 560 }}>
                <strong>First, where did you buy your domain?</strong>
                <span style={{ display: "block", margin: "6px 0 10px", color: "#64748b" }}>Choose the company where you sign in to manage this domain.</span>
                <select value={provider[d.id] || ""} onChange={e => setProvider(p => ({ ...p, [d.id]: e.target.value }))} style={{ width: "100%", padding: 14, border: "1px solid #93b4e8", borderRadius: 10, background: "#fff", fontSize: 16 }}>
                  <option value="">Choose your domain provider…</option>
                  {["Domains.co.za","HostAfrica","Afrihost","xneelo","1-grid","Web4Africa","Absolute Hosting","ZA Domains","Register Domain SA","GoDaddy","Namecheap","Cloudflare","Squarespace Domains (Google Domains)","IONOS","Hetzner","AWS Route 53","Bluehost","Hostinger","Porkbun","Hover","Domain.com","Dynadot","Gandi","Tucows","Network Solutions","OVHcloud","Wix","Shopify","Other (not listed)"].map(name => <option key={name} value={name}>{name}</option>)}
                </select>
              </label>
              {provider[d.id] && <div style={{ marginTop: 16, padding: 16, background: "#fff", border: "1px solid #dbe2ea", borderRadius: 8 }}>
                <strong>{provider[d.id]} · Follow these steps slowly</strong>
                <p><strong>Follow these steps one at a time.</strong> Open {provider[d.id]} in another browser tab. Keep Ekhaya Digital open. You are adding one TXT record—not moving your website.</p>
                <ol>{(provider[d.id] === "Domains.co.za" ? ["Sign in at Domains.co.za.", "Click Manage Services.", "Choose Domains, find your domain and click Manage.", "Open Manage DNS, then Add DNS Record.", "Choose TXT. Paste Ekhaya’s copied Name into Host/Name and the copied Code into Value/Content.", "Set TTL to 3600 (or leave Default) and click Save/Add."] : provider[d.id] === "HostAfrica" ? ["Sign in to HostAfrica.", "Open Domains, then Manage DNS.", "Choose your domain and open its DNS records.", "Click Add DNS Record.", "Choose TXT. Paste Ekhaya’s copied Name into Host/Name and the copied Code into Value/Content.", "Set TTL to 3600 (or leave Default), then Save/Add."] : provider[d.id] === "Afrihost" ? ["Sign in to Afrihost ClientZone.", "Open Domains or Domain Management and select your domain.", "Open DNS Management / DNS Editor.", "Choose Add Record and select TXT.", "Paste Ekhaya’s copied Name into Host/Name and copied Code into Value/Content.", "Save the new record. If DNS management is unavailable, contact Afrihost support and ask them to add this TXT record only."] : provider[d.id] === "Cloudflare" ? ["Sign in to Cloudflare.", "Choose your domain and open DNS → Records.", "Click Add record and choose TXT.", "Paste Ekhaya’s copied Name into Name and copied Code into Content.", "Set TTL to 1 hour or Auto, then Save."] : provider[d.id] === "Other (not listed)" ? ["Sign in to the company where you bought your domain.", "Find your domain and open DNS settings, DNS records, or DNS zone.", "Choose Add record / Add DNS record.", "Choose TXT as the record type.", "Paste Ekhaya’s copied Name into Host/Name and copied Code into Value/Content.", "Set TTL to 3600 or Default, then Save. If labels look different, contact that provider and ask them to add this TXT record only."] : ["Sign in to your domain provider.", "Find your domain and open DNS settings, DNS records, or DNS zone.", "Choose Add record / Add DNS record, then select TXT.", "Paste Ekhaya’s copied Name into Host/Name and copied Code into Value/Content.", "Set TTL to 3600 or Default, then Save. If the menu labels differ, contact your provider and ask them to add this TXT record only."]).map((s, i) => <li key={i} style={{ margin: "8px 0" }}>{s}</li>)}</ol>
                <p><strong>Finished adding the note?</strong> Do not delete or edit any other records. Come back to this page and press the button below.</p>
                <button className="button button-primary" type="button" disabled={busyId === d.id} onClick={() => { const resultTab = window.open("about:blank", "_blank"); void checkDomain(d.id, resultTab); }}>{busyId === d.id ? "Checking your record…" : "I’ve added it — check for me"}</button>
              </div>}
            </section>
            {verified && <section style={{ padding: 20, background: "#f8fafc", borderRadius: 10 }}>
              <h3>Step 2 of 2 · Connect the website (we guide you)</h3>
              {records.length ? <><p>Ownership is confirmed. These are the exact website routing records provided by the hosting provider. Match each row to Host, Type, Value and TTL in your registrar’s DNS manager. Edit an existing same-host record instead of adding a duplicate.</p><RecordTable records={records} copy={copy} /><p><strong>TXT confirms ownership. A and CNAME records route the domain to the website. Do not change MX, email, or nameserver records.</strong></p><button className="button button-primary" type="button" disabled={busyId === d.id} onClick={() => checkDomain(d.id)}>{busyId === d.id ? "Checking website connection…" : "I’ve added these — check routing"}</button></> : <p><strong>Ownership is confirmed, but website routing records are not available yet.</strong> Ekhaya must successfully attach the domain to the hosting project before it can safely display the exact A/CNAME targets. Do not guess these values or alter your existing A/CNAME records. Click check again after the hosting connection is prepared.</p>}
            </section>}
            <p><small>We automatically check your DNS and secure connection. DNS updates can take some time to appear worldwide. You can return here at any time to continue.</small></p>
          </div>}
        </article>;
      })}</div>}
  </div>;
}