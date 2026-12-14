import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) redirect("/login");

  const [{ data: profile }, { data: stores }, { data: subscription }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("stores").select("id,name,slug,status,created_at,site_type,industry").eq("owner_user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("store_subscriptions").select("plan_code,status,current_period_end,plan:plans(name)").eq("user_id", user.id).in("status", ["active", "trialing"]).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);

  const planName = (subscription?.plan as { name?: string } | null)?.name ?? subscription?.plan_code?.toUpperCase() ?? "FREE";
  const planStatus = subscription?.status === "trialing"
    ? `Business trial · ends ${subscription.current_period_end ? new Date(subscription.current_period_end).toLocaleDateString("en-ZA") : "date to be confirmed"}`
    : subscription?.status ?? "Free plan · no monthly fee";

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="https://ekhayatech.co.za/"><img className="brand-mark-image" src="/brand/ekhaya-hub-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> hub</span></span></Link>
        <form action="/auth/signout" method="post"><button className="signout-button">Sign out ↗</button></form>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">YOUR BUSINESS WORKSPACE</div>
        <h1>Welcome{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}.</h1>
        <p className="dashboard-lead">This is where your online business comes together.</p>
        <div className="dashboard-summary">
          <article><span>YOUR PLAN</span><strong>{planName}</strong><small>{planStatus}</small></article>
          <article><span>YOUR STORES</span><strong>{stores?.length ?? 0}</strong><small>Stores in your workspace</small></article>
          <article><span>ACCOUNT</span><strong>{user.email_confirmed_at ? "Verified" : "Pending"}</strong><small>{user.email}</small></article>
        </div>
        <div className="dashboard-section-title"><div><div className="eyebrow">YOUR ONLINE PRESENCE</div><h2>Websites and stores you manage</h2></div><div style={{display:"flex",alignItems:"center",gap:12}}><Link className="text-link" href="/dashboard/billing">Manage plan →</Link><Link className="text-link" href="/dashboard/account">Account settings →</Link><Link className="button button-primary" href="/dashboard/stores/new">Create a website or store <span>→</span></Link></div></div>
        {stores?.length ? <div className="store-list">{stores.map((store) => <Link className="store-row" href={`/dashboard/stores/${store.id}`} key={store.id}><div><strong>{store.name}</strong><small>{store.slug} · {((store as typeof store & { site_type?: string }).site_type ?? "store") === "store" ? "Online store" : "Business website"}</small></div><span className={`status-pill status-${store.status}`}>{store.status}</span><span>→</span></Link>)}</div> : <div className="empty-state"><div className="empty-icon">E</div><h3>Your first store starts here.</h3><p>Create your free storefront, add your products and publish when you're ready.</p><Link className="text-link" href="/dashboard/stores/new">Create your website or store →</Link></div>}
      </section>
    </main>
  );
}
