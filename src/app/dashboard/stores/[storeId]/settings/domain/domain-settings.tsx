"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Domain = { id: string; domain: string; verification_token: string; verification_status: string; ssl_status?: string; is_primary: boolean };

export default function DomainSettings({ storeId, initialDomains }: { storeId: string; initialDomains: Domain[] }) {
  const [domains, setDomains] = useState(initialDomains);
  const [domain, setDomain] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "info">("info");
  const [diagnostics, setDiagnostics] = useState<Record<string, { label: string; status: "pass" | "fail" | "unknown"; detail: string }[]>>({});
  const [routingTarget, setRoutingTarget] = useState<string | null>(null);
  const [providerDns, setProviderDns] = useState<Record<string, { type: string; name?: string; value?: string }[]>>({});
  const [providerDnsHints, setProviderDnsHints] = useState<Record<string, { a?: string | null; cname?: string | null }>>({});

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
      setMessage("Domain added. Publish the DNS TXT record below, then click Verify DNS."); setMessageType("success");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not add the domain. Please retry."); setMessageType("error");
    } finally { setBusyId(null); }
  }

  async function verify(id: string) {
    setBusyId(id); setMessage("Checking the public DNS TXT record…"); setMessageType("info");
    try {
      const response = await fetch("/api/stores/" + storeId + "/domains/verify", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domainId: id }), cache: "no-store",
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || "Verification request failed (HTTP " + response.status + ").");
      if (!result?.success) throw new Error(result?.error || "The TXT record was not verified. Check the host and value, allow DNS propagation, and retry.");
      setDomains(current => current.map(item => item.id === id ? { ...item, verification_status: result.verification_status || "verified" } : item));
      setMessage(result.note || "Domain ownership verified. DNS routing and HTTPS activation are separate steps."); setMessageType("success");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "DNS verification failed. Please retry."); setMessageType("error");
    } finally { setBusyId(null); }
  }

  async function providerAction(id: string, action: "attach" | "provider-status") {
    setBusyId(id); setMessage(action === "attach" ? "Attaching domain to hosting project…" : "Refreshing hosting and SSL status…"); setMessageType("info");
    try {
      const response = await fetch("/api/stores/" + storeId + "/domains/" + action, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domainId: id }), cache: "no-store",
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || "Hosting request failed (HTTP " + response.status + ").");
      setMessage(result.note || (action === "attach" ? "Domain attached to hosting provider." : "Hosting status refreshed.")); setMessageType("success");
      if (action === "provider-status") { if (Array.isArray(result.dnsRecords)) setProviderDns(current => ({ ...current, [id]: result.dnsRecords })); setProviderDnsHints(current => ({ ...current, [id]: { a: result.recommendedA, cname: result.recommendedCNAME } })); }
      if (action === "provider-status" && result.sslStatus === "active") {
        setDomains(current => current.map(item => item.id === id ? { ...item, ssl_status: "active" } : item));
      }
      if (action === "attach") await providerActionStatusAfterAttach(id);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Hosting integration request failed."); setMessageType("error");
    } finally { setBusyId(null); }
  }

  async function providerActionStatusAfterAttach(id: string) {
    const response = await fetch("/api/stores/" + storeId + "/domains/provider-status", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domainId: id }), cache: "no-store",
    });
    const result = await response.json().catch(() => null);
    if (response.ok) {
      setMessage(result.note || "Domain attached; provider status checked.");
      if (Array.isArray(result.dnsRecords)) setProviderDns(current => ({ ...current, [id]: result.dnsRecords }));
      setProviderDnsHints(current => ({ ...current, [id]: { a: result.recommendedA, cname: result.recommendedCNAME } }));
      if (result.sslStatus === "active") setDomains(current => current.map(item => item.id === id ? { ...item, ssl_status: "active" } : item));
    } else if (result?.error) setMessage("Domain attach succeeded. Status check: " + result.error);
  }

  async function diagnose(id: string) {
    setBusyId(id); setMessage("Checking public DNS records…"); setMessageType("info");
    try {
      const response = await fetch("/api/stores/" + storeId + "/domains/diagnose", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domainId: id }), cache: "no-store",
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || "DNS diagnostics failed (HTTP " + response.status + ").");
      setDiagnostics(current => ({ ...current, [id]: result.checks ?? [] }));
      setRoutingTarget(result.routingTarget ?? null);
      setMessage("DNS diagnostics completed. Review the checks below."); setMessageType("info");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not diagnose DNS. Please retry."); setMessageType("error");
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
        <div className="domain-dns"><small>Ownership verification record (TXT)</small><code>Host: _ekhaya-hub.{d.domain}</code><code>Value: {d.verification_token}</code></div>
        <div className="domain-dns"><small>Website routing</small>{routingTarget ? <code>Use platform-provided hosting target: {routingTarget}</code> : <p>Hosting routing target is not configured in the platform environment yet. Do not guess an A record or CNAME target; DNS ownership verification alone does not activate hosting.</p>}</div>
        {diagnostics[d.id] && <div className="domain-dns"><small>DNS diagnostics</small>{diagnostics[d.id].map(check => <p key={check.label}><strong>{check.status === "pass" ? "✓" : check.status === "fail" ? "✕" : "•"} {check.label}:</strong> {check.detail}</p>)}</div>}
        {(providerDns[d.id]?.length || providerDnsHints[d.id]?.a || providerDnsHints[d.id]?.cname) ? <div className="domain-dns"><small>Hosting provider DNS guidance — enter in Domains.co.za DNS management</small>{providerDnsHints[d.id]?.a ? <p><strong>A</strong> · Host: <code>@</code> · Value: <code>{providerDnsHints[d.id].a}</code></p> : null}{providerDnsHints[d.id]?.cname ? <p><strong>CNAME</strong> · Host: <code>www</code> · Value: <code>{providerDnsHints[d.id].cname}</code></p> : null}{providerDns[d.id]?.map((record, index) => <p key={index}><strong>{record.type}</strong> · Host: <code>{record.name || "@"}</code> · Value: <code>{record.value || "Not provided by provider"}</code></p>)}</div> : null}
      </div>
      <button className="button button-outline" type="button" disabled={busyId !== null || d.verification_status === "verified" || d.verification_status === "active"} onClick={() => verify(d.id)}>
        {busyId === d.id ? "Checking DNS…" : d.verification_status === "verified" || d.verification_status === "active" ? "Ownership verified" : "Verify DNS"}
      </button>
      <button className="button button-outline" type="button" disabled={busyId !== null || (d.verification_status !== "verified" && d.verification_status !== "active")} onClick={() => providerAction(d.id, "attach")}>{busyId === d.id ? "Working…" : "Attach to hosting"}</button>
      <button className="button button-outline" type="button" disabled={busyId !== null} onClick={() => providerAction(d.id, "provider-status")}>{busyId === d.id ? "Checking…" : "Hosting / SSL status"}</button>
      <button className="button button-outline" type="button" disabled={busyId !== null} onClick={() => diagnose(d.id)}>{busyId === d.id ? "Diagnosing…" : "Diagnose DNS"}</button>
    </article>)}</div>}
    <div className="checkout-payment-note"><strong>Ownership verification is not activation.</strong><p>This page checks TXT, root A, and www DNS records. It does not automatically attach the domain to hosting or issue SSL. Do not change nameservers or email (MX) records just to verify ownership.</p></div>
  </div>;
}