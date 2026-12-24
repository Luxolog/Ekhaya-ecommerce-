import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ConvertPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const db = supabase as any;
  const { data: account, error } = await db.from("elevate_accounts")
    .select("business_name,onboarding_status")
    .eq("user_id", user.id).maybeSingle();

  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href="/dashboard"><img className="brand-mark-image" src="/brand/ekhaya-digital-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> digital</span></span></Link><Link className="signout-button" href="/dashboard/elevate">← Elevate</Link></header>
    <section className="dashboard-content">
      <div className="eyebrow">ELEVATE · CONVERT</div>
      <h1>Turn interest into enquiries.</h1>
      <p className="dashboard-lead">Prepare your customer message and offer journey in the same Ekhaya Digital account. This workspace is a conversion foundation, not a live CRM or campaign sender yet.</p>
      {error && <div className="empty-state"><strong>Business profile data unavailable.</strong><p>Check profile storage and access policies.</p></div>}
      <div className="dashboard-summary">
        <article><span>BUSINESS</span><strong>{account?.business_name ?? "Not configured"}</strong><small>Current Elevate profile</small></article>
        <article><span>PROFILE</span><strong>{account?.onboarding_status ?? "Not started"}</strong><small>Setup status</small></article>
        <article><span>CONVERSION TOOLS</span><strong>Preparation</strong><small>No customer data or campaigns created</small></article>
      </div>
      <div className="dashboard-section-title"><div><div className="eyebrow">CONVERSION READINESS</div><h2>Offer and enquiry journey</h2><p className="dashboard-lead">Use these checks to prepare your business before activating any customer-facing campaign.</p></div></div>
      <div className="store-list">
        <article className="store-row"><div><strong>Business profile</strong><small>{account?.business_name ? "Business identity is available" : "Complete Discover profile first"}</small></div><span>{account?.business_name ? "Ready" : "Needed"}</span></article>
        <article className="store-row"><div><strong>Clear offer and call to action</strong><small>Offer builder and reusable CTA templates are not implemented yet</small></div><span>Pending</span></article>
        <article className="store-row"><div><strong>Enquiry capture</strong><small>Lead form, consent, secure storage and merchant-owned lead inbox need implementation</small></div><span>Pending</span></article>
        <article className="store-row"><div><strong>Campaign delivery</strong><small>Email, messaging and publishing integrations require setup and explicit authorization</small></div><span>Not connected</span></article>
      </div>
      <div className="empty-state"><strong>Safe groundwork only</strong><p>No leads, campaigns, conversion rates or customer records are fabricated. Before activation, lead records must be tenant-scoped, consent-aware, and protected by server-side authorization.</p><Link className="text-link" href="/dashboard/elevate">← Elevate workspace</Link></div>
    </section>
  </main>;
}
