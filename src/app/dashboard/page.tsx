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
  const [{ data: profile }, { data: ownedStores }, { data: memberships }, { data: assignedDemos }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("stores").select("id,name,slug,status,created_at").eq("owner_user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("store_members").select("store_id").eq("user_id", user.id),
    isDemoMerchant ? supabase.rpc("list_demo_stores") : Promise.resolve({ data: [] }),
  ]);
  const memberStoreIds = (memberships ?? []).map((membership) => membership.store_id);
  // Demo/custom-built merchant accounts are assigned to an existing platform store.
  // Include that exact store from the scoped demo-access RPC so login lands in the
  // merchant workspace instead of showing an empty “create your first store” view.
  const assignedStoreIds = isDemoMerchant
    ? ((assignedDemos ?? []) as Array<{ store_id?: string; demo_user_id?: string | null }>).filter((item) => item.demo_user_id === user.id).map((item) => item.store_id).filter((id): id is string => Boolean(id))
    : [];
  const visibleStoreIds = [...new Set([...memberStoreIds, ...assignedStoreIds])];
  const { data: memberStores } = visibleStoreIds.length
    ? await supabase.from("stores").select("id,name,slug,status,created_at").in("id", visibleStoreIds).order("created_at", { ascending: false })
    : { data: [] };
  const storeById = new Map<string, NonNullable<typeof ownedStores>[number]>();
  for (const store of [...(ownedStores ?? []), ...(memberStores ?? [])]) storeById.set(store.id, store);
  const stores = [...storeById.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-digital-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> digital</span></span></Link>
        <form action="/auth/signout" method="post"><button className="signout-button">Sign out ↗</button></form>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">{isDemoMerchant ? "ASSIGNED MERCHANT WORKSPACE" : "MERCHANT WORKSPACE"}</div>
        <h1>Welcome{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}.</h1>
        <p className="dashboard-lead">{isDemoMerchant ? "Your assigned merchant store is connected below. Open it to manage your business catalogue and settings within Ekhaya Digital." : "Manage your Ekhaya Digital stores, products and online business from one workspace."}</p>
        <div className="dashboard-summary">
          <article><span>YOUR STORES</span><strong>{stores.length}</strong><small>Stores connected to your account</small></article>
          <article><span>ACCOUNT</span><strong>Signed in</strong><small>{user.email}</small></article>
          <article><span>PLATFORM</span><strong>Ekhaya Digital</strong><small>One workspace for your stores</small></article>
        </div>
        <div className="dashboard-section-title">
          <div><div className="eyebrow">MERCHANT STORES</div><h2>Your storefronts</h2><p className="dashboard-lead">Open a store to manage its details, products and publishing status.</p></div>
        </div>
        {stores.length > 0 ? (
          <div className="store-list">
            {stores.map((store) => (
              <Link className="store-row" href={`/dashboard/stores/${store.id}`} key={store.id}>
                <div><strong>{store.name}</strong><small>{isDemoMerchant ? "Your assigned merchant / " : "Store / "}{store.slug}</small></div>
                <span className={`status-pill status-${store.status}`}>{store.status}</span>
                <span>→</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state"><h3>No stores yet</h3><p>Your merchant stores will appear here once connected to your account.</p></div>
        )}
      </section>
    </main>
  );
}
