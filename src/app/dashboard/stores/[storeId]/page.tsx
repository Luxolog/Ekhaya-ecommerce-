import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PublishStoreButton from "./publish-store-button";
import { createDemoPreviewAction, revokeDemoPreviewAction } from "@/app/dashboard/demo-stores/actions";

export default async function StoreOverviewPage({ params, searchParams }: { params: Promise<{ storeId: string }>; searchParams: Promise<{ preview?: string; notice?: string }> }) {
  const { storeId } = await params;
  const { preview, notice } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const isDemoMerchant = user.app_metadata?.account_type === "demo_merchant";
  const { data: managedDemos } = isDemoMerchant ? { data: [] } : await supabase.rpc("list_demo_stores");

  const { data: store } = await supabase.from("stores").select("*").eq("id", storeId).maybeSingle();
  if (!store) notFound();
  const canManageDemoPreview = !isDemoMerchant && (managedDemos ?? []).some(
    (item: { store_id: string; demo_status: string }) => item.store_id === store.id && item.demo_status === "active"
  );

  const [{ count: productCount }, { count: orderCount }, { data: domains }] = await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }).eq("store_id", store.id),
    supabase.from("orders").select("*", { count: "exact", head: true }).eq("store_id", store.id),
    supabase.from("store_domains").select("domain,verification_status,is_primary").eq("store_id", store.id),
  ]);
  const products = productCount ?? 0;
  const orders = orderCount ?? 0;
  const hasDescription = Boolean(store.description?.trim());
  const hasLogo = Boolean(store.logo_url);
  const hasVerifiedDomain = (domains ?? []).some((domain) => domain.verification_status === "verified");
  const discoverChecks = [
    { label: "Store is published", done: store.status === "published" },
    { label: "Business description added", done: hasDescription },
    { label: "Brand logo uploaded", done: hasLogo },
    { label: "Custom domain verified", done: hasVerifiedDomain },
  ];
  const discoverReady = discoverChecks.filter((check) => check.done).length;

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> ecommerce</span></span></Link>
        <Link className="signout-button" href="/dashboard">← All stores</Link>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">{isDemoMerchant ? "PRIVATE EVALUATION / STORE WORKSPACE" : "STORE WORKSPACE / OVERVIEW"}</div>
        <h1>{store.name}</h1>
        {notice && <p role="status" className="field-hint">{notice}</p>}
        <p className="dashboard-lead">Store URL path: <code>/s/{store.slug}</code> · <span className={`status-pill status-${store.status}`}>{store.status}</span></p>
        {isDemoMerchant ? <div className="empty-state"><strong>Private evaluation mode</strong><p>You can customise your catalogue and store settings while you test Ekhaya Digital. The store is not publicly accessible. Publishing and ownership transfer remain under Ekhaya platform control until your evaluation is complete.</p></div> : <div className="store-publish-row"><PublishStoreButton storeId={store.id} status={store.status}/>{store.status === "published" ? <Link className="text-link" href={`/s/${store.slug}`} target="_blank">View live storefront ↗</Link> : <span className="field-hint">This store remains unpublished.</span>}</div>}
        {canManageDemoPreview && <section className="store-settings-grid"><article><div className="eyebrow">PRIVATE SALES PREVIEW</div><h2>Show the prospect</h2><p>Create a private link that displays draft products without publishing the storefront. The link expires after seven days.</p><div className="store-publish-row"><form action={createDemoPreviewAction}><input type="hidden" name="store_id" value={store.id}/><button className="button button-primary" type="submit">Generate private preview →</button></form><form action={revokeDemoPreviewAction}><input type="hidden" name="store_id" value={store.id}/><button className="button button-secondary" type="submit">Revoke all preview links</button></form></div>{preview && <p className="field-hint">Share this private link with the intended prospect: <Link className="text-link" href={`/preview/${preview}`} target="_blank">Open private preview ↗</Link></p>}</article></section>}
        <div className="dashboard-summary">
          <article><span>PRODUCTS</span><strong>{products}</strong><small>In your catalogue</small></article>
          <article><span>ORDERS</span><strong>{orders}</strong><small>Customer orders</small></article>
          <article><span>STOREFRONT</span><strong>{store.status === "published" ? "Live" : "Draft"}</strong><small>Store visibility</small></article>
        </div>
        {!isDemoMerchant && <section className="elevate-included">
          <div className="dashboard-section-title"><div><div className="eyebrow">INCLUDED WITH YOUR EKHAYA STORE</div><h2>Ekhaya Elevate · Basic</h2><p className="dashboard-lead">Four practical growth tools included in your store plan. Premium capabilities remain optional upgrades.</p></div><span className="status-pill status-published">Included</span></div>
          <div className="store-settings-grid">
            <article><div className="eyebrow">DISCOVER / BASIC</div><h2>Visibility readiness</h2><p>Store setup checklist for discoverability essentials. This is an on-site readiness check, not a Google ranking or traffic report.</p><strong>{discoverReady} of {discoverChecks.length} checks complete</strong><ul className="elevate-checklist">{discoverChecks.map((check) => <li key={check.label}><span aria-hidden="true">{check.done ? "✓" : "○"}</span>{check.label}</li>)}</ul><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/domain`}>Improve visibility setup →</Link><p className="field-hint">Premium Discover: deeper SEO audits, keyword and competitor research, multi-page reports.</p></article>
            <article><div className="eyebrow">CONVERT / BASIC</div><h2>Store sales snapshot</h2><p>Track current catalogue and order activity. Visitor-to-sale conversion is not shown until reliable visitor and funnel tracking is available.</p><div className="dashboard-summary"><article><span>PRODUCTS</span><strong>{products}</strong></article><article><span>ORDERS</span><strong>{orders}</strong></article></div><Link className="text-link" href={`/dashboard/stores/${storeId}/orders`}>Review orders →</Link><p className="field-hint">Premium Convert: deeper journey diagnostics, lead capture and conversion optimisation workflows.</p></article>
            <article><div className="eyebrow">GROW / BASIC</div><h2>Next growth actions</h2><p>Simple actions based on your current store setup—not campaign performance claims.</p><ul className="elevate-checklist"><li><span>→</span>{products === 0 ? "Add your first product and a clear product description." : "Review product titles, images and descriptions for clarity."}</li><li><span>→</span>{store.status !== "published" ? "Publish when your products, payments and policies are ready." : "Share your store link with your existing audience."}</li><li><span>→</span>Plan a limited-time offer around one featured product.</li></ul><Link className="text-link" href={`/dashboard/stores/${storeId}/products`}>Improve your catalogue →</Link><p className="field-hint">Premium Grow: content calendar, campaigns, audience segments and connected outcome tracking.</p></article>
            <article><div className="eyebrow">INSIGHTS / BASIC</div><h2>Business activity</h2><p>A quick summary using your saved Ekhaya store records.</p><div className="dashboard-summary"><article><span>ORDERS</span><strong>{orders}</strong><small>Recorded orders</small></article><article><span>CATALOGUE</span><strong>{products}</strong><small>Saved products</small></article></div><p className="field-hint">Revenue and channel attribution are not included in this basic snapshot until verified data is connected.</p><p className="field-hint">Premium Insights: advanced trends, multi-channel reports, cohorts and exports.</p></article>
          </div>
        </section>}
        <div className="store-settings-grid">
          <article><div className="eyebrow">STOREFRONT</div><h2>Store design</h2><p>Choose a theme, preview your storefront and customise your brand colours.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/design`}>Explore themes →</Link></article>
          <article><div className="eyebrow">CATALOGUE</div><h2>Products</h2><p>Add products, prices, images and inventory.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/products`}>Manage products →</Link></article>
          <article><div className="eyebrow">SALES</div><h2>Orders</h2><p>Review customer orders, payment state and fulfilment progress.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/orders`}>Manage orders →</Link></article>
          <article><div className="eyebrow">YOUR DOMAIN</div><h2>Domain settings</h2><p>{domains?.length ? domains.map((d) => d.domain).join(", ") : "Connect a domain you already own and verify ownership with DNS."}</p><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/domain`}>Connect your domain →</Link></article>
          <article><div className="eyebrow">EMAIL</div><h2>Email notifications</h2><p>Connect your own SMTP provider for branded order confirmations and store notifications.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/email`}>Configure store email →</Link></article>
          <article><div className="eyebrow">CHECKOUT</div><h2>Payments</h2><p>Connect your own supported payment gateway account.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/payments`}>Configure payment gateways →</Link></article>
          <article><div className="eyebrow">FULFILMENT</div><h2>Delivery & shipping</h2><p>Configure delivery fees, free delivery and customer delivery notes.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/shipping`}>Manage delivery settings →</Link></article>
        </div>
      </section>
    </main>
  );
}
