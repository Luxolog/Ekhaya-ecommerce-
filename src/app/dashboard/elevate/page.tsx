import Link from "next/link";
import "./elevate.css";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ElevateProfileForm from "./profile-form";
import WebsiteAnalysis from "./website-analysis";
import MerchantPilotChecklist from "./merchant-pilot-checklist";

export default async function ElevatePage() {
  const supabase = (await createClient()) as any;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const { data: stores, error: storesError } = await supabase.from("stores").select("id,name,slug,status").eq("owner_user_id", auth.user.id).order("created_at", { ascending: false });
  if (storesError) return <main className="dashboard-shell"><section className="dashboard-card"><h1>Ekhaya Elevate</h1><p>We couldn’t load your businesses right now. Please refresh and try again.</p><Link href="/dashboard">Back to dashboard</Link></section></main>;

  const storeList = stores ?? [];
  const { data: profiles } = storeList.length ? await supabase.from("elevate_marketing_profiles").select("*").in("store_id", storeList.map((store: { id: string }) => store.id)) : { data: [] };
  const { data: audits } = storeList.length ? await supabase.from("elevate_site_audits").select("id,store_id,website_url,score,created_at,report").eq("owner_user_id", auth.user.id).in("store_id", storeList.map((store: { id: string }) => store.id)).order("created_at", { ascending: false }).limit(30) : { data: [] };
  const { data: proposals } = storeList.length ? await supabase.from("elevate_proposals").select("id,store_id").eq("owner_user_id", auth.user.id).in("store_id", storeList.map((store: { id: string }) => store.id)).limit(100) : { data: [] };
  const profileByStore = new Map<string, { store_id: string; website_url?: string | null; [key: string]: unknown }>((profiles ?? []).map((profile: { store_id: string; website_url?: string | null; [key: string]: unknown }) => [profile.store_id, profile]));
  const auditsByStore = new Map<string, { id: string; website_url: string; score: number; created_at: string; report: any }[]>();
  for (const audit of audits ?? []) { const current = auditsByStore.get(audit.store_id) ?? []; if (current.length <  5) current.push(audit); auditsByStore.set(audit.store_id, current); }

  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href="/dashboard">Ekhaya Digital</Link><nav><Link href="/dashboard">Dashboard</Link><span> / Elevate</span></nav></header>
    <section className="dashboard-content">
      <div className="dashboard-section-heading"><div><p className="eyebrow">MARKETING & BUSINESS GROWTH</p><h1>Ekhaya Elevate</h1><p>One workspace to prepare your business for discovery, create client proposals, and build toward growth.</p></div><span className="status-pill">Unified workspace</span></div>
      <MerchantPilotChecklist storeCount={storeList.length} profileCount={(profiles ?? []).length} auditCount={(audits ?? []).length} proposalCount={(proposals ?? []).length} />
      <div className="elevate-feature-grid">
        <article className="dashboard-card"><span className="elevate-icon">01</span><h2>Elevate Discover</h2><p>Build a clear business profile, check website readiness, and save audit reports to help prepare your online presence for local discovery.</p><a href="#discover-tools">Open Discover tools ↓</a></article>
        <article className="dashboard-card"><span className="elevate-icon">02</span><h2>Elevate Convert</h2><p>Create proposals and quotes, track client responses, issue invoices from accepted proposals, record offline payments, and manage customer account balances.</p><Link className="button-primary" href="/dashboard/elevate/convert">Open Convert →</Link><small>Proposal acceptance, invoice records and manually recorded payments are supported; online payment collection is not connected.</small></article>
        <article className="dashboard-card"><span className="elevate-icon">03</span><h2>Elevate Grow</h2><p>Campaigns, lead generation, and ongoing growth services will be brought into this same workspace as they become available.</p><span className="status-pill">Planned · Not live</span></article>
        <article className="dashboard-card"><span className="elevate-icon">04</span><h2>Elevate Insights</h2><p>A future view for bringing business and marketing performance insights together in one place.</p><span className="status-pill">Planned · Not live</span></article>
      </div>
      {storeList.length === 0 ? <section className="dashboard-card elevate-empty"><h2>Create a store to get started</h2><p>Elevate connects to a business store you own in Ekhaya Digital.</p><Link className="button-primary" href="/dashboard/stores/new">Create your store</Link></section> : <section className="dashboard-card" id="discover-tools"><h2>Elevate Discover · Business profiles & website readiness</h2><p>Manage your starter marketing profile and saved website audits for each business you own.</p>{storeList.map((store: { id: string; name: string; slug: string; status: string }) => <div className="elevate-store" key={store.id}><div><h3>{store.name}</h3><p>/{store.slug} · {store.status}</p></div><WebsiteAnalysis storeId={store.id} initialUrl={profileByStore.get(store.id)?.website_url ?? ""} />{(auditsByStore.get(store.id) ?? []).length > 0 && <section className="elevate-audit-history" aria-label="Saved website audit history"><h3>Recent website audits</h3><p>Your latest reports are saved privately to this business profile.</p><div className="elevate-audit-list">{(auditsByStore.get(store.id) ?? []).map((audit) => <details key={audit.id}><summary><span><strong>{audit.score}/100</strong> · {new URL(audit.website_url).hostname}</span><span>{new Date(audit.created_at).toLocaleString()}</span></summary><p>{audit.report?.summary ?? "Saved website readiness scan."}</p><ul>{(audit.report?.recommendations ?? []).slice(0, 3).map((item: { key: string; title: string; recommendation: string }) => <li key={item.key}><strong>{item.title}:</strong> {item.recommendation}</li>)}</ul><p><a href={audit.website_url} target="_blank" rel="noreferrer">Open audited website ↗</a></p></details>)}</div></section>}<ElevateProfileForm storeId={store.id} storeName={store.name} initial={profileByStore.get(store.id) ?? null} /></div>)}</section>}
      <section className="dashboard-card"><h2>Ask Luxolo</h2><p>Get guidance on Ekhaya services and practical next steps. Luxolo uses public information and cannot access your private account records.</p><Link className="button-primary" href="/luxolo">Open Ask Luxolo →</Link></section><p className="elevate-disclaimer">Discover tools help prepare your business profile and assess website readiness. They do not create or verify a Google listing, publish campaigns, or guarantee search placement. Convert supports proposal tracking, invoice records and manual payment tracking; online payment collection is not connected. Grow and Insights are not live yet.</p>
    </section>
  </main>;
}
