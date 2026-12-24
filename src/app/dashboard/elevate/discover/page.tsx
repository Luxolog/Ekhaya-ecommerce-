import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DiscoverPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const db = supabase as any;
  const { data: account, error } = await db.from("elevate_accounts")
    .select("business_name,website_url,website_platform,onboarding_status")
    .eq("user_id", user.id).maybeSingle();

  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href="/dashboard"><img className="brand-mark-image" src="/brand/ekhaya-digital-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> digital</span></span></Link><Link className="signout-button" href="/dashboard/elevate">← Elevate</Link></header>
    <section className="dashboard-content">
      <div className="eyebrow">ELEVATE · DISCOVER</div>
      <h1>Understand your digital presence.</h1>
      <p className="dashboard-lead">Discover starts with your business profile and prepares the foundation for a real visibility audit. You are signed in through Ekhaya Digital.</p>
      {error && <div className="empty-state"><strong>Profile data is currently unavailable.</strong><p>Check the Elevate profile migration and row-level access before proceeding.</p></div>}
      <div className="dashboard-summary">
        <article><span>BUSINESS</span><strong>{account?.business_name ?? "Not configured"}</strong><small>Profile owned by your Digital account</small></article>
        <article><span>WEBSITE</span><strong>{account?.website_url ?? "No website"}</strong><small>{account?.website_platform ?? "Website optional"}</small></article>
        <article><span>PROFILE</span><strong>{account?.onboarding_status ?? "Not started"}</strong><small>Current profile state</small></article>
      </div>
      <div className="dashboard-section-title"><div><div className="eyebrow">DISCOVERY CHECKLIST</div><h2>Build the audit foundation</h2><p className="dashboard-lead">These are readiness checks, not a fabricated score or automated web audit.</p></div></div>
      <div className="store-list">
        <article className="store-row"><div><strong>Business identity</strong><small>{account?.business_name ? "Business name saved" : "Add your business name in the profile first"}</small></div><span>{account?.business_name ? "Ready" : "Needed"}</span></article>
        <article className="store-row"><div><strong>Website presence</strong><small>{account?.website_url ? "Website URL recorded; ownership and crawlability not verified" : "Optional: add a website to prepare site checks"}</small></div><span>{account?.website_url ? "Recorded" : "Optional"}</span></article>
        <article className="store-row"><div><strong>Search and public profile data</strong><small>Search engine and business profile APIs are not connected yet</small></div><span>Not connected</span></article>
        <article className="store-row"><div><strong>Evidence-based visibility audit</strong><small>Needs a verified crawl/search source and scoring rules before it can report findings</small></div><span>Pending</span></article>
      </div>
      <div className="empty-state"><strong>No invented audit results</strong><p>Discover currently shows profile readiness. Automated site checks, search visibility collection, keyword research and evidence-based scoring will be added only after the data source and audit method are implemented.</p><Link className="text-link" href="/dashboard/elevate#business-profile">← Update business profile</Link></div>
    </section>
  </main>;
}
