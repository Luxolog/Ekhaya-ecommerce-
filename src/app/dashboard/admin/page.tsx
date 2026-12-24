import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import "./admin.css";

type MerchantStore = { id: string; name: string; slug: string; status: string };
type Merchant = {
  user_id: string;
  full_name: string | null;
  email: string | null;
  created_at: string;
  store_count: number;
  stores: MerchantStore[];
  plan_code: string | null;
  subscription_status: string | null;
  current_period_end: string | null;
};
type Overview = {
  metrics: {
    total_merchants: number;
    total_stores: number;
    published_stores: number;
    suspended_stores: number;
    active_subscriptions: number;
    past_due_subscriptions: number;
  };
  merchants: Merchant[];
  all_stores: Array<MerchantStore & { owner_user_id: string; created_at: string; owner_name: string | null; owner_email: string | null }>;
};

function dateLabel(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-ZA", { dateStyle: "medium" }).format(new Date(value));
}

export default async function PlatformAdminPage() {
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("platform_role")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profile?.platform_role !== "admin") redirect("/dashboard");

  const adminClient = supabase as unknown as {
    rpc: (name: string) => Promise<{ data: Overview | null; error: { message: string } | null }>;
  };
  const { data, error } = await adminClient.rpc("get_platform_admin_overview");

  return (
    <main className="platform-admin">
      <header className="platform-admin-header">
        <Link className="admin-brand" href="/dashboard">
          <img src="/brand/ekhaya-hub-mark.svg" alt="" />
          <span>Ekhaya <b>Hub</b></span>
        </Link>
        <nav>
          <Link href="/dashboard">Merchant workspace</Link>
          <form action="/auth/signout" method="post"><button type="submit">Sign out</button></form>
        </nav>
      </header>

      <section className="admin-content">
        <div className="admin-kicker">EKHAYA TECHNOLOGIES · PLATFORM CONTROL</div>
        <div className="admin-title-row">
          <div>
            <h1>Platform overview</h1>
            <p>Monitor merchants, storefronts and subscription health across Ekhaya Hub.</p>
          </div>
          <span className="admin-access">Administrator access</span>
        </div>

        {error ? (
          <div className="admin-alert" role="alert">
            <strong>Dashboard data could not be loaded.</strong>
            <span>{error.message}</span>
            <small>Confirm that the platform admin overview migration has been applied to the Ekhaya Hub Supabase project.</small>
          </div>
        ) : data ? (
          <>
            <div className="admin-metrics">
              <article><span>MERCHANTS</span><strong>{data.metrics.total_merchants}</strong><small>Registered merchant accounts</small></article>
              <article><span>STOREFRONTS</span><strong>{data.metrics.total_stores}</strong><small>{data.metrics.published_stores} published</small></article>
              <article><span>ACTIVE SUBSCRIPTIONS</span><strong>{data.metrics.active_subscriptions}</strong><small>Current active plan records</small></article>
              <article><span>NEEDS ATTENTION</span><strong>{data.metrics.past_due_subscriptions + data.metrics.suspended_stores}</strong><small>{data.metrics.past_due_subscriptions} past due · {data.metrics.suspended_stores} suspended stores</small></article>
            </div>

            <section className="admin-panel">
              <div className="admin-panel-heading">
                <div><div className="admin-kicker">ACCOUNT DIRECTORY</div><h2>Recent merchants</h2></div>
                <span>Showing up to 50 accounts</span>
              </div>
              {data.merchants.length ? (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>Merchant</th><th>Stores</th><th>Plan</th><th>Subscription</th><th>Period ends</th><th>Support</th></tr></thead>
                    <tbody>
                      {data.merchants.map((merchant) => (
                        <tr key={merchant.user_id}>
                          <td><strong>{merchant.full_name || "Merchant account"}</strong><small>{merchant.email || merchant.user_id}</small></td>
                          <td><strong>{merchant.store_count}</strong>{merchant.stores.length > 0 && <small>{merchant.stores.map((store) => store.name).join(", ")}</small>}</td>
                          <td>{merchant.plan_code ? merchant.plan_code.toUpperCase() : "No plan"}</td>
                          <td><span className={`admin-status status-${merchant.subscription_status || "none"}`}>{merchant.subscription_status || "No subscription"}</span></td>
                          <td>{dateLabel(merchant.current_period_end)}</td>
                          <td>{merchant.stores.map((store) => <Link key={store.id} className="text-link" href={`/dashboard/admin/stores/${store.id}`}>Support: {store.name} →</Link>)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <div className="admin-empty">No merchant accounts have been registered yet.</div>}
            </section>
            <section className="admin-panel" style={{ marginTop: 24 }}>
              <div className="admin-panel-heading">
                <div><div className="admin-kicker">ALL STOREFRONTS</div><h2>Platform store directory</h2></div>
                <span>{data.all_stores.length} stores · includes demo and unassigned stores</span>
              </div>
              {data.all_stores.length ? (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>Store</th><th>Owner / customer</th><th>Status</th><th>Created</th><th>Support</th></tr></thead>
                    <tbody>{data.all_stores.map((store) => (
                      <tr key={store.id}>
                        <td><strong>{store.name}</strong><small>{store.slug} · {store.id}</small></td>
                        <td><strong>{store.owner_name || "No profile assigned"}</strong><small>{store.owner_email || store.owner_user_id || "Unassigned"}</small></td>
                        <td><span className={`admin-status status-${store.status}`}>{store.status}</span></td>
                        <td>{dateLabel(store.created_at)}</td>
                        <td><Link className="text-link" href={`/dashboard/admin/stores/${store.id}`}>Audited support →</Link></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              ) : <div className="admin-empty">No stores found.</div>}
            </section>
            <p className="admin-footnote">Read-only overview. Merchant account changes, store suspension and billing adjustments are not enabled in this release.</p>
          </>
        ) : <div className="admin-empty">No overview data is available.</div>}
      </section>
    </main>
  );
}
