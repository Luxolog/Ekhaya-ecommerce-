import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createDemoStoreAction, setDemoStoreStatusAction } from "./actions";

type DemoStore = {
  store_id: string;
  name: string;
  slug: string;
  store_status: string;
  demo_status: string;
  demo_user_id: string | null;
  created_at: string;
};

export default async function DemoStoresPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data, error }, params] = await Promise.all([
    supabase.rpc("list_demo_stores"),
    searchParams,
  ]);
  if (error?.code === "42501") redirect("/dashboard");
  const stores = (data ?? []) as DemoStore[];

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-hub-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> hub</span></span></Link>
        <Link className="signout-button" href="/dashboard">← Dashboard</Link>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">PLATFORM OWNER WORKSPACE</div>
        <h1>Demo Store Manager.</h1>
        <p className="dashboard-lead">Create isolated, unpublished storefronts to demonstrate Ekhaya Hub to prospective merchants. Demo stores remain owned by your master account.</p>
        {params.error && <div className="form-error" role="alert">{params.error}</div>}
        <div className="dashboard-summary">
          <article><span>DEMO STORES</span><strong>{stores.length}</strong><small>Managed by your master account</small></article>
          <article><span>ACTIVE</span><strong>{stores.filter((s) => s.demo_status === "active").length}</strong><small>Draft storefronts available for setup</small></article>
          <article><span>SUSPENDED</span><strong>{stores.filter((s) => s.demo_status === "suspended").length}</strong><small>Access and storefront disabled</small></article>
        </div>
        <div className="dashboard-section-title"><div><div className="eyebrow">CREATE A SHOWCASE</div><h2>New demo store</h2></div></div>
        <form className="store-form" action={createDemoStoreAction}>
          <label>Business / store name<input name="name" required minLength={2} maxLength={80} placeholder="e.g. Zipho’s Toilet Paper Supply" /></label>
          <label>Store URL<div className="slug-input"><span>hub.ekhayatech.co.za/s/</span><input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" minLength={3} maxLength={50} placeholder="ziphos-toilet-paper-supply" /></div></label>
          <label>Short description <span className="optional-label">OPTIONAL</span><textarea name="description" rows={3} maxLength={300} placeholder="Describe the business and what it sells." /></label>
          <label>Public contact email <span className="optional-label">OPTIONAL</span><input name="support_email" type="email" placeholder="Leave blank until the customer provides one" /></label>
          <button className="button button-primary auth-submit" type="submit">Create unpublished demo store →</button>
          <small className="field-hint">New demos are always created as drafts. No payment settings, real merchant credentials or customer data are copied.</small>
        </form>
        <div className="dashboard-section-title"><div><div className="eyebrow">YOUR SHOWCASE PORTFOLIO</div><h2>Managed demo stores</h2></div></div>
        {stores.length ? <div className="store-list">{stores.map((store) => <article className="store-row" key={store.store_id}>
          <div><strong>{store.name}</strong><small>hub.ekhayatech.co.za/s/{store.slug}</small><small>{store.demo_user_id ? "Merchant access assigned" : "No separate merchant login assigned yet"}</small></div>
          <span className={`status-pill status-${store.demo_status === "active" ? "draft" : "suspended"}`}>{store.demo_status}</span>
          <Link href={`/dashboard/stores/${store.store_id}`}>Manage →</Link>
          <form action={setDemoStoreStatusAction}>
            <input type="hidden" name="store_id" value={store.store_id} />
            <input type="hidden" name="status" value={store.demo_status === "active" ? "suspended" : "active"} />
            <button className="signout-button" type="submit">{store.demo_status === "active" ? "Suspend" : "Reactivate"}</button>
          </form>
        </article>)}</div> : <div className="empty-state"><h3>No demo stores yet.</h3><p>Create your first dedicated showcase store above.</p></div>}
      </section>
    </main>
  );
}
