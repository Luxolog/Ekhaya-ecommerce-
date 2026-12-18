import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Ekhaya Digital merchant dashboard: list only stores the signed-in user owns or is a member of. */
export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) redirect("/login");

  const [{ data: profile }, { data: ownedStores }, { data: memberships }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("stores").select("id,name,slug,status,created_at").eq("owner_user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("store_members").select("store_id").eq("user_id", user.id),
  ]);
  const memberStoreIds = (memberships ?? []).map((membership) => membership.store_id);
  const { data: memberStores } = memberStoreIds.length
    ? await supabase.from("stores").select("id,name,slug,status,created_at").in("id", memberStoreIds).order("created_at", { ascending: false })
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
        <div className="eyebrow">MERCHANT WORKSPACE</div>
        <h1>Welcome{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}.</h1>
        <p className="dashboard-lead">Manage your businesses and websites from Ekhaya Digital.</p>
        <div className="dashboard-section-title">
          <div><div className="eyebrow">YOUR BUSINESSES</div><h2>Your stores and websites</h2><p className="dashboard-lead">Each business has its own workspace, products, orders, branding and domain settings.</p></div>
          <Link className="button button-primary" href="/dashboard/stores/new">＋ Create a store</Link>
        </div>
        {stores.length ? <div className="store-list">{stores.map((store) => <Link className="store-row" href={`/dashboard/stores/${store.id}`} key={store.id}><div><strong>{store.name}</strong><small>Website / ${store.slug}</small></div><span className={`status-pill status-${store.status}`}>{store.status}</span><span>→</span></Link>)}</div> : <div className="empty-state"><h3>Create your first business website</h3><p>Set up your merchant workspace, then customise your website, add products and configure your business settings.</p><Link className="button button-primary" href="/dashboard/stores/new">Create your first store →</Link></div>}
      </section>
    </main>
  );
}
