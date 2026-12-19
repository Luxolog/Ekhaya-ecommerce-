import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import ProposalResponse from "./proposal-response";
import "./proposal.css";

export const metadata = {
  title: "Client Proposal | Ekhaya Elevate",
  robots: { index: false, follow: false },
};

export default async function PublicProposalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(token)) notFound();
  const admin = createAdminClient();
  const { data: proposal, error } = await admin.from("elevate_proposals").select("client_name,title,introduction,scope,terms,line_items,subtotal,tax_amount,total_amount,currency,status,valid_until,created_at,responded_at,response_message,stores(name)").eq("public_token", token).maybeSingle();
  if (error || !proposal || proposal.status === "draft") notFound();
  const business = Array.isArray(proposal.stores) ? proposal.stores[0]?.name : (proposal.stores as { name?: string } | null)?.name;
  return <main className="public-proposal-shell"><header><span className="public-proposal-brand">Ekhaya Elevate</span><span>Client proposal</span></header><article className="public-proposal-card"><p className="public-proposal-eyebrow">PROPOSAL FROM {business || "A BUSINESS ON EKHAYA"}</p><h1>{proposal.title}</h1><p className="public-proposal-greeting">Prepared for {proposal.client_name}</p>{proposal.introduction && <p>{proposal.introduction}</p>}<section><h2>Scope of work</h2><p className="proposal-preserve">{proposal.scope}</p></section><section><h2>Terms &amp; conditions</h2><p className="proposal-preserve">{proposal.terms || "No additional terms were provided."}</p></section><div className="public-proposal-total"><span>Total proposal amount</span><strong>{proposal.currency} {Number(proposal.total_amount).toLocaleString("en-ZA",{minimumFractionDigits:2,maximumFractionDigits:2})}</strong></div>{proposal.valid_until && <p className="public-proposal-expiry">Offer valid until {new Date(proposal.valid_until+"T00:00:00").toLocaleDateString("en-ZA")}.</p>}<p className="public-proposal-status">Current status: {proposal.status.replaceAll("_"," ")}</p><ProposalResponse token={token} status={proposal.status} responseMessage={proposal.response_message || ""} respondedAt={proposal.responded_at} /></article><footer>Proposal prepared and shared using Ekhaya Elevate. Online response records a client decision or request; it is not an electronic signature.</footer></main>;
}
