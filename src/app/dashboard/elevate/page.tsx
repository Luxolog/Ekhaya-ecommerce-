import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ElevateAccountForm from "./elevate-account-form";

type Platform = "not_connected" | "woocommerce" | "shopify" | "wordpress" | "custom" | "other";
export const dynamic = "force-dynamic";

const workspaces = [
  { id: "discover", name: "Discover", label: "Visibility & presence", description: "Build your business profile and identify where customers can find you.", action: "Complete your profile", status: "Profile foundation" },
  { id: "convert", name: "Convert", label: "Turn attention into enquiries", description: "Prepare your offers, customer-facing messages and conversion journey.", action: "Profile needed first", status: "Next workspace gate" },
  { id: "grow", name: "Grow", label: "Content & growth actions", description: "Organise content ideas and practical steps to strengthen your online presence.", action: "Profile needed first", status: "Next workspace gate" },
  { id: "insights", name: "Insights", label: "Performance & progress", description: "Bring verified activity and connected-channel metrics into one view.", action: "Connect data sources", status: "Data connection required" },
];

export default async function ElevateWorkspacePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: account, error }, { data: owned }, { data: memberships }] = await Promise.all([
    (supabase as any).from("elevate_accounts").select("business_name,website_url,website_platform,onboarding_status").eq("user_id", user.id).maybeSingle(),
    supabase.from("stores").select("id,name,slug").eq("owner_user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("store_members").select("store_id").eq("user_id", user.id),
  ]);
  const memberIds = (memberships ?? []).map((m) => m.store_id);
  const { data: memberStores } = memberIds.length
    ? await supabase.from("stores").select("id,name,slug").in("id", memberIds)
    : { data: [] };
  const stores = [...new Map([...(owned ?? []), ...(memberStores ?? [])].map((s) => [s.id, s])).values()];
  const ready = account?.onboarding_status === "ready";

  return <main className="dashboard-shell">
    <header className="dashboard-header">
      <Link className="brand" href="/dashboard"><img className="brand-mark-image" src="/brand/ekhaya-digital-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> digital</span></span></Link>
      <div style={{display:"flex",gap:16,alignItems:"center"}}><Link className="signout-button" href="/dashboard">← Ekhaya workspace</Link><form action="/auth/signout" method="post"><button className="signout-button">Sign out ↗</button></form></div>
    </header>
    <section className="dashboard-content">
      <div className="eyebrow">EKHAYA DIGITAL · ELEVATE WORKSPACE</div>
      <h1>Make your business easier to find.</h1>
      <p className="dashboard-lead">Elevate is your visibility and growth workspace inside Ekhaya Digital. Use the same account, with or without an online store. Your business profile is private to your signed-in account.</p>
      {error && <div className="empty-state"><strong>Elevate profile storage is not ready yet.</strong><p>The account profile migration or access policy needs attention before changes can be saved. Existing Digital store features are unaffected.</p></div>}
      <div className="dashboard-summary">
        <article><span>WORKSPACE</span><strong>Elevate</strong><small>Business visibility & growth</small></article>
        <article><span>BUSINESS</span><strong>{account?.business_name || "Not set up"}</strong><small>{account?.website_url ? account.website_url : "Website optional"}</small></article>
        <article><span>PROFILE STATUS</span><strong>{ready ? "Ready" : "Setup required"}</strong><small>{ready ? "Continue to your workspace" : "Complete the profile to begin"}</small></article>
      </div>
      <div className="dashboard-section-title"><div><div className="eyebrow">YOUR WORKSPACE</div><h2>Discover · Convert · Grow · Insights</h2><p className="dashboard-lead">One connected journey. Each workspace shows its current data readiness; no sample scores or fabricated performance are displayed.</p></div></div>
      <div className="module-grid">
        {workspaces.map((workspace) => <article className="module-card" key={workspace.id} id={workspace.id}>
          <span className="module-tag">{workspace.status}</span><h3>{workspace.name}</h3><strong>{workspace.label}</strong><p>{workspace.description}</p><p>{workspace.action}</p>
          <Link className="text-link" href={`/dashboard/elevate/${workspace.id}`}>Open {workspace.name} →</Link>
        </article>)}
      </div>
      <div className="dashboard-section-title"><div><div className="eyebrow">WORKSPACE CONTEXT</div><h2>Choose your business context</h2><p className="dashboard-lead">Elevate can work account-wide or against a store you own or have been assigned to. Store choices below are resolved from your signed-in account—not from arbitrary IDs.</p></div></div>
      <div className="store-list">
        {workspaces.map((workspace) => <Link className="store-row" href={`/dashboard/elevate/${workspace.id}`} key={workspace.id}><div><strong>Account-wide · {workspace.name}</strong><small>No store selected</small></div><span>→</span></Link>)}
        {stores.map((store) => <div className="store-row" key={store.id}><div><strong>{store.name}</strong><small>Store / {store.slug} · authorized account context</small></div><div style={{display:"flex",gap:10,flexWrap:"wrap"}}>{workspaces.map((workspace) => <Link className="text-link" href={`/dashboard/elevate/${workspace.id}?store=${encodeURIComponent(store.id)}`} key={workspace.id}>{workspace.name} →</Link>)}</div></div>)}
        {!stores.length && <p>No stores are linked to this account. Elevate remains available account-wide.</p>}
      </div>
      <div className="dashboard-section-title" id="business-profile"><div><div className="eyebrow">DISCOVER · FIRST STEP</div><h2>Business profile</h2><p className="dashboard-lead">Tell Elevate about the business you want customers to discover. You do not need to create a store.</p></div></div>
      <ElevateAccountForm initialName={account?.business_name ?? ""} initialUrl={account?.website_url ?? ""} initialPlatform={(account?.website_platform ?? "not_connected") as Platform}/>
      <div className="empty-state" style={{marginTop:28}}><strong>Integrated account, staged module rollout</strong><p>This workspace uses your authenticated Ekhaya Digital account and provides account-wide or authorized store context. Automated visibility audits, lead/conversion workflows, content publishing, connected-channel analytics, shared cross-app sessions and full tenant-isolation E2E acceptance remain under implementation. No external action is claimed as complete without an authorized integration.</p><Link className="text-link" href="/dashboard">← Return to Ekhaya Digital dashboard</Link></div>
    </section>
  </main>;
}