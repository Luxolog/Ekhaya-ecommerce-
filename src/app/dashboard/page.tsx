import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Ekhaya Digital pilot dashboard: single merchant, Inganathi Driving Academy.
 * This page must not enumerate other tenants or expose platform-wide owner tools.
 */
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
  const inganathiStores = stores.filter((store) => /inganathi/i.test(store.name) || /inganathi/i.test(store.slug));

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-digital-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> digital</span></span></Link>
        <form action="/auth/signout" method="post"><button className="signout-button">Sign out ↗</button></form>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">INGANATHI DRIVING ACADEMY</div>
        <h1>Welcome{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}.</h1>
        <p className="dashboard-lead">Your Inganathi custom website and business workspace, managed in Ekhaya Digital.</p>
        <div className="dashboard-summary">
          <article><span>MERCHANT</span><strong>Inganathi</strong><small>Inganathi Driving Academy</small></article>
          <article><span>WEBSITE</span><strong>Custom-built</strong><small>Existing site and functionality preserved</small></article>
          <article><span>ACCOUNT</span><strong>Signed in</strong><small>{user.email}</small></article>
        </div>
        <div className="dashboard-section-title"><div><div className="eyebrow">YOUR INGANATHI WORKSPACE</div><h2>Website management</h2><p className="dashboard-lead">This dedicated Ekhaya Digital project is for Inganathi only.</p></div></div>
        {inganathiStores.length ? <div className="store-list">{inganathiStores.map((store) => <Link className="store-row" href={`/dashboard/stores/${store.id}`} key={store.id}><div><strong>{store.name}</strong><small>Inganathi website / {store.slug}</small></div><span className={`status-pill status-${store.status}`}>{store.status}</span><span>→</span></Link>)}</div> : <div className="empty-state"><h3>Inganathi custom website</h3><p>Inganathi Driving Academy is the sole merchant for this dedicated project. Its existing custom-built website, data, branding, and functionality remain preserved. The store record can be linked here after confirming the correct Inganathi record; this page will not create a new store or show other merchants.</p></div>}
      </section>
    </main>
  );
}
