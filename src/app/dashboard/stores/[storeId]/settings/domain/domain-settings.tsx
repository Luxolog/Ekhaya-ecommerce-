"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Domain = { id: string; domain: string; verification_token: string; verification_status: string; ssl_status?: string; is_primary: boolean };\nconst PLATFORM_TARGET = process.env.NEXT_PUBLIC_CUSTOM_DOMAIN_TARGET || "domains.ekhayatech.co.za";

export default function DomainSettings({ storeId, initialDomains }: { storeId: string; initialDomains: Domain[] }) {
  const [domains, setDomains] = useState(initialDomains);
  const [domain, setDomain] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function addDomain(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const normalized = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
    if (!/^(?=.{4,253}$)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(normalized)) { setMessage("Enter a valid domain name without https:// or a path."); setBusy(false); return; }
    const supabase = createClient();
    const { data, error } = await supabase.from("store_domains").insert({ store_id: storeId, domain: normalized }).select("id,domain,verification_token,verification_status,ssl_status,is_primary").single();
    if (error) setMessage(error.code === "23505" ? "This domain is already connected to a store." : error.message);
    else { setDomains([data as Domain, ...domains]); setDomain(""); setMessage("Domain added. Publish the TXT record and CNAME below at your registrar. Keep existing MX/email records unchanged, then verify ownership."); }
    setBusy(false);
  }
  async function verify(id: string) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/stores/" + storeId + "/domains/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domainId: id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "DNS verification could not be completed.");
      setDomains(domains.map(d => d.id === id ? { ...d, verification_status: "verified" } : d));
      setMessage("Domain ownership verified. Platform routing and SSL activation still need to be completed before the domain can serve your live store.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Verification failed."); }
    setBusy(false);
  }
  return <div className="domain-settings">
    <form className="store-form" onSubmit={addDomain}>
      <label>Your domain<input value={domain} onChange={e => setDomain(e.target.value)} placeholder="yourbusiness.co.za" required /></label>
      <button className="button button-primary" disabled={busy}>{busy ? "Please wait…" : "Add domain →"}</button>
    </form>
    {message && <p className="field-hint" role="status">{message}</p>}
    {domains.length === 0 ? <div className="empty-state"><h3>No custom domain added yet.</h3><p>Add the domain you own to begin verification.</p></div> : <div className="store-list">{domains.map(d => <article className="store-row" key={d.id}><div style={{ minWidth: 0, flex: 1 }}><strong>{d.domain}</strong><small>Ownership: {d.verification_status} · SSL: {d.ssl_status || "pending"}</small><div className="domain-dns"><small>DNS TXT ownership record</small><code>Host: _ekhaya-digital.{d.domain}</code><code>Value: {d.verification_token}</code><small>Storefront routing record</small><code>Type: CNAME</code><code>Host: www</code><code>Target: {PLATFORM_TARGET}</code><p>For the root/apex domain, use your registrar’s CNAME flattening or ALIAS option if supported. Otherwise follow the platform routing instructions shown after ownership verification.</p><button className="button button-outline" type="button" onClick={() => navigator.clipboard.writeText(`TXT\\nHost: _ekhaya-digital.${d.domain}\\nValue: ${d.verification_token}\\n\\nCNAME\\nHost: www\\nTarget: ${PLATFORM_TARGET}`)}>Copy DNS records</button></div></div><button className="button button-outline" type="button" disabled={busy || d.verification_status === "verified" || d.verification_status === "active"} onClick={() => verify(d.id)}>Verify DNS</button></article>)}</div>}
    <div className="checkout-payment-note"><strong>Important: verification is not activation.</strong><p>DNS verification confirms domain ownership only. Routing and HTTPS activation must be provisioned by Ekhaya Digital before the storefront is live. Never change nameservers or MX/email records just to verify ownership.</p></div>
  </div>;
}
