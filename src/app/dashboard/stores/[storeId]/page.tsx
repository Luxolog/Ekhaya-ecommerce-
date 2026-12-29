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

  const [{ data: store }, { data: membership }] = await Promise.all([
    supabase.from("stores").select("*").eq("id", storeId).maybeSingle(),
    supabase.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle(),
  ]);
  if (!store || (store.owner_user_id !== user.id && !["owner", "admin", "manager"].includes(membership?.role ?? ""))) notFound();
  const canManageDemoPreview = !isDemoMerchant && (managedDemos ?? []).some(
    (item: { store_id: string; demo_status: string }) => item.store_id === store.id && item.demo_status === "active"
  );

  const [{ count: productCount }, { count: orderCount }, { data: domains }] = await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }).eq("store_id", store.id),
    supabase.from("orders").select("*", { count: "exact", head: true }).eq("store_id", store.id),
    supabase.from("store_domains").select("domain,verification_status,is_primary").eq("store_id", store.id),
  ]);

  const settings = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings) ? store.settings as Record<string, unknown> : {};
  const business = settings.business_profile && typeof settings.business_profile === "object" && !Array.isArray(settings.business_profile) ? settings.business_profile as Record<string, unknown> : {};
  const brand = settings.branding && typeof settings.branding === "object" && !Array.isArray(settings.branding) ? settings.branding as Record<string, unknown> : {};
  const design = settings.storefront && typeof settings.storefront === "object" && !Array.isArray(settings.storefront) ? settings.storefront as Record<string, unknown> : {};
  const shipping = settings.shipping && typeof settings.shipping === "object" && !Array.isArray(settings.shipping) ? settings.shipping as Record<string, unknown> : {};
  const seo = settings.seo && typeof settings.seo === "object" && !Array.isArray(settings.seo) ? settings.seo as Record<string, unknown> : {};
  const verifiedDomain = (domains ?? []).some((domain) => domain.is_primary && domain.verification_status === "verified");
  const setupSteps = [
    { id: "profile", label: "Business profile", detail: "Business name, contact and description saved.", complete: Boolean(store.name?.trim() && business.contact_email && business.description), evidence: "Checks saved store profile fields." },
    { id: "brand", label: "Brand identity", detail: "Logo and brand colour configured.", complete: Boolean(brand.logo_url && (brand.primary_color || brand.accent_color)), evidence: "Checks saved logo and brand colour." },
    { id: "design", label: "Store design", detail: "A storefront theme is selected.", complete: Boolean(design.themeId || settings.theme), evidence: "Checks the saved theme setting." },
    { id: "catalogue", label: "Product catalogue", detail: "At least one product exists in your catalogue.", complete: (productCount ?? 0) > 0, evidence: String(productCount ?? 0) + " products found in this store." },
    { id: "checkout", label: "Checkout and payments", detail: "Payment connection and transaction flow must be verified.", complete: false, evidence: "Not marked ready until a real payment test confirms it." },
    { id: "delivery", label: "Delivery and returns", detail: "Delivery method and fees configured.", complete: shipping.enabled === true && typeof shipping.method === "string" && shipping.method.length > 0, evidence: "Checks saved shipping settings." },
    { id: "seo", label: "Search engine optimisation", detail: "Store title and SEO description configured.", complete: Boolean(seo.title && seo.description), evidence: "Checks metadata only; does not claim search engine indexing." },
    { id: "domain", label: "Domain and publishing", detail: "Store is published or primary custom domain verified.", complete: verifiedDomain || store.status === "published", evidence: verifiedDomain ? "Verified primary domain found." : store.status === "published" ? "Published storefront status found." : "No verified domain or published storefront found." },
  ];

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> digital</span></span></Link>
        <Link className="signout-button" href="/dashboard">← All stores</Link>
      </header>
      <section className="dashboard-content merchant-workspace">
        <div className="workspace-heading"><div><div className="eyebrow">{isDemoMerchant ? "PRIVATE EVALUATION / STORE WORKSPACE" : "MERCHANT WORKSPACE"}</div><h1>{store.name}</h1><p className="dashboard-lead">Your store, catalogue, orders and growth tools — all in one place.</p></div><div className="workspace-store-status"><span className={`status-pill status-${store.status}`}>{store.status}</span><small>Store URL · /s/{store.slug}</small></div></div>
        {notice && <p role="status" className="field-hint">{notice}</p>}
        
        {isDemoMerchant ? <div className="empty-state"><strong>Private evaluation mode</strong><p>You can customise your catalogue and store settings while you test Ekhaya Digital. The store is not publicly accessible. Publishing and ownership transfer remain under Ekhaya platform control until your evaluation is complete.</p></div> : <div className="store-publish-row"><PublishStoreButton storeId={store.id} status={store.status}/>{store.status === "published" ? <Link className="text-link" href={`/s/${store.slug}`} target="_blank">View live storefront ↗</Link> : <span className="field-hint">This store remains unpublished.</span>}</div>}
        {canManageDemoPreview && <section className="store-settings-grid"><article><div className="eyebrow">PRIVATE SALES PREVIEW</div><h2>Show the prospect</h2><p>Create a private link that displays draft products without publishing the storefront. The link expires after seven days.</p><div className="store-publish-row"><form action={createDemoPreviewAction}><input type="hidden" name="store_id" value={store.id}/><button className="button button-primary" type="submit">Generate private preview →</button></form><form action={revokeDemoPreviewAction}><input type="hidden" name="store_id" value={store.id}/><button className="button button-secondary" type="submit">Revoke all preview links</button></form></div>{preview && <p className="field-hint">Share this private link with the intended prospect: <Link className="text-link" href={`/preview/${preview}`} target="_blank">Open private preview ↗</Link></p>}</article></section>}
        <div className="dashboard-summary">
          <article><span>PRODUCTS</span><strong>{productCount ?? 0}</strong><small>In your catalogue</small></article>
          <article><span>ORDERS</span><strong>{orderCount ?? 0}</strong><small>Customer orders</small></article>
          <article><span>STOREFRONT</span><strong>{store.status === "published" ? "Live" : "Draft"}</strong><small>Store visibility</small></article>
        </div>
        {!isDemoMerchant && <section className="merchant-unified-settings">
          <div className="workspace-section-heading"><div><div className="eyebrow">ONE WORKSPACE</div><h2>Set up and manage your store</h2><p className="dashboard-lead">Each tile combines its readiness check with the action to configure or manage that part of your business.</p></div><div className="setup-count"><strong>{setupSteps.filter(step => step.complete).length} / {setupSteps.length}</strong><span>setup checks complete</span></div></div>
          <div className="store-settings-grid">
            <article><div className="eyebrow">STORE SETUP</div><h2>Business profile</h2><p>Business name, contact details and description.</p><span className={setupSteps.find(s=>s.id==="profile")?.complete?"status-pill status-ready":"status-pill status-action"}>{setupSteps.find(s=>s.id==="profile")?.complete?"Ready":"Action needed"}</span><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/profile`}>Review profile →</Link></article>
            <article><div className="eyebrow">BRAND & STOREFRONT</div><h2>Brand identity & store design</h2><p>Set your logo and brand colours, choose a storefront theme, preview it and customise the look—all in one place.</p><span className={setupSteps.find(s=>s.id==="brand")?.complete&&setupSteps.find(s=>s.id==="design")?.complete?"status-pill status-ready":"status-pill status-action"}>{setupSteps.find(s=>s.id==="brand")?.complete&&setupSteps.find(s=>s.id==="design")?.complete?"Ready":"Action needed"}</span><Link className="text-link" href={`/dashboard/stores/${storeId}/design`}>Open brand & design studio →</Link></article>
            <article><div className="eyebrow">CATALOGUE</div><h2>Products</h2><p>Add products, images, prices and inventory; manage your catalogue.</p><span className={setupSteps.find(s=>s.id==="catalogue")?.complete?"status-pill status-ready":"status-pill status-action"}>{setupSteps.find(s=>s.id==="catalogue")?.complete?"Ready":"Add your first product"}</span><Link className="text-link" href={`/dashboard/stores/${storeId}/products`}>Manage products ({productCount ?? 0}) →</Link></article>
            <article><div className="eyebrow">SALES</div><h2>Orders</h2><p>Review customer orders, payment status and fulfilment.</p><span className="status-pill status-neutral">{orderCount ?? 0} orders</span><Link className="text-link" href={`/dashboard/stores/${storeId}/orders`}>Manage orders →</Link></article>
            <article><div className="eyebrow">CUSTOMER EXPERIENCE</div><h2>Preview your storefront</h2><p>Open your public shop to check product listings, business information, cart and checkout as a customer.</p><span className="status-pill status-neutral">{store.status === "published" ? "Published storefront" : "Draft preview"}</span><Link className="text-link" href={`/s/${store.slug}`} target="_blank">Open customer storefront →</Link></article>\n            <article><div className="eyebrow">SALES PROMOTIONS</div><h2>Discount codes</h2><p>Create percentage or fixed coupons, set minimum basket value, date windows and usage limits.</p><span className="status-pill status-neutral">Coupon management</span><Link className="text-link" href={`/dashboard/stores/${storeId}/promotions`}>Manage discount codes →</Link></article>
            <article><div className="eyebrow">CHECKOUT</div><h2>Payments</h2><p>Connect a gateway and verify the checkout transaction flow.</p><span className="status-pill status-action">Action needed · test payment</span><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/payments`}>Configure payment gateways →</Link></article>
            <article><div className="eyebrow">FULFILMENT</div><h2>Delivery & shipping</h2><p>Set delivery method, fees, free delivery and customer notes.</p><span className={setupSteps.find(s=>s.id==="delivery")?.complete?"status-pill status-ready":"status-pill status-action"}>{setupSteps.find(s=>s.id==="delivery")?.complete?"Ready":"Action needed"}</span><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/shipping`}>Manage delivery settings →</Link></article>
            <article><div className="eyebrow">YOUR DOMAIN</div><h2>Domain & publishing</h2><p>Connect and verify your custom domain or review storefront publishing.</p><span className={setupSteps.find(s=>s.id==="domain")?.complete?"status-pill status-ready":"status-pill status-action"}>{setupSteps.find(s=>s.id==="domain")?.complete?"Ready":"Action needed"}</span><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/domain`}>Domain settings →</Link></article>
            <article><div className="eyebrow">EMAIL</div><h2>Email notifications</h2><p>Connect SMTP for branded order confirmations and store notices.</p><span className="status-pill status-neutral">Optional configuration</span><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/email`}>Configure store email →</Link></article>
            <article><div className="eyebrow">DISCOVERABILITY</div><h2>SEO & Google feed</h2><p>Manage SEO, Google Business Profile, Search Console, Merchant Center and growth recommendations.</p><span className={setupSteps.find(s=>s.id==="seo")?.complete?"status-pill status-ready":"status-pill status-action"}>{setupSteps.find(s=>s.id==="seo")?.complete?"Metadata ready":"Action needed"}</span><Link className="text-link" href={`/dashboard/stores/${storeId}/discoverability`}>Open discoverability →</Link></article>
            <article><div className="eyebrow">BUSINESS VISIBILITY</div><h2>Google Business Profile & website links</h2><p>Connect the Google account that manages your business profile, link your website and manage visibility integrations from this merchant workspace.</p><span className="status-pill status-action">Google connection status</span><Link className="text-link" href={`/dashboard/stores/${storeId}/discoverability`}>Connect Google & manage listings →</Link></article>
          </div>
        </section>}
        {isDemoMerchant && <div className="store-settings-grid"><article><div className="eyebrow">STOREFRONT</div><h2>Store design</h2><p>Choose a theme and customise your brand colours.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/design`}>Explore themes →</Link></article><article><div className="eyebrow">CATALOGUE</div><h2>Products</h2><p>Add products, prices, images and inventory.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/products`}>Manage products →</Link></article><article><div className="eyebrow">SALES</div><h2>Orders</h2><p>Review customer orders and fulfilment.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/orders`}>Manage orders →</Link></article></div>}
      </section>
    </main>
  );
}
