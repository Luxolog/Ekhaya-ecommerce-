"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Domain = { id: string; domain: string; verification_token: string; verification_status: string; ssl_status?: string; is_primary: boolean };
type DnsRecord = { type: "A" | "CNAME" | "TXT"; host: string; value: string };

export default function DomainSettings({ storeId, initialDomains }: { storeId: string; initialDomains: Domain[] }) {
  const [domains, setDomains] = useState(initialDomains);
  const [domain, setDomain] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [recordsByDomain, setRecordsByDomain] = useState<Record<string, DnsRecord[]>>({});
  const [copied, setCopied] = useState("");\n  const [recordsAdded, setRecordsAdded] = useState<Record<string, boolean>>({});\n  const [verificationResults, setVerificationResults] = useState<Record<string, string>>({});

  async function copyRecord(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setMessage("Copy failed. Select and copy the record value manually.");
    }
  }

  async function addDomain(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const normalized = domain.trim().toLowerCase().replace(/^https?:\\/\\//, "").replace(/\\/$/, "");
    if (!/^(?=.{4,253}$)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(normalized)) {
      setMessage("Enter a valid domain name without https:// or a path."); setBusy(false); return;
    }
    const supabase = createClient();
    const { data, error } = await supabase.from("store_domains").insert({ store_id: storeId, domain: normalized }).select("id,domain,verification_token,verification_status,ssl_status,is_primary").single();
    if (error) setMessage(error.code === "23505" ? "This domain is already connected to a store." : error.message);
    else { setDomains([data as Domain, ...domains]); setDomain(""); setMessage("Domain added. Verify ownership, then connect it to hosting to get all DNS records."); }
    setBusy(false);
  }

  async function provision(id: string) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/stores/" + storeId + "/domains/provision", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domainId: id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Hosting setup could not be completed.");
      setRecordsByDomain(previous => ({ ...previous, [id]: result.dns as DnsRecord[] }));
      setMessage(result.message || "Domain registered with hosting. Add the DNS records below at your registrar.");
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
      setMessage("Domain ownership verified. Now connect it to hosting to receive the A, CNAME and TXT DNS instructions.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Verification failed."); }
    setBusy(false);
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
          <strong>{d.domain}</strong><small>Ownership: {d.verification_status} · HTTPS: {d.ssl_status || "pending"}</small>
          <div className="domain-dns">
            <small>Ownership verification record</small>
            <DnsRecordRow record={{ type: "TXT", host: "_ekhaya-digital", value: d.verification_token }} domain={d.domain} onCopy={copyRecord} copied={copied} recordKey={d.id + "-verify"} />
          </div>
          {recordsByDomain[d.id] && <div className="domain-dns">
            <strong>Website DNS settings</strong><small>Add these records at your domain registrar in this exact order. Do not change nameservers or email/MX records.</small>
            {recordsByDomain[d.id].map((record, index) => <DnsRecordRow key={d.id + "-" + index} record={record} domain={d.domain} onCopy={copyRecord} copied={copied} recordKey={d.id + "-" + index} index={index + 1} />)}
          </div>}
        </div>
        <div className="domain-actions">
          <button className="button button-outline" type="button" disabled={busy || !recordsAdded[d.id] || d.verification_status === "verified" || d.verification_status === "active"} onClick={() => verify(d.id)}>Verify DNS</button>
          {d.verification_status === "verified" && <button className="button button-primary" type="button" disabled={busy} onClick={() => provision(d.id)}>Connect to hosting →</button>}
        </div>
      </article>)}</div>}
    <div className="checkout-payment-note"><strong>Verification is not activation.</strong><p>After DNS points to hosting, Ekhaya Digital will check domain routing and HTTPS status. Keep your existing nameservers and email (MX) records unchanged.</p></div>
  </div>;
}

function DnsRecordRow({ record, domain, onCopy, copied, recordKey, index }: { record: DnsRecord; domain: string; onCopy: (key: string, value: string) => void; copied: string; recordKey: string; index?: number }) {
  const host = record.host === "@" || record.host === "www" ? record.host : record.host === "_ekhaya-digital" ? record.host + "." + domain : record.host;
  return <div className="dns-record-row">
    <div className="dns-record-values">
      <strong>{index ? index + ". " : ""}{record.type}</strong>
      <span><small>Host / Name</small><code>{host}</code></span>
      <span><small>Value / Target</small><code>{record.value}</code></span>
    </div>
    <button className="button button-outline" type="button" onClick={() => onCopy(recordKey, record.value)}>{copied === recordKey ? "Copied ✓" : "Copy value"}</button>
  </div>;
}
