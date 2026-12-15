import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createDemoStoreAction, createDemoUsernameAction, setDemoStoreStatusAction } from "./actions";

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
  searchParams: Promise<{ error?: string; success?: string }>;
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
        <p className="dashboard-lead">Create unpublished showcase stores and temporary username logins. Merchants claim ownership only after adding and verifying their own email. Your platform administrator access remains.</p>
        {params.error && <div className="form-error" role="alert">{params.error}</div>}
        {params.success && <div className="empty-state" role="status">{params.success}</div>}
        <div className="dashboard-summary">
          <article><span>DEMO STORES</span><strong>{stores.length}</strong><small>Managed from your platform account</small></article>
          <article><span>ACTIVE</span><strong>{stores.filter((s) => s.demo_status === "active").length}</strong><small>Available for setup and review</small></article>
          <article><span>SUSPENDED</span><strong>{stores.filter((s) => s.demo_status === "suspended").length}</strong><small>Disabled showcase stores</small></article>
        </div>
        {user.email?.toLowerCase() === "luxolog@ekhayatech.co.za" && <section className="store-settings-grid" style={{ marginBottom: 28 }}>
          <article>
            <div className="eyebrow">ACTIVE PILOT · OWNER-MANAGED</div>
            <h2>Premium Touch Cleaners</h2>
            <p>East London · Includes the separate Black Race Sneaker Wash service brand. This existing Hub store is managed as a pilot and is intentionally not registered as a transferable demo-store account.</p>
            <div className="store-publish-row">
              <Link className="button button-primary" href="/dashboard/stores/615f3b33-49b6-49bd-b2e1-30bf76a2d9c1">Manage Premium Touch →</Link>
              <Link className="button button-outline" href="/showcase/premium-touch" target="_blank">Open customer preview ↗</Link>
            </div>
            <small className="field-hint">Store remains unpublished. Online booking calendar and customer booking acceptance are not active until the final storefront activation.</small>
          </article>
        </section>}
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
          <div><strong>{store.name}</strong><small>hub.ekhayatech.co.za/s/{store.slug}</small><small>{store.demo_user_id ? "Temporary username account created" : "No demo login created yet"}</small></div>
          <span className={`status-pill status-${store.demo_status === "active" ? "draft" : "suspended"}`}>{store.demo_status}</span>
          <Link href={`/dashboard/stores/${store.store_id}`}>Manage →</Link>
          {!store.demo_user_id && store.demo_status === "active" && <form className="store-form" action={createDemoUsernameAction}>
            <input type="hidden" name="store_id" value={store.store_id} />
            <label>Demo username<input name="username" required minLength={3} maxLength={30} pattern="[a-z0-9][a-z0-9._-]{2,29}" placeholder="e.g. zipho" autoComplete="off" /></label>
            <label>Temporary password<input name="temporary_password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" placeholder="Create a strong temporary password" /></label>
            <button className="button button-primary" type="submit">Create demo login →</button>
            <small className="field-hint">Keep the password private and share it directly with the prospect. It is not saved in the demo manager.</small>
          </form>}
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
