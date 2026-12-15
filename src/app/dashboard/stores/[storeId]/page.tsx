import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PublishStoreButton from "./publish-store-button";
import { createDemoPreviewAction, revokeDemoPreviewAction } from "@/app/dashboard/demo-stores/actions";

export default async function StoreOverviewPage({ params, searchParams }: { params: Promise<{ storeId: string }>; searchParams: Promise<{ preview?: string; notice?: string }> }) {
  const { storeId } = await params;
  const { preview, notice } = await searchParams;
  const supabase = await createClient();
  const analyticsDb = supabase as any;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const isDemoMerchant = user.app_metadata?.account_type === "demo_merchant";
  const { data: store } = await supabase.from("stores").select("*").eq("id", storeId).maybeSingle();
  if (!store) notFound();
  const [{ count: productCount }, { count: orderCount }, { count: customerCount }, { data: domains }, { data: subscription }, { data: plan }, { data: analyticsProperty }] = await Promise.all([
    supabase.from("products").select("id", { count: "exact", head: true }).eq("store_id", storeId),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("store_id", storeId),
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("store_id", storeId),
    supabase.from("store_domains").select("domain,verification_status,is_primary").eq("store_id", storeId),
    supabase.from("store_subscriptions").select("plan_code,status").eq("user_id", store.owner_user_id).in("status", ["active", "trialing"]).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("plans").select("name,max_products").eq("code", "free").maybeSingle(),
    analyticsDb.from("analytics_properties").select("id,tracking_status").eq("store_id", storeId).eq("property_kind", "hub_store").maybeSingle(),
  ]);
  const { count: storeVisitCount } = analyticsProperty?.tracking_status === "active"
    ? await analyticsDb.from("website_analytics_events").select("id", { count: "exact", head: true }).eq("property_id", analyticsProperty.id).eq("event_type", "page_view")
    : { count: null };
  const planCode = subscription?.plan_code ?? "free";
  const { data: currentPlan } = planCode === "free" ? { data: plan } : await supabase.from("plans").select("name,max_products").eq("code", planCode).maybeSingle();
  const maxProducts = currentPlan?.max_products ?? 5;
  const products = productCount ?? 0;
  const productPercent = Math.min(100, Math.round((products / Math.max(1, maxProducts)) * 100));
  const { data: revenueStatusRows } = await analyticsDb.rpc("get_my_plan_revenue_status");
  const revenueStatus = (revenueStatusRows?.[0] ?? null) as { revenue_limit_zar: number | null; average_monthly_revenue_zar: number; upgrade_required: boolean; grace_ends_at: string | null } | null;
  const { data: managedDemos } = isDemoMerchant ? { data: [] } : await supabase.rpc("list_demo_stores");
  const canManageDemoPreview = !isDemoMerchant && (managedDemos ?? []).some((item: { store_id: string; demo_status: string }) => item.store_id === store.id && item.demo_status === "active");
  const storeUrl = `/s/${store.slug}`;
  const nav = [
    { label: "Dashboard", href: `/dashboard/stores/${storeId}`, icon: "⌂", active: true },
    { label: "Store Profile", href: `/dashboard/stores/${storeId}/settings/profile`, icon: "♙" },
    { label: "Design & Theme", href: `/dashboard/stores/${storeId}/design`, icon: "✎" },
    { label: "Domain", href: `/dashboard/stores/${storeId}/settings/domain`, icon: "◎" },
    { label: "Business Details", href: `/dashboard/stores/${storeId}/settings/profile`, icon: "▣" },
    { label: "Products", href: `/dashboard/stores/${storeId}/products`, icon: "◇" },
    { label: "Orders", href: `/dashboard/stores/${storeId}/orders`, icon: "🛒" },
    { label: "Customers", href: `/dashboard/stores/${storeId}/customers`, icon: "♧" },
    { label: "Analytics", href: `/dashboard/stores/${storeId}/analytics`, icon: "▥" },
    { label: "Payments", href: `/dashboard/stores/${storeId}/settings/payments`, icon: "▤" },
    { label: "Delivery & Fulfilment", href: `/dashboard/stores/${storeId}/settings/shipping`, icon: "⇢" },
    { label: "SEO (Search Engine)", href: `/dashboard/stores/${storeId}/settings/seo`, icon: "⌕" },
    { label: "Email Notifications", href: `/dashboard/stores/${storeId}/settings/email`, icon: "✉" },
  ];
  const cards = [
    { title: "Store Profile & Logo", desc: "Add your store logo, brand identity and storefront details.", href: `/dashboard/stores/${storeId}/settings/profile#store-logo`, icon: "♙", tone: "blue" },
    { title: "Business Details", desc: "Manage customer email, phone, WhatsApp, business address and collection information.", href: `/dashboard/stores/${storeId}/settings/profile#business-details`, icon: "▣", tone: "purple" },
    { title: "Design & Theme", desc: "Choose a theme and customise your store look and feel.", href: `/dashboard/stores/${storeId}/design`, icon: "◉", tone: "green" },
    { title: "Products", desc: "Add, edit and manage your products and inventory.", href: `/dashboard/stores/${storeId}/products`, icon: "◇", tone: "gold" },
    { title: "Orders", desc: "View and manage customer orders.", href: `/dashboard/stores/${storeId}/orders`, icon: "🛒", tone: "green" },
    { title: "Customers", desc: "View customer contacts and order relationships.", href: `/dashboard/stores/${storeId}/customers`, icon: "♧", tone: "purple" },
    { title: "Analytics", desc: "Review store visitors and page views when tracking is enabled.", href: `/dashboard/stores/${storeId}/analytics`, icon: "▥", tone: "gold" },
    { title: "Payments", desc: "Connect PayFast, Paystack or use EFT where available.", href: `/dashboard/stores/${storeId}/settings/payments`, icon: "▤", tone: "blue" },
    { title: "Delivery & Fulfilment", desc: "Set delivery fees, collection options and fulfilment notes.", href: `/dashboard/stores/${storeId}/settings/shipping`, icon: "⇢", tone: "blue" },
    { title: "SEO (Search Engine)", desc: "Manage search titles, descriptions and social sharing details.", href: `/dashboard/stores/${storeId}/settings/seo`, icon: "⌕", tone: "pink" },
    { title: "Email Notifications", desc: "Configure branded order emails for your store.", href: `/dashboard/stores/${storeId}/settings/email`, icon: "✉", tone: "gold" },
    { title: "Domain", desc: "Connect a custom domain and verify ownership.", href: `/dashboard/stores/${storeId}/settings/domain`, icon: "◎", tone: "blue" },
  ];
  return (
    <main className="hub-admin">
      <aside className="hub-sidebar">
        <Link href="/dashboard" className="hub-side-brand"><span className="hub-brand-icon">♧</span><span><b>Ekhaya Hub</b><small>by Ekhaya Technologies</small></span></Link>
        <nav className="hub-side-nav" aria-label="Store management">
          {nav.map((item) => <Link key={item.label} href={item.href} className={item.active ? "hub-nav-link active" : "hub-nav-link"}><span className="hub-nav-icon">{item.icon}</span>{item.label}</Link>)}
        </nav>
        <Link className="hub-side-store" href={storeUrl} target="_blank">View My Store ↗</Link>
      </aside>
      <section className="hub-main">
        <header className="hub-topbar">
          <div className="hub-store-picker"><span>My Store:</span><strong>▣ {store.name}</strong><span className={store.status === "published" ? "hub-published" : "hub-draft"}>{store.status === "published" ? "Published" : "Draft"}</span></div>
          <div className="hub-top-actions">
            <Link className="hub-preview" href={`/dashboard/stores/${storeId}/preview`} target="_blank">◉ Preview before publishing</Link>
            <Link className="hub-visit" href={storeUrl} target="_blank">Visit Store ↗</Link>
            <span className="hub-avatar">{(user.email ?? "U").slice(0, 1).toUpperCase()}</span>
            <span className="hub-user-name">{user.email}<small>Store Owner</small></span>
            <Link href="/dashboard" className="hub-account-link" aria-label="All stores">⌄</Link>
          </div>
        </header>
        <div className="hub-dashboard-content">
          <div className="hub-page-heading">
            <div><h1>Store Dashboard</h1><p>Manage your online store, products, orders and grow your business.</p><div className="hub-top-actions"><Link className="hub-preview" href={`/dashboard/stores/${storeId}/settings/profile#store-logo`}>Store Profile & Logo</Link><Link className="hub-preview" href={`/dashboard/stores/${storeId}/settings/profile#business-details`}>Business Details</Link><Link className="hub-preview" href={`/dashboard/stores/${storeId}/settings/payments`}>Set up payments</Link><Link className="hub-preview" href={`/dashboard/stores/${storeId}/products`}>Manage products</Link></div></div>
            {!isDemoMerchant && <PublishStoreButton storeId={store.id} status={store.status} />}
          </div>
          {notice && <p className="field-hint" role="status">{notice}</p>}
          {isDemoMerchant && <div className="hub-notice"><b>Private evaluation workspace</b><p>Your store remains private while you evaluate Ekhaya Hub. Publishing and ownership transfer remain under Ekhaya platform control.</p></div>}
          {revenueStatus?.revenue_limit_zar !== null && revenueStatus?.revenue_limit_zar !== undefined && Number(revenueStatus.average_monthly_revenue_zar) > Number(revenueStatus.revenue_limit_zar) && <section className="hub-notice" role="status"><b>{revenueStatus.upgrade_required ? "Plan upgrade required to accept new orders" : "Your store is above its plan revenue threshold"}</b><p>Your rolling three-month average is R{Number(revenueStatus.average_monthly_revenue_zar).toLocaleString("en-ZA")} per month, above the R{Number(revenueStatus.revenue_limit_zar).toLocaleString("en-ZA")} limit for your {currentPlan?.name ?? "current"} plan. {revenueStatus.upgrade_required ? "New orders are paused until you upgrade." : "Please upgrade within the seven-day grace period ending " + (revenueStatus.grace_ends_at ? new Date(revenueStatus.grace_ends_at).toLocaleDateString("en-ZA") : "date to be confirmed") + "."}</p><Link href="/#pricing">View upgrade plans →</Link></section>}
          <div className="hub-dashboard-grid">
            <div className="hub-left-column">
              <div className="hub-stat-grid">
                <article className="hub-stat-card"><span className="hub-stat-icon blue">▣</span><small>Products</small><strong>{products} / {maxProducts}</strong><div className="hub-progress-track"><i style={{ width: `${productPercent}%` }} /></div></article>
                <article className="hub-stat-card"><span className="hub-stat-icon green">🛒</span><small>Orders</small><strong>{orderCount ?? 0}</strong><em>All time</em></article>
                <article className="hub-stat-card"><span className="hub-stat-icon purple">♙</span><small>Customers</small><strong>{customerCount ?? 0}</strong><em>Saved store customers</em></article>
                <article className="hub-stat-card"><span className="hub-stat-icon gold">▥</span><small>Store Visits</small><strong>{storeVisitCount ?? "—"}</strong><em>{analyticsProperty?.tracking_status === "active" ? "Recorded page views" : "Analytics consent/tracking not active"}</em></article>
              </div>
              <section className="hub-manage-section"><h2>Manage Your Store</h2><div className="hub-feature-grid">{cards.map((card) => <Link className="hub-feature-card" href={card.href} key={card.title}><span className={`hub-feature-icon ${card.tone}`}>{card.icon}</span><span className="hub-feature-copy"><b>{card.title}</b><small>{card.desc}</small></span><span className="hub-feature-arrow">›</span></Link>)}</div></section>
              {canManageDemoPreview && <section className="hub-demo-tools"><b>Private sales preview</b><p>Create a private link for a prospective merchant. It expires after seven days.</p><div className="hub-demo-actions"><form action={createDemoPreviewAction}><input type="hidden" name="store_id" value={store.id}/><button className="button button-primary" type="submit">Generate private preview →</button></form><form action={revokeDemoPreviewAction}><input type="hidden" name="store_id" value={store.id}/><button className="button button-secondary" type="submit">Revoke preview links</button></form></div>{preview && <p>Preview link: <Link href={`/preview/${preview}`} target="_blank">Open private preview ↗</Link></p>}</section>}
            </div>
            <aside className="hub-right-column">
              <section className="hub-plan-card"><div className="hub-plan-heading"><span>♕</span><div><b>Current Plan: {currentPlan?.name ?? "Free"}</b><small>{maxProducts} product allowance · plan features</small></div><Link href="/#pricing">Manage Plan</Link></div><Link href="/#pricing" className="hub-upgrade-button">♕ Upgrade Plan <span>→</span></Link></section>
              <section className="hub-setup-card"><div className="hub-setup-heading"><b>Store Setup Progress</b><strong>Review checklist</strong></div><div className="hub-setup-list"><span className="done">✓</span><span>Store created</span><span className={store.logo_url ? "done" : "pending"}>{store.logo_url ? "✓" : "○"}</span><span>Upload store logo</span><span className={products > 0 ? "done" : "pending"}>{products > 0 ? "✓" : "○"}</span><span>Add products ({products} / {maxProducts})</span><span className={store.status === "published" ? "done" : "pending"}>{store.status === "published" ? "✓" : "○"}</span><span>Publish your store</span><span className={domains?.length ? "done" : "pending"}>{domains?.length ? "✓" : "○"}</span><span>Connect a custom domain (optional)</span></div><p className="hub-setup-footnote">Payment setup and delivery settings can be completed from the cards on this page.</p></section>
              <section className="hub-help-card"><b>ⓘ &nbsp; Need Help?</b><p>Get guidance on setting up your store, payments, shipping and more.</p><Link href="/#help">Visit Help Centre ↗</Link></section>
              <section className="hub-domain-summary"><b>Your store address</b><p>{domains?.find((domain) => domain.is_primary)?.domain ?? `hub.ekhayatech.co.za/s/${store.slug}`}</p><small>{domains?.some((domain) => domain.verification_status === "verified") ? "Domain verified" : "Custom domain not verified"}</small></section>
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}
