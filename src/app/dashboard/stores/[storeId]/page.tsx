import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PublishStoreButton from "./publish-store-button";

export default async function StoreOverviewPage({ params, searchParams }: { params: Promise<{ storeId: string }>; searchParams: Promise<{ preview?: string; notice?: string }> }) {
  const { storeId } = await params;
  const { preview, notice } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: store } = await supabase.from("stores").select("*").eq("id", storeId).maybeSingle();
  if (!store) notFound();
  const isDrivingSchool = store.industry === "driving_school" || store.industry === "driving";
  const isWebsiteBusiness = isDrivingSchool;

  const [{ count: productCount }, { count: orderCount }, { data: domains }] = await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }).eq("store_id", store.id),
    supabase.from("orders").select("*", { count: "exact", head: true }).eq("store_id", store.id),
    supabase.from("store_domains").select("domain,verification_status,is_primary").eq("store_id", store.id),
  ]);

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> digital</span></span></Link>
        <Link className="signout-button" href="/dashboard">← All stores</Link>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">{isDrivingSchool ? "DRIVING SCHOOL WEBSITE / MANAGEMENT" : isWebsiteBusiness ? "BUSINESS WEBSITE / MANAGEMENT" : "MERCHANT WORKSPACE / OVERVIEW"}</div>
        <h1>{store.name}</h1>
        {notice && <p role="status" className="field-hint">{notice}</p>}
        <p className="dashboard-lead">{isWebsiteBusiness ? "Website path:" : "Store URL path:"} <code>/s/{store.slug}</code> · <span className={`status-pill status-${store.status}`}>{store.status}</span></p>
        <div className="store-publish-row"><PublishStoreButton storeId={store.id} status={store.status}/>{store.status === "published" ? <Link className="text-link" href={`/s/${store.slug}`} target="_blank">View live storefront ↗</Link> : <span className="field-hint">This store remains unpublished.</span>}</div>
        <div className="dashboard-summary">
          <article><span>{isDrivingSchool ? "SHOP ITEMS" : isWebsiteBusiness ? "OFFERINGS" : "PRODUCTS"}</span><strong>{productCount ?? 0}</strong><small>{isWebsiteBusiness ? "Services and products listed" : "In your catalogue"}</small></article>
          <article><span>{isDrivingSchool ? "CUSTOMER ENQUIRIES / ORDERS" : "ORDERS"}</span><strong>{orderCount ?? 0}</strong><small>{isWebsiteBusiness ? "Customer requests" : "Customer orders"}</small></article>
          <article><span>{isWebsiteBusiness ? "WEBSITE" : "STOREFRONT"}</span><strong>{store.status === "published" ? "Live" : "Draft"}</strong><small>{isWebsiteBusiness ? "Website visibility" : "Store visibility"}</small></article>
        </div>
        <div className="store-settings-grid">
          <article><div className="eyebrow">STOREFRONT</div><h2>Store design</h2><p>Choose a theme, preview your storefront and customise your brand colours.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/design`}>Explore themes →</Link></article>
          <article><div className="eyebrow">{isDrivingSchool ? "SHOP & SERVICES" : isWebsiteBusiness ? "OFFERINGS" : "CATALOGUE"}</div><h2>{isDrivingSchool ? "Driving school Shop" : isWebsiteBusiness ? "Products & services" : "Products"}</h2><p>{isDrivingSchool ? "Manage learner licence support, driving lessons and hire services offered to customers." : isWebsiteBusiness ? "Manage the products and services customers can enquire about or purchase." : "Add products, prices, images and inventory."}</p><Link className="text-link" href={`/dashboard/stores/${storeId}/products`}>Manage {isDrivingSchool ? "Shop items" : "products"} →</Link></article>
          <article><div className="eyebrow">SALES</div><h2>Orders</h2><p>Review customer orders, payment state and fulfilment progress.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/orders`}>Manage orders →</Link></article>
          <article><div className="eyebrow">YOUR DOMAIN</div><h2>Domain settings</h2><p>{domains?.length ? domains.map((d) => d.domain).join(", ") : "Connect a domain you already own and verify ownership with DNS."}</p><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/domain`}>Connect your domain →</Link></article>
          <article><div className="eyebrow">WEBSITE CONTENT</div><h2>Contact, footer &amp; policies</h2><p>Add your business contact details, footer message, privacy policy, terms, returns and delivery information.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/website-content`}>Manage website content →</Link></article>\n          <article><div className="eyebrow">EMAIL</div><h2>Email notifications</h2><p>Connect your own SMTP provider for branded order confirmations and store notifications.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/email`}>Configure store email →</Link></article>
          <article><div className="eyebrow">CHECKOUT</div><h2>Payments</h2><p>Connect your own supported payment gateway account.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/payments`}>Configure payment gateways →</Link></article>
          {!isWebsiteBusiness && <article><div className="eyebrow">FULFILMENT</div><h2>Delivery & shipping</h2><p>Configure delivery fees, free delivery and customer delivery notes.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/shipping`}>Manage delivery settings →</Link></article>}
        </div>
      </section>
    </main>
  );
}
