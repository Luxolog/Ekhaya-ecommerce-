"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Domain = { id: string; domain: string; verification_token: string; verification_status: string; ssl_status?: string; is_primary: boolean };
const RENDER_IP = "216.24.57.1";
const RENDER_HOST = "ekhaya-digital-preview.onrender.com";

export default function DomainSettings({ storeId, initialDomains }: { storeId: string; initialDomains: Domain[] }) {
  const [domains, setDomains] = useState(initialDomains);
  const [domain, setDomain] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "info">("info");
  const [recordsAdded, setRecordsAdded] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState<string | null>(null);

  async function copyValue(id: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(id);
      window.setTimeout(() => setCopied(current => current === id ? null : current), 1600);
    } catch {
      setMessage("Copy failed. Select the value and copy it manually.");
      setMessageType("error");
    }
  }

  async function addDomain(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusyId("add"); setMessage(""); setMessageType("info");
    const normalized = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
    if (!/^(?=.{4,253}$)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(normalized)) {
      setMessage("Enter a valid domain name without https:// or a path."); setMessageType("error"); setBusyId(null); return;
    }
    try {
      const supabase = createClient();
      const { data, error } = await supabase.from("store_domains").insert({ store_id: storeId, domain: normalized })
        .select("id,domain,verification_token,verification_status,ssl_status,is_primary").single();
      if (error) throw new Error(error.code === "23505" ? "This domain is already connected to a store." : error.message);
      setDomains(current => [data as Domain, ...current]); setDomain("");
      setRecordsAdded(current => ({ ...current, [data.id]: false }));
      setMessage("Domain added. Add all three DNS records below, then confirm and verify."); setMessageType("success");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not add the domain. Please retry."); setMessageType("error");
    } finally { setBusyId(null); }
  }

  async function verify(id: string) {
    setBusyId(id); setMessage("Checking the public DNS TXT ownership record…"); setMessageType("info");
    try {
      const response = await fetch("/api/stores/" + storeId + "/domains/verify", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domainId: id }), cache: "no-store",
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || "Verification request failed (HTTP " + response.status + ").");
      if (!result?.success) throw new Error(result?.error || "The TXT record was not verified. Check the host and value, allow DNS propagation, and retry.");
      setDomains(current => current.map(item => item.id === id ? { ...item, verification_status: result.verification_status || "verified" } : item));
      setMessage(result.note || "TXT ownership verified. A and CNAME routing plus HTTPS still need to be confirmed."); setMessageType("success");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "DNS verification failed. Please retry."); setMessageType("error");
    } finally { setBusyId(null); }
  }

  return <div className="domain-settings">
    <form className="store-form" onSubmit={addDomain}>
      <label>Your domain<input value={domain} onChange={e => setDomain(e.target.value)} placeholder="yourbusiness.co.za" required /></label>
      <button className="button button-primary" disabled={busyId !== null}>{busyId === "add" ? "Adding domain…" : "Add domain →"}</button>
    </form>
    {message && <p className={messageType === "error" ? "domain-message domain-message-error" : "domain-message"} role={messageType === "error" ? "alert" : "status"} aria-live="polite">{message}</p>}
    {domains.length === 0 ? <div className="empty-state"><h3>No custom domain added yet.</h3><p>Add the domain you own to begin verification.</p></div> : <div className="store-list">{domains.map(d => <article className="store-row" key={d.id}>
      <div style={{ minWidth: 0, flex: 1 }}>
        <strong>{d.domain}</strong><small>Ownership: {d.verification_status} · SSL: {d.ssl_status || "pending"}</small>
        <div className="domain-dns">
          <small>DNS records — add all three at your registrar</small>
          <p><strong>1. Root domain</strong></p><code>Host: @</code><code>Type: A</code><code>Value: {RENDER_IP}</code>
          <button className="button button-outline" type="button" onClick={() => copyValue(d.id + "-a", RENDER_IP)}>{copied === d.id + "-a" ? "Copied ✓" : "Copy A value"}</button>
          <p><strong>2. WWW subdomain</strong></p><code>Host: www</code><code>Type: CNAME</code><code>Value: {RENDER_HOST}</code>
          <button className="button button-outline" type="button" onClick={() => copyValue(d.id + "-cname", RENDER_HOST)}>{copied === d.id + "-cname" ? "Copied ✓" : "Copy CNAME value"}</button>
          <p><strong>3. Ownership verification</strong></p><code>Host: _ekhaya-hub.{d.domain}</code><code>Type: TXT</code><code>Value: {d.verification_token}</code>
          <button className="button button-outline" type="button" onClick={() => copyValue(d.id + "-txt", d.verification_token)}>{copied === d.id + "-txt" ? "Copied ✓" : "Copy TXT value"}</button>
          <p>Do not change nameservers, existing website records, or email/MX records. Add these records alongside your current settings.</p>
        </div>
        {d.verification_status !== "verified" && d.verification_status !== "active" && <label className="domain-confirmation">
          <input type="checkbox" checked={!!recordsAdded[d.id]} onChange={event => setRecordsAdded(current => ({ ...current, [d.id]: event.target.checked }))} />
          I have added all three DNS records at my domain registrar.
        </label>}
      </div>
      <button className="button button-outline" type="button" disabled={busyId !== null || !recordsAdded[d.id] || d.verification_status === "verified" || d.verification_status === "active"} onClick={() => verify(d.id)}>
        {busyId === d.id ? "Checking DNS…" : d.verification_status === "verified" || d.verification_status === "active" ? "Ownership verified" : "Verify DNS"}
      </button>
    </article>)}</div>}
    <div className="checkout-payment-note"><strong>Important: verification is not activation.</strong><p>This button verifies the TXT ownership record only. The A record, CNAME routing, and HTTPS activation must also be checked before the domain is live.</p></div>
  </div>;
}
