import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PublishStoreButton from "./publish-store-button";

export default async function StoreOverviewPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: store } = await supabase.from("stores").select("*").eq("id", storeId).maybeSingle();
  if (!store) notFound();

  const [{ count: productCount }, { count: publishedProductCount }, { count: orderCount }, { data: domains }, { data: paymentConnections }] = await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }).eq("store_id", store.id),
    supabase.from("products").select("*", { count: "exact", head: true }).eq("store_id", store.id).eq("status", "published"),
    supabase.from("orders").select("*", { count: "exact", head: true }).eq("store_id", store.id),
    supabase.from("store_domains").select("domain,verification_status,is_primary").eq("store_id", store.id),
    supabase.from("payment_provider_connections").select("provider,status").eq("store_id", store.id),
  ]);

  const settings = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings)
    ? store.settings as Record<string, unknown>
    : {};
  const shipping = settings.shipping && typeof settings.shipping === "object" && !Array.isArray(settings.shipping)
    ? settings.shipping as Record<string, unknown>
    : {};
  const hasVerifiedPayment = (paymentConnections ?? []).some((connection) => connection.status === "verified");
  const readiness = [
    { label: "Store details", detail: "Your store has a name and description", done: Boolean(store.name?.trim() && store.description?.trim()) },
    { label: "Add products", detail: "Add at least one product to your catalogue", done: (productCount ?? 0) > 0 },
    { label: "Publish a product", detail: "At least one product must be visible to customers", done: (publishedProductCount ?? 0) > 0 },
    { label: "Connect payments", detail: "Verify a payment gateway before accepting online payments", done: hasVerifiedPayment },
    { label: "Set delivery", detail: "Choose a delivery method or confirm that you arrange delivery separately", done: shipping.enabled === true || shipping.method === "free_shipping" || shipping.method === "quote" },
  ];
  const readyCount = readiness.filter((item) => item.done).length;

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> ecommerce</span></span></Link>
        <Link className="signout-button" href="/dashboard">← All stores</Link>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">STORE WORKSPACE / OVERVIEW</div>
        <h1>{store.name}</h1>
        <p className="dashboard-lead">Store URL path: <code>/s/{store.slug}</code> · <span className={`status-pill status-${store.status}`}>{store.status}</span></p>
        <div className="store-publish-row"><PublishStoreButton storeId={store.id} status={store.status}/>{store.status === "published" ? <Link className="text-link" href={`/s/${store.slug}`} target="_blank">View live storefront ↗</Link> : <span className="field-hint">Complete the setup checks below before publishing.</span>}</div>
        <section className="store-settings-grid" aria-labelledby="readiness-title">
          <article>
            <div className="eyebrow">YOUR NEXT STEPS</div>
            <h2 id="readiness-title">Store readiness · {readyCount}/{readiness.length}</h2>
            <p>Work through these essentials to prepare your store for customers. A custom domain is optional and can be connected later.</p>
            <ul className="store-readiness-list">
              {readiness.map((item) => <li key={item.label}>
                <strong aria-label={item.done ? "Complete" : "Needs attention"}>{item.done ? "✓" : "○"} {item.label}</strong>
                <small>{item.detail}</small>
              </li>)}
            </ul>
          </article>
        </section>
        <div className="dashboard-summary">
          <article><span>PRODUCTS</span><strong>{productCount ?? 0}</strong><small>In your catalogue</small></article>
          <article><span>ORDERS</span><strong>{orderCount ?? 0}</strong><small>Customer orders</small></article>
          <article><span>STOREFRONT</span><strong>{store.status === "published" ? "Live" : "Draft"}</strong><small>Store visibility</small></article>
        </div>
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
