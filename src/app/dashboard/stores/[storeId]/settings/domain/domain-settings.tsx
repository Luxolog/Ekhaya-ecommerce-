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
  function copy(text: string) { navigator.clipboard.writeText(text); setMessage("Copied to clipboard. Paste it into the matching DNS field."); }
  async function addDomain(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const normalized = domain.trim().toLowerCase().replace(/^https?:\\/\\//, "").replace(/\\/$/, "");
    const labels = normalized.split(".");
    const valid = normalized.length >= 4 && normalized.length <= 253 && labels.length >= 2 && labels.every(x => x.length >= 1 && x.length <= 63 && /^[a-z0-9-]+$/.test(x) && !x.startsWith("-") && !x.endsWith("-"));
    if (!valid) { setMessage("Enter a valid domain, such as inganathi.co.za."); setBusy(false); return; }
    const supabase = createClient();
    const { data, error } = await supabase.from("store_domains").insert({ store_id: storeId, domain: normalized }).select("id,domain,verification_token,verification_status,ssl_status,is_primary").single();
    if (error) setMessage(error.code === "23505" ? "This domain is already connected to a store. If it is yours, contact Ekhaya Digital support." : "We couldn’t add this domain. Please try again.");
    else { setDomains([data as Domain, ...domains]); setDomain(""); setExpanded(p => ({ ...p, [data.id]: true })); setMessage("Domain added. Complete the guided setup below."); }
    setBusy(false);
  }
  async function checkDomain(id: string) {
    setBusyId(id); setMessage("");
    try {
      const response = await fetch("/api/stores/" + storeId + "/domains/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domainId: id }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "We couldn’t verify the DNS record yet.");
      if (Array.isArray(result.dns_records)) setDnsByDomain(p => ({ ...p, [id]: result.dns_records }));
      setDomains(p => p.map(d => d.id === id ? { ...d, verification_status: result.verification_status || d.verification_status, routing_status: result.routing_status, ssl_status: result.ssl_status || d.ssl_status } : d));
      setMessage(result.message || "Check complete. We’ve updated your next step."); setExpanded(p => ({ ...p, [id]: true }));
    } catch (e) { setMessage(e instanceof Error ? e.message : "Check failed. Please try again."); }
    setBusyId(null);
  }
  return <div className="domain-settings">
    <section className="checkout-payment-note" style={{ marginBottom: 24, padding: 24 }}>
      <strong style={{ fontSize: 22 }}>Make your website live on your own domain</strong>
      <p>Keep your domain with your current registrar. Ekhaya Digital connects and secures your website for you.</p>
      <p><strong>You won’t need a Vercel account. Your email and MX records stay as they are.</strong></p>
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
              <h3>Step 1 of 2 · Prove you own this domain</h3>
              <p>Sign in to the company where you bought your domain and open its DNS management page. Add this TXT record exactly as shown.</p>
              <RecordTable records={[{ type: "TXT", name: "_ekhaya-digital", value: d.verification_token, ttl: 3600 }]} copy={copy} />
              <p><small>If your provider adds the domain automatically, use just <strong>_ekhaya-digital</strong> in the Host/Name field. Do not change nameservers or email/MX records.</small></p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}>
                <button className="button button-primary" type="button" disabled={busyId === d.id} onClick={() => checkDomain(d.id)}>{busyId === d.id ? "Checking your record…" : "I’ve added it — check for me"}</button>
                <button className="button button-outline" type="button" onClick={() => setProvider(p => ({ ...p, [d.id]: p[d.id] === "domains" ? "" : "domains" }))}>Domains.co.za help</button>
                <button className="button button-outline" type="button" onClick={() => setProvider(p => ({ ...p, [d.id]: p[d.id] === "hostafrica" ? "" : "hostafrica" }))}>HostAfrica help</button>
              </div>
              {provider[d.id] && <div style={{ marginTop: 16, padding: 16, background: "#fff", border: "1px solid #dbe2ea", borderRadius: 8 }}>
                <strong>{provider[d.id] === "domains" ? "Domains.co.za" : "HostAfrica"} · Where to add the record</strong>
                <ol>{(provider[d.id] === "domains" ? ["Sign in to your Domains.co.za customer portal.", "Open Manage Services → Domains.", "Choose your domain, click Manage, then Manage DNS.", "In Add DNS Record, choose TXT. Enter the Host and Value from the table above, then click Add."] : ["Sign in to your HostAfrica client portal.", "Open Domains, then Manage DNS.", "Select your domain and click Add DNS Record.", "Choose TXT. Enter the Host and Value from the table above, then save."]).map((s, i) => <li key={i} style={{ margin: "8px 0" }}>{s}</li>)}</ol>
                <p><small>Only add the TXT record shown here. Leave all existing website and email records unchanged for now.</small></p>
              </div>}
            </section>
            {verified && <section style={{ padding: 20, background: "#f8fafc", borderRadius: 10 }}>
              <h3>Step 2 of 2 · Connect your website</h3>
              {records.length ? <><p>Ownership is confirmed. Add the website records below. If a record already exists for the same host, edit it rather than creating a duplicate.</p><RecordTable records={records} copy={copy} /><p><strong>Do not change MX, email, or nameserver records.</strong></p><button className="button button-primary" type="button" disabled={busyId === d.id} onClick={() => checkDomain(d.id)}>{busyId === d.id ? "Checking website connection…" : "I’ve added these — connect my website"}</button></> : <p>Ownership is confirmed. Ekhaya Digital is preparing the website connection records. Please don’t change website DNS yet. Click check again shortly.</p>}
            </section>}
            <p><small>We automatically check your DNS and secure connection. DNS updates can take some time to appear worldwide. You can return here at any time to continue.</small></p>
          </div>}
        </article>;
      })}</div>}
  </div>;
}