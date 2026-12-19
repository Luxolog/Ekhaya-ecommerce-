"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Store = { id: string; name: string };
type Proposal = {
  id: string; store_id: string; client_name: string; client_email: string; title: string;
  total_amount: number; status: string; valid_until: string | null; created_at: string; response_message?: string; responded_at?: string | null;
};
const statusLabels: Record<string, string> = {
  draft: "Draft", sent: "Sent · manually", accepted: "Accepted · recorded", declined: "Declined", changes_requested: "Changes requested",
};

export default function ProposalWorkspace({ stores, proposals, ownerId }: { stores: Store[]; proposals: Proposal[]; ownerId: string }) {
  const router = useRouter();
  const [storeId, setStoreId] = useState(stores[0]?.id ?? "");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [title, setTitle] = useState("Service proposal");
  const [introduction, setIntroduction] = useState("");
  const [scope, setScope] = useState("");
  const [terms, setTerms] = useState("This proposal is valid for 14 days. Work begins after written acceptance and agreed payment arrangements.");
  const [amount, setAmount] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [shareLinks, setShareLinks] = useState<Record<string, string>>({});

  async function createProposal(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setMessage("");
    const parsedAmount = Number(amount);
    if (!storeId || !clientName.trim() || !clientEmail.trim() || !title.trim() || !scope.trim() || !Number.isFinite(parsedAmount) || parsedAmount < 0) {
      setMessage("Please complete the required fields and enter a valid amount."); setBusy(false); return;
    }
    try {
      const supabase = createClient() as any;
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user || auth.user.id !== ownerId) { setMessage("Your session could not be confirmed. Please sign in again."); return; }
      const { error } = await supabase.from("elevate_proposals").insert({
        store_id: storeId, owner_user_id: auth.user.id, client_name: clientName.trim(),
        client_email: clientEmail.trim(), title: title.trim(), introduction: introduction.trim(),
        scope: scope.trim(), terms: terms.trim(), line_items: [{ description: scope.trim(), amount: parsedAmount }],
        subtotal: parsedAmount, tax_amount: 0, total_amount: parsedAmount, currency: "ZAR",
        status: "draft", valid_until: validUntil || null,
      });
      if (error) { setMessage("Could not save this proposal. Check that the Elevate proposals migration is applied, then retry."); return; }
      setMessage("Proposal saved as a draft.");
      setClientName(""); setClientEmail(""); setIntroduction(""); setScope(""); setAmount(""); setValidUntil("");
      router.refresh();
    } catch { setMessage("A connection error prevented saving. Please retry."); }
    finally { setBusy(false); }
  }

  async function shareProposal(id: string) {
    setMessage("");
    try {
      const response = await fetch("/api/dashboard/elevate/convert/proposals/"+id+"/share", { method: "POST" });
      const result = await response.json();
      if (!response.ok) { setMessage(result.error || "Could not create proposal link."); return; }
      setShareLinks(current => ({ ...current, [id]: result.url }));
      await navigator.clipboard.writeText(result.url).catch(() => undefined);
      setMessage("Client link is ready. We attempted to copy it to your clipboard; copy the link below if needed.");
      router.refresh();
    } catch { setMessage("A connection error prevented creating the client link."); }
  }

  async function changeStatus(id: string, status: string) {
    setMessage("");
    try {
      const supabase = createClient() as any;
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user || auth.user.id !== ownerId) { setMessage("Please sign in again."); return; }
      const { error } = await supabase.from("elevate_proposals").update({ status, updated_at: new Date().toISOString() }).eq("id", id).eq("owner_user_id", auth.user.id);
      if (error) { setMessage("We couldn’t update that proposal. Please retry."); return; }
      router.refresh();
    } catch { setMessage("A connection error prevented updating the proposal."); }
  }

  return <div className="elevate-convert-layout">
    {stores.length === 0 ? <section className="dashboard-card"><h2>Create a business store first</h2><p>Elevate Convert works with a store you own in Ekhaya Digital.</p><a className="button-primary" href="/dashboard/stores/new">Create a store</a></section> : <>
      <section className="dashboard-card elevate-proposal-form-card"><h2>Start a proposal</h2><p>Prepare a client quote or service proposal in South African rand.</p>
        <form className="elevate-proposal-form" onSubmit={createProposal}>
          <label>Business<select value={storeId} onChange={e=>setStoreId(e.target.value)} required>{stores.map(store=><option value={store.id} key={store.id}>{store.name}</option>)}</select></label>
          <div className="elevate-fields"><label>Client / contact name<input value={clientName} onChange={e=>setClientName(e.target.value)} required maxLength={160} /></label><label>Client email<input type="email" value={clientEmail} onChange={e=>setClientEmail(e.target.value)} required maxLength={254} /></label></div>
          <label>Proposal title<input value={title} onChange={e=>setTitle(e.target.value)} required maxLength={180} /></label>
          <label>Opening message<textarea value={introduction} onChange={e=>setIntroduction(e.target.value)} rows={2} placeholder="A short, personal note to the client" /></label>
          <label>Scope / products / services<textarea value={scope} onChange={e=>setScope(e.target.value)} rows={4} required placeholder="What will you deliver? Include key deliverables and any exclusions." /></label>
          <div className="elevate-fields"><label>Total amount (ZAR)<input type="number" min="0" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} required placeholder="0.00" /></label><label>Valid until (optional)<input type="date" value={validUntil} onChange={e=>setValidUntil(e.target.value)} /></label></div>
          <label>Terms and conditions<textarea value={terms} onChange={e=>setTerms(e.target.value)} rows={3} /></label>
          <button className="button-primary" type="submit" disabled={busy}>{busy?"Saving proposal…":"Save proposal as draft"}</button>
          {message&&<p role="status">{message}</p>}
        </form>
      </section>
      <section className="dashboard-card"><h2>Your proposals</h2><p>Track the client and current status. Mark a proposal as sent only after you’ve shared it outside this dashboard.</p>
        {proposals.length===0?<div className="elevate-proposals-empty"><strong>No proposals yet</strong><p>Your saved proposals will appear here.</p></div>:<div className="elevate-proposals-list">{proposals.map(proposal=><article className="elevate-proposal-row" key={proposal.id}>
          <div className="elevate-proposal-main"><div><h3>{proposal.title}</h3><p>{proposal.client_name} · {proposal.client_email}</p><small>{stores.find(store=>store.id===proposal.store_id)?.name ?? "Business"} · Created {new Date(proposal.created_at).toLocaleDateString("en-ZA")}{proposal.valid_until?" · Valid until "+new Date(proposal.valid_until+"T00:00:00").toLocaleDateString("en-ZA"):""}</small></div><strong>R {Number(proposal.total_amount).toLocaleString("en-ZA",{minimumFractionDigits:2,maximumFractionDigits:2})}</strong></div>
{proposal.response_message && <div className="elevate-proposal-response-note"><strong>Client response:</strong><p>{proposal.response_message}</p>{proposal.responded_at && <small>Received {new Date(proposal.responded_at).toLocaleString("en-ZA")}</small>}</div>}\n          <div className="elevate-proposal-actions"><span className={"elevate-proposal-status status-"+proposal.status}>{statusLabels[proposal.status] ?? proposal.status}</span><button type="button" className="button-primary" onClick={()=>shareProposal(proposal.id)}>Create / refresh client link</button><label className="elevate-proposal-status-control">Update status<select aria-label={"Update status for "+proposal.title} value={proposal.status} onChange={e=>changeStatus(proposal.id,e.target.value)}><option value="draft">Draft</option><option value="sent">Sent · link published</option><option value="accepted">Accepted · recorded</option><option value="declined">Declined</option><option value="changes_requested">Changes requested</option></select></label></div>{shareLinks[proposal.id] && <p className="elevate-proposal-share-link"><a href={shareLinks[proposal.id]} target="_blank" rel="noreferrer">{shareLinks[proposal.id]}</a></p>}{proposal.status==="changes_requested" && <p className="elevate-proposal-response-note"><strong>Client requested changes:</strong> recorded in proposal details.</p>}
        </article>)}</div>}
      </section>
    </>}
  </div>;
}
