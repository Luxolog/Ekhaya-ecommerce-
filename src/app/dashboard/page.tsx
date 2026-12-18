import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) redirect("/login");

  const isDemoMerchant = user.app_metadata?.account_type === "demo_merchant";
  const isPlatformOwner = user.email?.toLowerCase() === "luxolog@ekhayatech.co.za" && Boolean(user.email_confirmed_at);
  const storeQuery = supabase.from("stores").select("id,name,slug,status,created_at").order("created_at", { ascending: false });
  const scopedStoreQuery = isPlatformOwner ? storeQuery : storeQuery.eq("owner_user_id", user.id);
  const [{ data: profile }, { data: ownedStores }, { data: memberships }, { data: subscription }, { error: demoAccessError }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    scopedStoreQuery,
    supabase.from("store_members").select("store_id").eq("user_id", user.id),
    supabase.from("store_subscriptions").select("plan_code,status,current_period_end,plan:plans(name)").eq("user_id", user.id).in("status", ["active", "trialing"]).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.rpc("list_demo_stores"),
  ]);

  const memberStoreIds = (memberships ?? []).map((membership) => membership.store_id);
  const { data: memberStores } = memberStoreIds.length
    ? await supabase.from("stores").select("id,name,slug,status,created_at").in("id", memberStoreIds).order("created_at", { ascending: false })
    : { data: [] };
  const storeById = new Map<string, NonNullable<typeof ownedStores>[number]>();
  for (const store of [...(ownedStores ?? []), ...(memberStores ?? [])]) storeById.set(store.id, store);
  const stores = [...storeById.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));

  const planName = isDemoMerchant ? "DEMO ACCESS" : isPlatformOwner ? "PLATFORM OWNER" : (subscription?.plan as { name?: string } | null)?.name ?? subscription?.plan_code?.toUpperCase() ?? "FREE";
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
        <div className="eyebrow">{isDemoMerchant ? "PRIVATE MERCHANT EVALUATION" : isPlatformOwner ? "EKHAYA PLATFORM OWNER" : "YOUR BUSINESS WORKSPACE"}</div>
        <h1>Welcome{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}.</h1>
        <p className="dashboard-lead">{isDemoMerchant ? "Explore your prepared store, update your catalogue and test the merchant workspace. Your store remains private while you evaluate Ekhaya Digital." : isPlatformOwner ? "Central oversight of merchant stores and platform workspaces." : "This is where your online business comes together."}</p>
        {isDemoMerchant && <div className="empty-state"><strong>Evaluation access only</strong><p>You can manage the demo store assigned to your username. Ekhaya retains platform ownership and publishing control until you decide to take ownership.</p></div>}
        <div className="dashboard-summary">
          <article><span>{isDemoMerchant ? "ACCESS TYPE" : isPlatformOwner ? "PLATFORM ACCESS" : "YOUR PLAN"}</span><strong>{planName}</strong><small>{planStatus}</small></article>
          <article><span>{isPlatformOwner ? "TOTAL STORES" : "YOUR STORES"}</span><strong>{stores.length}</strong><small>{isPlatformOwner ? `${stores.filter((store) => store.status === "published").length} published · ${stores.filter((store) => store.status !== "published").length} unpublished/draft` : "Stores in your workspace"}</small></article>
          <article><span>ACCOUNT</span><strong>{isDemoMerchant ? "Demo" : "Verified"}</strong><small>{isDemoMerchant ? "Private evaluation account" : user.email}</small></article>
        </div>
        {isPlatformOwner && !demoAccessError && <div className="dashboard-section-title"><div><div className="eyebrow">PLATFORM OWNER TOOLS</div><h2>Demo storefronts</h2><p className="dashboard-lead">Manage isolated showcase stores for prospective merchants.</p></div><Link className="button button-primary" href="/dashboard/demo-stores">Open Demo Store Manager →</Link></div>}
        <div className="dashboard-section-title"><div><div className="eyebrow">{isDemoMerchant ? "YOUR DEMO STORE" : isPlatformOwner ? "ALL MERCHANT STORES" : "YOUR STOREFRONTS"}</div><h2>{isDemoMerchant ? "Store workspace" : isPlatformOwner ? "Platform store directory" : "Stores you manage"}</h2></div>{!isDemoMerchant && !isPlatformOwner && <Link className="button button-primary" href="/dashboard/stores/new">Create a store <span>→</span></Link>}</div>
        {stores.length ? <div className="store-list">{stores.map((store) => <Link className="store-row" href={`/dashboard/stores/${store.id}`} key={store.id}><div><strong>{store.name}</strong><small>ekhaya store / {store.slug}</small></div><span className={`status-pill status-${store.status}`}>{store.status}</span><span>→</span></Link>)}</div> : <div className="empty-state"><div className="empty-icon">E</div><h3>{isDemoMerchant ? "Your demo workspace is not assigned yet." : isPlatformOwner ? "No merchant stores are visible yet." : "Your first store starts here."}</h3><p>{isDemoMerchant ? "Please contact the Ekhaya platform owner to confirm your demo access." : isPlatformOwner ? "The central owner directory will list merchant stores once owner access is enabled in the database." : "Create your free storefront, add your products and publish when you're ready."}</p>{!isDemoMerchant && !isPlatformOwner && <Link className="text-link" href="/dashboard/stores/new">Create your store →</Link>}</div>}
      </section>
    </main>
  );
}
