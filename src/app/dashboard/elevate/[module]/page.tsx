import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const modules = {
  discover: { title: "Discover", eyebrow: "VISIBILITY & PRESENCE", intro: "Build a clear business profile and understand the foundations customers use to find you.", tasks: ["Complete your business profile", "Add your website or public contact channel", "Review your business details before connecting any external service"] },
  convert: { title: "Convert", eyebrow: "ENQUIRIES & CUSTOMER JOURNEYS", intro: "Prepare the information customers need to move from discovering your business to contacting or buying from you.", tasks: ["Confirm your offer and service information", "Choose the customer enquiry or purchase path", "Connect a verified channel before measuring conversion"] },
  grow: { title: "Grow", eyebrow: "CONTENT & GROWTH ACTIONS", intro: "Plan consistent, useful actions that improve your business presence. Publishing integrations are not enabled until you authorize a channel.", tasks: ["Identify a customer question to answer", "Plan one useful update for your business", "Review and approve content before publishing"] },
  insights: { title: "Insights", eyebrow: "PERFORMANCE & PROGRESS", intro: "Use verified data to understand activity. No estimated traffic, audit scores, or fabricated performance is shown.", tasks: ["Complete your business profile", "Connect an authorized analytics source", "Review reports only after verified data is available"] }
} as const;
type ModuleKey = keyof typeof modules;

export default async function ElevateModulePage({ params, searchParams }: { params: Promise<{ module: string }>; searchParams: Promise<{ store?: string }> }) {
  const { module: key } = await params;
  const { store: requestedStore } = await searchParams;
  if (!(key in modules)) notFound();
  const moduleInfo = modules[key as ModuleKey];
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: owned }, { data: memberships }, { data: account }] = await Promise.all([
    supabase.from("stores").select("id,name,slug").eq("owner_user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("store_members").select("store_id").eq("user_id", user.id),
    (supabase as any).from("elevate_accounts").select("business_name,onboarding_status").eq("user_id", user.id).maybeSingle()
  ]);
  const memberIds = (memberships ?? []).map((m) => m.store_id);
  const { data: memberStores } = memberIds.length
    ? await supabase.from("stores").select("id,name,slug").in("id", memberIds)
    : { data: [] };
  const stores = [...new Map([...(owned ?? []), ...(memberStores ?? [])].map((s) => [s.id, s])).values()];
  const activeStore = requestedStore ? stores.find((s) => s.id === requestedStore) : null;
  // Never accept a store ID as context until it has been resolved against this user's authorized stores.
  if (requestedStore && !activeStore) notFound();

  return <main className="dashboard-shell">
    <header className="dashboard-header">
      <Link className="brand" href="/dashboard"><img className="brand-mark-image" src="/brand/ekhaya-digital-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> digital</span></span></Link>
      <Link className="signout-button" href="/dashboard/elevate">← Elevate workspace</Link>
    </header>
    <section className="dashboard-content">
      <div className="eyebrow">EKHAYA DIGITAL · ELEVATE · {moduleInfo.eyebrow}</div>
      <h1>{moduleInfo.title}</h1>
      <p className="dashboard-lead">{moduleInfo.intro}</p>
      <div className="dashboard-summary">
        <article><span>ACCOUNT</span><strong>{account?.business_name || "Business profile needed"}</strong><small>Signed in as {user.email}</small></article>
        <article><span>CONTEXT</span><strong>{activeStore?.name || "Account-wide"}</strong><small>{activeStore ? "Authorized store context" : "No store selected"}</small></article>
        <article><span>DATA STATUS</span><strong>Setup required</strong><small>Verified data only; no sample metrics</small></article>
      </div>
      <div className="empty-state"><strong>Workspace checklist</strong><ul>{moduleInfo.tasks.map((task) => <li key={task}>{task}</li>)}</ul><p>External integrations, automated audits, publishing and live analytics are not enabled in this module yet. This page does not claim to have performed those actions.</p></div>
      <div className="dashboard-section-title"><div><div className="eyebrow">WORKSPACE CONTEXT</div><h2>Choose a store (optional)</h2><p className="dashboard-lead">Elevate works account-wide without a store. Store context is limited to stores you own or have been assigned to.</p></div></div>
      <div className="store-list">
        <Link className="store-row" href={`/dashboard/elevate/${key}`}><div><strong>Account-wide</strong><small>No store selected</small></div><span>→</span></Link>
        {stores.map((store) => <Link className="store-row" href={`/dashboard/elevate/${key}?store=${encodeURIComponent(store.id)}`} key={store.id}><div><strong>{store.name}</strong><small>Store / {store.slug}</small></div><span>→</span></Link>)}
        {!stores.length && <p>No stores are linked to this account. You can continue using Elevate account-wide.</p>}
      </div>
      <Link className="text-link" href="/dashboard/elevate">← All Elevate workspaces</Link>
    </section>
  </main>;
}
