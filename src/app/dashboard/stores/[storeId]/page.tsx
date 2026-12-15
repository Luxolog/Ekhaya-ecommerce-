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
  const steps = [
    { number: "01", title: "Set up your store", description: "Add your store name, logo and business contact details.", href: `/dashboard/stores/${storeId}/settings/profile#store-logo`, action: "Set up store details", complete: Boolean(store.logo_url) },
    { number: "02", title: "Choose how it looks", description: "Pick a design and make the storefront feel like your brand.", href: `/dashboard/stores/${storeId}/design`, action: "Choose a store design", complete: Boolean((store.settings as { storefront?: { themeId?: string } } | null)?.storefront?.themeId) },
    { number: "03", title: "Add your products", description: "Add the products customers will browse and buy.", href: `/dashboard/stores/${storeId}/products`, action: `Manage products (${products}/${maxProducts})`, complete: products > 0 },
    { number: "04", title: "Set up payments and delivery", description: "Choose how customers pay and how they receive their orders.", href: `/dashboard/stores/${storeId}/settings/payments`, action: "Set up payments and delivery", complete: false },
    { number: "05", title: "Preview and publish", description: "Check your store carefully, then publish when you are ready.", href: `/dashboard/stores/${storeId}/preview`, action: "Preview my store", complete: store.status === "published" },
  ];
  const completedSteps = steps.filter((step) => step.complete).length;
  const nextStep = steps.find((step) => !step.complete);
  const nav = [
    { label: "Overview", href: `/dashboard/stores/${storeId}`, icon: "⌂", active: true },
    { label: "Store setup", href: `/dashboard/stores/${storeId}/settings/profile`, icon: "✓" },
    { label: "Products", href: `/dashboard/stores/${storeId}/products`, icon: "◇" },
    { label: "Orders", href: `/dashboard/stores/${storeId}/orders`, icon: "🛒" },
  ];
  return (
    <main className="hub-admin">
      <aside className="hub-sidebar">
        <Link href="/dashboard" className="hub-side-brand"><span className="hub-brand-icon">♧</span><span><b>Ekhaya Hub</b><small>by Ekhaya Technologies</small></span></Link>
        <nav className="hub-side-nav" aria-label="Store management">
          {nav.map((item) => <Link key={item.label} href={item.href} className={item.active ? "hub-nav-link active" : "hub-nav-link"}><span className="hub-nav-icon">{item.icon}</span>{item.label}</Link>)}
        </nav>
        <Link className="hub-side-store" href={store.status === "published" ? storeUrl : `/dashboard/stores/${storeId}/preview`} target="_blank">{store.status === "published" ? "View My Store ↗" : "Preview My Store ↗"}</Link>
      </aside>
      <section className="hub-main">
        <header className="hub-topbar">
          <div className="hub-store-picker"><span>My Store:</span><strong>▣ {store.name}</strong><span className={store.status === "published" ? "hub-published" : "hub-draft"}>{store.status === "published" ? "Published" : "Draft"}</span></div>
          <div className="hub-top-actions">
            <Link className="hub-preview" href={`/dashboard/stores/${storeId}/preview`} target="_blank">◉ Preview before publishing</Link>
            <Link className="hub-visit" href={store.status === "published" ? storeUrl : `/dashboard/stores/${storeId}/preview`} target="_blank">{store.status === "published" ? "Visit Store ↗" : "Preview Store ↗"}</Link>
            <span className="hub-avatar">{(user.email ?? "U").slice(0, 1).toUpperCase()}</span>
            <span className="hub-user-name">{user.email}<small>Store Owner</small></span>
            <Link href="/dashboard" className="hub-account-link" aria-label="All stores">⌄</Link>
          </div>
        </header>
        <div className="hub-dashboard-content">
          <div className="hub-page-heading">
            <div><h1>Store Dashboard</h1><p>Manage your online store, products, orders and grow your business.</p></div>
            {!isDemoMerchant && <PublishStoreButton storeId={store.id} status={store.status} />}
          </div>
          {notice && <p className="field-hint" role="status">{notice}</p>}
          {isDemoMerchant && <div className="hub-notice"><b>Private evaluation workspace</b><p>Your store remains private while you evaluate Ekhaya Hub. Publishing and ownership transfer remain under Ekhaya platform control.</p></div>}
          {revenueStatus?.revenue_limit_zar !== null && revenueStatus?.revenue_limit_zar !== undefined && Number(revenueStatus.average_monthly_revenue_zar) > Number(revenueStatus.revenue_limit_zar) && <section className="hub-notice" role="status"><b>{revenueStatus.upgrade_required ? "Plan upgrade required to accept new orders" : "Your store is above its plan revenue threshold"}</b><p>Your rolling three-month average is R{Number(revenueStatus.average_monthly_revenue_zar).toLocaleString("en-ZA")} per month, above the R{Number(revenueStatus.revenue_limit_zar).toLocaleString("en-ZA")} limit for your {currentPlan?.name ?? "current"} plan. {revenueStatus.upgrade_required ? "New orders are paused until you upgrade." : "Please upgrade within the seven-day grace period ending " + (revenueStatus.grace_ends_at ? new Date(revenueStatus.grace_ends_at).toLocaleDateString("en-ZA") : "date to be confirmed") + "."}</p><Link href="/#pricing">View upgrade plans →</Link></section>}
          <section className="hub-onboarding">
            <div className="hub-onboarding-intro">
              <span className="hub-onboarding-kicker">YOUR STORE, STEP BY STEP</span>
              <h2>Let’s get your store ready.</h2>
              <p>Follow these five simple steps. Save your progress and come back whenever you need.</p>
              <div className="hub-onboarding-progress"><div><strong>{completedSteps} of 5 steps completed</strong><span>{Math.round((completedSteps / 5) * 100)}%</span></div><div className="hub-onboarding-track"><i style={{width:`${(completedSteps / 5) * 100}%`}} /></div></div>
            </div>
            <div className="hub-onboarding-steps">
              {steps.map((step) => <article className={step.complete ? "hub-onboarding-step is-complete" : "hub-onboarding-step"} key={step.number}>
                <span className="hub-step-number">{step.complete ? "✓" : step.number}</span>
                <div className="hub-step-copy"><h3>{step.title}</h3><p>{step.description}</p></div>
                <Link href={step.href} className="hub-step-action">{step.complete ? "Review" : step.action} <span>→</span></Link>
              </article>)}
            </div>
            {store.status !== "published" && <div className="hub-onboarding-next"><div><strong>Your next step</strong><p>{nextStep ? nextStep.title + " — " + nextStep.description : "Your store is ready to publish."}</p></div>{nextStep && <Link href={nextStep.href}>Continue setup →</Link>}</div>}
            {store.status === "published" && <div className="hub-onboarding-next"><div><strong>Your store is live!</strong><p>Your customers can now visit your online store.</p></div><Link href={storeUrl} target="_blank">View live store →</Link></div>}
          </section>
          <section className="hub-after-setup">
            <div><h2>More store tools</h2><p>Use these whenever you need them. They are not required to get started.</p></div>
            <div className="hub-tool-links">
              <Link href={`/dashboard/stores/${storeId}/customers`}>Customers</Link><Link href={`/dashboard/stores/${storeId}/analytics`}>Analytics</Link><Link href={`/dashboard/stores/${storeId}/settings/domain`}>Custom domain</Link><Link href={`/dashboard/stores/${storeId}/settings/seo`}>Search & SEO</Link><Link href={`/dashboard/stores/${storeId}/settings/email`}>Email notifications</Link><Link href={`/dashboard/stores/${storeId}/settings/shipping`}>Delivery settings</Link>
            </div>
          </section>
          <section className="hub-quick-summary"><div><span>Products</span><strong>{products} / {maxProducts}</strong></div><div><span>Orders</span><strong>{orderCount ?? 0}</strong></div><div><span>Customers</span><strong>{customerCount ?? 0}</strong></div><div><span>Store visits</span><strong>{storeVisitCount ?? "—"}</strong></div></section>
          {canManageDemoPreview && <section className="hub-demo-tools"><b>Private sales preview</b><p>Create a private link for a prospective merchant. It expires after seven days.</p><div className="hub-demo-actions"><form action={createDemoPreviewAction}><input type="hidden" name="store_id" value={store.id}/><button className="button button-primary" type="submit">Generate private preview →</button></form><form action={revokeDemoPreviewAction}><input type="hidden" name="store_id" value={store.id}/><button className="button button-secondary" type="submit">Revoke preview links</button></form></div>{preview && <p>Preview link: <Link href={`/preview/${preview}`} target="_blank">Open private preview ↗</Link></p>}</section>}
        </div>
      </section>
    </main>
  );
}
