import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const PLATFORM_OWNER_EMAIL = "luxolog@ekhayatech.co.za";
const INGanathi_STORE_ID = "cc665ab4-a67c-4dff-80b6-8855a5549391";

/** Ekhaya Digital dashboard. The platform owner's workspace is scoped to the sole approved pilot merchant. */
export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) redirect("/login");

  const isPlatformOwner = user.email?.toLowerCase() === PLATFORM_OWNER_EMAIL;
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
  const allAccessibleStores = [...storeById.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
  // Keep existing records intact, but expose only Inganathi in the platform owner's current pilot workspace.
  const stores = isPlatformOwner
    ? allAccessibleStores.filter((store) => store.id === INGanathi_STORE_ID)
    : allAccessibleStores;

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-digital-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> digital</span></span></Link>
        <form action="/auth/signout" method="post"><button className="signout-button">Sign out ↗</button></form>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">MERCHANT WORKSPACE</div>
        <h1>Welcome{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}.</h1>
        <p className="dashboard-lead">Manage your business website from Ekhaya Digital.</p>
        <div className="dashboard-section-title">
          <div><div className="eyebrow">YOUR BUSINESS</div><h2>Your website</h2><p className="dashboard-lead">Manage Inganathi Driving Academy’s website, products, orders, branding and domain settings.</p></div>
          {!isPlatformOwner && <Link className="button button-primary" href="/dashboard/stores/new">＋ Create a store</Link>}
        </div>
        {stores.length ? <div className="store-list">{stores.map((store) => <Link className="store-row" href={`/dashboard/stores/${store.id}`} key={store.id}><div><strong>{store.name}</strong><small>Website / ${store.slug}</small></div><span className={`status-pill status-${store.status}`}>{store.status}</span><span>→</span></Link>)}</div> : <div className="empty-state"><h3>No pilot website is linked to this account</h3><p>The Inganathi Driving Academy workspace is the only website configured for the platform owner.</p></div>}
      </section>
    </main>
  );
}