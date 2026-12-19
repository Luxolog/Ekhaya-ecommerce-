"use client";

import { useState } from "react";

export default function ProposalResponse({ token, status, responseMessage, respondedAt }: { token: string; status: string; responseMessage: string; respondedAt: string | null }) {
  const [decision, setDecision] = useState<"accepted"|"declined"|"changes_requested">("accepted");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const final = ["accepted","declined"].includes(status);
  const open = ["sent","changes_requested"].includes(status);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setFeedback("");
    try {
      const response = await fetch("/api/proposal/"+token+"/respond",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({decision,message})});
      const result = await response.json();
      if(!response.ok) { setFeedback(result.error || "Could not submit your response."); return; }
      setFeedback(decision==="accepted"?"Thank you. Your acceptance has been recorded.":decision==="declined"?"Your decision has been recorded.":"Your change request has been sent to the business.");
      window.location.reload();
    } catch { setFeedback("A connection error prevented submitting your response. Please try again."); }
    finally { setBusy(false); }
  }

  if(final) return <section className="public-proposal-response"><h2>Decision recorded</h2><p>This proposal is marked <strong>{status}</strong>. If you need to discuss it, contact the business directly.</p>{responseMessage && <p className="proposal-preserve">Your message: {responseMessage}</p>}{respondedAt && <small>Response recorded {new Date(respondedAt).toLocaleString("en-ZA")}.</small>}</section>;
  if(!open) return <section className="public-proposal-response"><p>This proposal is not currently open for responses. Please contact the business for assistance.</p></section>;

  return <section className="public-proposal-response"><h2>Your response</h2><p>Review the offer and let the business know your decision. This records your response but does not create a legally binding electronic signature or take payment.</p><form onSubmit={submit}><label>Choose a response<select value={decision} onChange={e=>setDecision(e.target.value as typeof decision)}><option value="accepted">I accept this proposal</option><option value="declined">I decline this proposal</option><option value="changes_requested">I would like to request changes</option></select></label>{decision==="changes_requested" && <label>What would you like changed?<textarea value={message} onChange={e=>setMessage(e.target.value)} rows={4} maxLength={2000} required placeholder="Describe the changes or questions for the business" /></label>}<button type="submit" disabled={busy}>{busy?"Submitting…":"Submit my response"}</button>{feedback&&<p role="status">{feedback}</p>}</form></section>;
}
