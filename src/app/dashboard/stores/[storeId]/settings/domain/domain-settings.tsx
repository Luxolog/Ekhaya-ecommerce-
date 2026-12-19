"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Domain = { id: string; domain: string; verification_token: string; verification_status: string; ssl_status?: string; is_primary: boolean };
type Registrar = "Domains.co.za" | "HostAfrica" | "Cloudflare" | "Other";

export default function DomainSettings({ storeId, initialDomains }: { storeId: string; initialDomains: Domain[] }) {
  const [domains, setDomains] = useState(initialDomains);
  const [domain, setDomain] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [registrar, setRegistrar] = useState<Registrar>("Domains.co.za");
  const [dnsConfirmed, setDnsConfirmed] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState("");
  const [routingDns, setRoutingDns] = useState<Record<string, { type: string; host: string; value: string }[]>>({});
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("ekhaya-domain-routing-dns:" + storeId);
      if (saved) setRoutingDns(JSON.parse(saved) as Record<string, { type: string; host: string; value: string }[]>);
    } catch { /* Ignore unavailable or invalid browser storage. */ }
  }, [storeId]);
  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label + " copied");
    } catch {
      setCopied("Copy failed — select and copy the value manually.");
    }
  }
  async function addDomain(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const normalized = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
    if (!/^(?=.{4,253}$)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(normalized)) { setMessage("Enter a valid domain name without https:// or a path."); setBusy(false); return; }
    const supabase = createClient();
    const { data, error } = await supabase.from("store_domains").insert({ store_id: storeId, domain: normalized }).select("id,domain,verification_token,verification_status,ssl_status,is_primary").single();
    if (error) setMessage(error.code === "23505" ? "This domain is already connected to a store." : error.message);
    else { setDomains([data as Domain, ...domains]); setDomain(""); setMessage("Domain added. Add the TXT ownership record below to prove you control this domain."); }
    setBusy(false);
  }
  async function provision(id: string) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/stores/" + storeId + "/domains/provision", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domainId: id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Hosting setup could not be completed.");
      if (Array.isArray(result.dns)) {
        const next = { ...routingDns, [id]: result.dns };
        setRoutingDns(next);
        try { window.localStorage.setItem("ekhaya-domain-routing-dns:" + storeId, JSON.stringify(next)); } catch { /* DNS records remain available in the provision response; storage may be blocked. */ }
      }
      setMessage(result.message);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Domain provisioning failed."); }
    setBusy(false);
  }
  async function verify(id: string) {
    if (!dnsConfirmed[id]) { setMessage("Please confirm that you have added the TXT ownership record before checking."); return; }
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/stores/" + storeId + "/domains/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domainId: id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "DNS verification could not be completed.");
      setDomains(domains.map(d => d.id === id ? { ...d, verification_status: "verified" } : d));
      setMessage("Ownership verified. Next, click Connect to hosting to register this domain with Render and receive the routing records.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Verification failed."); }
    setBusy(false);
  }
  return <div className="domain-settings">
    <form className="store-form" onSubmit={addDomain}>
      <label>Your domain<input value={domain} onChange={e => setDomain(e.target.value)} placeholder="yourbusiness.co.za" required /></label>
      <button className="button button-primary" disabled={busy}>{busy ? "Please wait…" : "Add domain →"}</button>
    </form>
    <label>Where did you buy/manage this domain?
      <select value={registrar} onChange={e => setRegistrar(e.target.value as Registrar)}>
        <option>Domains.co.za</option><option>HostAfrica</option><option>Cloudflare</option><option>Other</option>
      </select>
    </label>
    <p className="field-hint">Choose your registrar to help follow the right portal instructions. The record values below are the same for all registrars; menu-specific screenshots are not provided yet.</p>
    {message && <p className="field-hint" role="status">{message}</p>}
    {copied && <p className="field-hint" role="status">{copied}</p>}
    {domains.length === 0 ? <div className="empty-state"><h3>No custom domain added yet.</h3><p>Add the domain you own to begin verification.</p></div> : <div className="store-list">{domains.map(d => <article className="store-row" key={d.id}>
      <div style={{ minWidth: 0, flex: 1 }}>
        <strong>{d.domain}</strong><small>Ownership: {d.verification_status} · SSL: {d.ssl_status || "pending"}</small>
        <div className="domain-dns"><strong>DNS setup — {registrar}</strong><p>1. Sign in to your {registrar} account and open the DNS / DNS Zone settings for {d.domain}.</p><p>2. Add this TXT record first to prove domain ownership:</p>
          <code>TXT | Host: _ekhaya-digital.{d.domain} | Value: {d.verification_token}</code>
          <button className="button button-outline" type="button" onClick={() => copy("TXT host", "_ekhaya-digital." + d.domain)}>Copy TXT host</button> <button className="button button-outline" type="button" onClick={() => copy("TXT value", d.verification_token)}>Copy TXT value</button>
          {d.verification_status === "verified" && <p>3. Ownership is verified. Click “Connect to hosting” below to register this domain with Render.</p>}
          {routingDns[d.id]?.map((record, index) => <div key={record.type + record.host}><p>{index + 4}. Add the Render routing record:</p><code>{record.type} | Host: {record.host} | Value: {record.value}</code><button className="button button-outline" type="button" onClick={() => copy(record.type + " host", record.host)}>Copy host</button> <button className="button button-outline" type="button" onClick={() => copy(record.type + " value", record.value)}>Copy value</button></div>)}
          <label><input type="checkbox" checked={!!dnsConfirmed[d.id]} onChange={e => setDnsConfirmed({ ...dnsConfirmed, [d.id]: e.target.checked })} /> I’ve added the TXT record at my registrar — please check it.</label>
        </div>
      </div>
      <button className="button button-outline" type="button" disabled={busy || d.verification_status === "verified" || d.verification_status === "active" || !dnsConfirmed[d.id]} onClick={() => verify(d.id)}>Check TXT ownership</button>
      {d.verification_status === "verified" && <button className="button button-primary" type="button" disabled={busy} onClick={() => provision(d.id)}>Connect to hosting →</button>}
    </article>)}</div>}
    <div className="checkout-payment-note"><strong>Important: ownership verification is not activation.</strong><p>After verification, connect the domain to hosting and configure the routing records before Render can issue HTTPS. Do not change your nameservers, existing website records, or email (MX) records as part of this ownership check. Keep your current website and email records intact unless support has given you a specific approved change.</p></div>
  </div>;
}
