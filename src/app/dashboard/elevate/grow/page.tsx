import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function GrowPage() {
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
      <div className="eyebrow">ELEVATE · GROW</div>
      <h1>Build a consistent growth rhythm.</h1>
      <p className="dashboard-lead">Grow is the content and growth planning workspace inside your existing Ekhaya Digital account. This foundation shows what is ready and what still needs implementation.</p>
      {error && <div className="empty-state"><strong>Business profile data unavailable.</strong><p>Check Elevate profile storage and row-level access.</p></div>}
      <div className="dashboard-summary">
        <article><span>BUSINESS</span><strong>{account?.business_name ?? "Not configured"}</strong><small>Current Elevate profile</small></article>
        <article><span>PROFILE</span><strong>{account?.onboarding_status ?? "Not started"}</strong><small>Setup status</small></article>
        <article><span>GROWTH WORKSPACE</span><strong>Planning</strong><small>Publishing channels not connected</small></article>
      </div>
      <div className="dashboard-section-title"><div><div className="eyebrow">GROWTH READINESS</div><h2>Content and channel foundations</h2><p className="dashboard-lead">Prepare a repeatable content workflow before publishing or scheduling anything externally.</p></div></div>
      <div className="store-list">
        <article className="store-row"><div><strong>Business profile and audience</strong><small>{account?.business_name ? "Business identity saved; audience definition still needed" : "Complete Discover profile first"}</small></div><span>{account?.business_name ? "Profile ready" : "Needed"}</span></article>
        <article className="store-row"><div><strong>Content calendar</strong><small>Calendar, draft storage, and workflow statuses are not implemented yet</small></div><span>Pending</span></article>
        <article className="store-row"><div><strong>Content studio</strong><small>Briefs, reusable brand voice, review and approval flow need implementation</small></div><span>Pending</span></article>
        <article className="store-row"><div><strong>Channel publishing</strong><small>Social and website connectors are not configured; publishing must require explicit authorization</small></div><span>Not connected</span></article>
      </div>
      <div className="empty-state"><strong>No pretend publishing</strong><p>This page currently provides growth readiness, not a live content calendar or publishing service. Drafts, schedules, channel metrics, and publication history will only appear after real storage and provider integrations are built.</p><Link className="text-link" href="/dashboard/elevate">← Elevate workspace</Link></div>
    </section>
  </main>;
}
