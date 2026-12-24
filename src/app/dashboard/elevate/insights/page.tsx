import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function InsightsPage() {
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
      <div className="eyebrow">ELEVATE · INSIGHTS</div>
      <h1>See progress backed by real data.</h1>
      <p className="dashboard-lead">Insights is the measurement workspace inside Ekhaya Digital. It will show business performance only when verified data sources are connected and access is authorized.</p>
      {error && <div className="empty-state"><strong>Business profile data unavailable.</strong><p>Check Elevate profile storage and row-level access.</p></div>}
      <div className="dashboard-summary">
        <article><span>BUSINESS</span><strong>{account?.business_name ?? "Not configured"}</strong><small>Current Elevate profile</small></article>
        <article><span>PROFILE</span><strong>{account?.onboarding_status ?? "Not started"}</strong><small>Setup status</small></article>
        <article><span>DATA SOURCES</span><strong>0 connected here</strong><small>Metrics are not available yet</small></article>
      </div>
      <div className="dashboard-section-title"><div><div className="eyebrow">INSIGHTS READINESS</div><h2>Measurement and reporting</h2><p className="dashboard-lead">Current readiness status, not a performance report.</p></div></div>
      <div className="store-list">
        <article className="store-row"><div><strong>Ekhaya Digital commerce data</strong><small>Store, order, product and customer metrics require merchant-scoped aggregation and permission checks</small></div><span>Integration needed</span></article>
        <article className="store-row"><div><strong>Website analytics</strong><small>Analytics provider and property authorization are not connected</small></div><span>Not connected</span></article>
        <article className="store-row"><div><strong>Search and visibility metrics</strong><small>Search provider integration and verified query data are not connected</small></div><span>Not connected</span></article>
        <article className="store-row"><div><strong>Reports and trends</strong><small>Historical storage, date ranges, attribution and reporting logic need implementation</small></div><span>Pending</span></article>
      </div>
      <div className="empty-state"><strong>No invented business metrics</strong><p>Traffic, sales, conversion rates, search position, and growth trends will not be displayed until their sources are connected, data is verified, and merchant access boundaries are tested.</p><Link className="text-link" href="/dashboard/elevate">← Elevate workspace</Link></div>
    </section>
  </main>;
}
