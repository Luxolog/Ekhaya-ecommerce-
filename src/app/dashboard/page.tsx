import Link from "next/link";

// This is an authenticated, cookie-dependent page. Do not prerender it during
// the build: Supabase credentials belong to the runtime environment.
export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) redirect("/login");

  const isDemoMerchant = user.app_metadata?.account_type === "demo_merchant";
  const platformAdmins = (process.env.EKHAYA_PLATFORM_ADMIN_EMAILS ?? "").split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
  const isPlatformAdmin = Boolean(user.email && platformAdmins.includes(user.email.trim().toLowerCase()));
  const [{ data: profile }, { data: ownedStores }, { data: memberships }, { data: subscription }, { data: assignedDemos, error: demoAccessError }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("stores").select("id,name,slug,status,created_at").eq("owner_user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("store_members").select("store_id").eq("user_id", user.id),
    supabase.from("store_subscriptions").select("plan_code,status,current_period_end,plan:plans(name)").eq("user_id", user.id).in("status", ["active", "trialing"]).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.rpc("list_demo_stores"),
  ]);

  const memberStoreIds = (memberships ?? []).map((membership) => membership.store_id);
  // Assigned demo merchants may not be store owners or regular store_members.
  // Resolve their store through the platform's scoped demo assignment RPC.
  const assignedStoreIds = isDemoMerchant
    ? ((assignedDemos ?? []) as Array<{ store_id?: string; demo_user_id?: string | null; demo_status?: string }>).filter((item) => item.demo_user_id === user.id && item.demo_status === "active").map((item) => item.store_id).filter((id): id is string => Boolean(id))
    : [];
  const visibleStoreIds = [...new Set([...memberStoreIds, ...assignedStoreIds])];
  const { data: memberStores } = visibleStoreIds.length
    ? await supabase.from("stores").select("id,name,slug,status,created_at").in("id", visibleStoreIds).order("created_at", { ascending: false })
    : { data: [] };
  const storeById = new Map<string, NonNullable<typeof ownedStores>[number]>();
  for (const store of [...(ownedStores ?? []), ...(memberStores ?? [])]) storeById.set(store.id, store);
  const stores = [...storeById.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));

  const planName = isDemoMerchant ? "DEMO ACCESS" : (subscription?.plan as { name?: string } | null)?.name ?? subscription?.plan_code?.toUpperCase() ?? "FREE";
  const planStatus = isDemoMerchant
    ? "Private evaluation workspace · no public store"
    : subscription?.status === "trialing"
      ? `Business trial · ends ${subscription.current_period_end ? new Date(subscription.current_period_end).toLocaleDateString("en-ZA") : "date to be confirmed"}`
      : subscription?.status ?? "Free plan · no monthly fee";

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-digital-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> digital</span></span></Link>
        <form action="/auth/signout" method="post"><button className="signout-button">Sign out ↗</button></form>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">{isDemoMerchant ? "PRIVATE MERCHANT EVALUATION" : "YOUR BUSINESS WORKSPACE"}</div>
        <h1>Welcome{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}.</h1>
        <p className="dashboard-lead">{isDemoMerchant ? "Explore your prepared store, update your catalogue and test the merchant workspace. Your store remains private while you evaluate Ekhaya Digital." : "This is where your online business comes together."}</p>
        {isDemoMerchant && <div className="empty-state"><strong>Evaluation access only</strong><p>You can manage the demo store assigned to your username. Ekhaya retains platform ownership and publishing control until you decide to take ownership.</p></div>}
        <div className="dashboard-summary">
          <article><span>{isDemoMerchant ? "ACCESS TYPE" : "YOUR PLAN"}</span><strong>{planName}</strong><small>{planStatus}</small></article>
          <article><span>YOUR STORES</span><strong>{stores.length}</strong><small>Stores in your workspace</small></article>
          <article><span>ACCOUNT</span><strong>{isDemoMerchant ? "Demo" : "Verified"}</strong><small>{isDemoMerchant ? "Private evaluation account" : user.email}</small></article>
        </div>
        {isPlatformAdmin && <div className="dashboard-section-title"><div><div className="eyebrow">CUSTOM-BUILT STORES</div><h2>Merchant accounts</h2><p className="dashboard-lead">Assign a secure merchant login to a store Ekhaya built for them.</p></div><Link className="button button-primary" href="/dashboard/merchant-access">Create merchant access →</Link></div>}
        {!isDemoMerchant && !demoAccessError && <div className="dashboard-section-title"><div><div className="eyebrow">PLATFORM OWNER TOOLS</div><h2>Demo storefronts</h2><p className="dashboard-lead">Manage isolated showcase stores for prospective merchants.</p></div><Link className="button button-primary" href="/dashboard/demo-stores">Open Demo Store Manager →</Link></div>}
        <section className="merchant-elevate-section"><div className="dashboard-section-title"><div><div className="eyebrow">BUILT INTO YOUR MERCHANT WORKSPACE</div><h2>Elevate · Business visibility & growth</h2><p className="dashboard-lead">Discover, Convert, Grow and Insights are available from this dashboard using your existing Ekhaya Digital account—no separate sign-in or app.</p></div><Link className="button button-primary" href="/dashboard/elevate#business-profile">Set up business profile →</Link></div><div className="elevate-module-grid dashboard-elevate-grid">{[{id:"discover",number:"01",name:"Discover",title:"Get found by the right customers",desc:"Set up your business identity and visibility foundation.",cta:"Open Discover"},{id:"convert",number:"02",name:"Convert",title:"Turn interest into enquiries",desc:"Prepare your offer and customer journey.",cta:"Open Convert"},{id:"grow",number:"03",name:"Grow",title:"Create a steady growth rhythm",desc:"Organise content ideas and growth actions.",cta:"Open Grow"},{id:"insights",number:"04",name:"Insights",title:"Measure what is really working",desc:"Review verified activity and connected-channel metrics.",cta:"Open Insights"}].map(item=><article className="elevate-module-card" key={item.id}><div className="elevate-module-top"><span>{item.number}</span><span className="elevate-status">{item.id==="discover"?"Profile setup":item.id==="insights"?"Connect data":"Workspace"}</span></div><h3>{item.name}</h3><strong>{item.title}</strong><p>{item.desc}</p><Link className="elevate-module-link" href={item.id==="discover"?"/dashboard/elevate/discover":`/dashboard/elevate/${item.id}`}>{item.cta}<span>→</span></Link></article>)}</div></section>
        <div className="dashboard-section-title"><div><div className="eyebrow">{isDemoMerchant ? "YOUR DEMO STORE" : "YOUR STOREFRONTS"}</div><h2>{isDemoMerchant ? "Store workspace" : "Stores you manage"}</h2></div>{!isDemoMerchant && <Link className="button button-primary" href="/dashboard/stores/new">Create a store <span>→</span></Link>}</div>
        {stores.length ? <div className="store-list">{stores.map((store) => <Link className="store-row" href={`/dashboard/stores/${store.id}`} key={store.id}><div><strong>{store.name}</strong><small>ekhaya store / {store.slug}</small></div><span className={`status-pill status-${store.status}`}>{store.status}</span><span>→</span></Link>)}</div> : <div className="empty-state"><div className="empty-icon">E</div><h3>{isDemoMerchant ? "Your demo workspace is not assigned yet." : "Your first store starts here."}</h3><p>{isDemoMerchant ? "Please contact the Ekhaya platform owner to confirm your demo access." : "Create your free storefront, add your products and publish when you're ready."}</p>{!isDemoMerchant && <Link className="text-link" href="/dashboard/stores/new">Create your store →</Link>}</div>}
      </section>
    </main>
  );
}


.merchant-elevate-section{margin:55px 0 65px;padding:30px;background:#f3f8fc;border:1px solid #dce7f0;border-radius:16px}.merchant-elevate-section .dashboard-section-title{margin-top:0}.dashboard-elevate-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}.dashboard-elevate-grid .elevate-module-card{min-height:250px;padding:20px}.dashboard-elevate-grid .elevate-module-card h3{font-size:26px}@media(max-width:1000px){.dashboard-elevate-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){.merchant-elevate-section{padding:18px;margin:35px 0}.dashboard-elevate-grid{grid-template-columns:1fr}}
