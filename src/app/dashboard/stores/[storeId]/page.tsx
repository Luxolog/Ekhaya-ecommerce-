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
  if (!store || store.owner_user_id !== user.id) notFound();

  const [{ count: productCount }, { count: publishedProductCount }, { count: orderCount }, { count: enquiryCount }, { data: domains }, { data: paymentConnections }, {data:subscription}] = await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }).eq("store_id", store.id),
    supabase.from("products").select("*", { count: "exact", head: true }).eq("store_id", store.id).eq("status", "published"),
    supabase.from("orders").select("*", { count: "exact", head: true }).eq("store_id", store.id),
    supabase.from("store_enquiries").select("*", { count: "exact", head: true }).eq("store_id", store.id),
    supabase.from("store_domains").select("domain,verification_status,is_primary").eq("store_id", store.id),
    supabase.from("payment_provider_connections").select("provider,status,public_config").eq("store_id", store.id),
    supabase.from("store_subscriptions").select("plan_code").eq("user_id",user.id).in("status",["active","trialing"]).order("created_at",{ascending:false}).limit(1).maybeSingle()
  ]);
  const isFree = subscription?.plan_code === "free";
  const settings = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings) ? store.settings as Record<string, unknown> : {};
  const offline = settings.offline_payment && typeof settings.offline_payment === "object" && !Array.isArray(settings.offline_payment) ? settings.offline_payment as Record<string, unknown> : {};
  const payment = settings.payment && typeof settings.payment === "object" && !Array.isArray(settings.payment) ? settings.payment as Record<string, unknown> : {};
  const eft = payment.eft && typeof payment.eft === "object" && !Array.isArray(payment.eft) ? payment.eft as Record<string, unknown> : {};
  const completeBankDetails = (details: Record<string, unknown>) => Boolean(String(details.bank_name ?? "").trim() && String(details.account_name ?? "").trim() && /^[0-9]{5,24}$/.test(String(details.account_number ?? "")) && ["cheque","savings","transmission","business"].includes(String(details.account_type ?? "")));
  const hasOfflineEft = completeBankDetails(offline) && /^[0-9]{4,8}$/.test(String(offline.branch_code ?? ""));
  const hasConfiguredEft = hasOfflineEft || completeBankDetails(eft);
  const hasLivePayment = (paymentConnections ?? []).some(connection => connection.status === "verified" && (connection.public_config as {environment?:string}|null)?.environment === "live");
  const shipping = settings.shipping && typeof settings.shipping === "object" && !Array.isArray(settings.shipping) ? settings.shipping as Record<string, unknown> : {};
  const deliveryReady = isFree || (shipping.enabled === true && (shipping.method === "free_shipping" || shipping.method === "quote" || (shipping.method === "flat_rate" && Number.isFinite(Number(shipping.fee)) && Number(shipping.fee) >= 0)));
  const readiness = [
    {label:"Verify email address",detail:"Confirm the account email before publishing",done:Boolean(user.email_confirmed_at)},
    {label:"Store details",detail:"Your store has a name and description",done:Boolean(store.name?.trim() && store.description?.trim())},
    {label:"Add products",detail:"Add at least one product to your catalogue",done:(productCount??0)>0},
    {label:"Publish a product",detail:"At least one product must be visible to customers",done:(publishedProductCount??0)>0},
    {label:isFree?"Add EFT bank details":"Set up payments",detail:isFree?"Free stores accept offline EFT only. Add complete bank details.":"Add offline EFT bank details or verify a live payment gateway.",done:hasOfflineEft || (!isFree && (hasConfiguredEft || hasLivePayment))},
    ...(!isFree ? [{label:"Configure delivery",detail:"Enable free delivery, a delivery quote or a valid flat rate.",done:deliveryReady}] : [])
  ];
  const readyCount=readiness.filter(item=>item.done).length;
  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> ecommerce</span></span></Link><Link className="signout-button" href="/dashboard">← All stores</Link></header>
    <section className="dashboard-content">
      <div className="eyebrow">STORE WORKSPACE / OVERVIEW</div><h1>{store.name}</h1>
      <p className="dashboard-lead">Store URL path: <code>/s/{store.slug}</code> · <span className={"status-pill status-"+store.status}>{store.status}</span> · {isFree?"Free plan":"Paid plan"}</p>
      <div className="store-publish-row"><PublishStoreButton storeId={store.id} status={store.status} canPublish={readiness.every(item=>item.done)}/><Link className="text-link" href={"/s/"+store.slug} target="_blank">Preview storefront ↗</Link>{store.status!=="published"&&<span className="field-hint">Private preview for authorised store members. Publishing remains a separate action.</span>}</div>
      <section className="store-settings-grid"><article><div className="eyebrow">YOUR NEXT STEPS</div><h2>Store readiness · {readyCount}/{readiness.length}</h2>
       <ul className="store-readiness-list">{readiness.map(item=><li key={item.label}><strong>{item.done?"✓":"○"} {item.label}</strong><small>{item.detail}</small></li>)}</ul>
      </article></section>
      <div className="dashboard-summary">
       <article><span>PRODUCTS</span><strong>{productCount??0}</strong><small>In your catalogue</small></article>
       <article><span>ORDERS</span><strong>{orderCount??0}</strong><small>All checkout orders</small></article>
       <article><span>ENQUIRIES</span><strong>{enquiryCount??0}</strong><small>Customer requests</small></article>
       <article><span>STOREFRONT</span><strong>{store.status==="published"?"Live":"Draft"}</strong><small>Store visibility</small></article>
      </div>
      <div className="store-settings-grid">
       <article><div className="eyebrow">STOREFRONT</div><h2>Store design</h2><p>Choose a theme and customise your brand.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/design"}>Explore themes →</Link></article>
       <article><div className="eyebrow">CATALOGUE</div><h2>Products</h2><p>Add products, prices and images.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/products"}>Manage products →</Link></article>
       <article><div className="eyebrow">CUSTOMER REQUESTS</div><h2>Enquiries</h2><p>Respond to product questions and customer requests.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/enquiries"}>Manage enquiries ({enquiryCount??0}) →</Link></article>
       <article><div className="eyebrow">SALES</div><h2>Orders</h2><p>Review checkout orders and fulfilment.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/orders"}>Manage orders →</Link></article>
       <article><div className="eyebrow">GROWTH</div><h2>Search optimisation</h2><p>Manage your Google search title, description, social preview and catalogue health checks.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/seo`}>Manage SEO settings →</Link></article>
       <article><div className="eyebrow">CUSTOMER EXPERIENCE</div><h2>Contact details</h2><p>Choose the business email, phone, WhatsApp and address customers should see.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/contact`}>Manage contact details →</Link></article>
       <article><div className="eyebrow">YOUR DOMAIN</div><h2>Domain settings</h2><p>{domains?.length?domains.map(d=>d.domain).join(", "):"Connect a domain you already own later."}</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/settings/domain"}>Connect your domain →</Link></article>
       <article><div className="eyebrow">CHECKOUT</div><h2>Payments</h2><p>{isFree?"Not required for Free-plan enquiries.":"Connect your own supported payment gateway."}</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/settings/payments"}>Configure payment gateways →</Link></article>
       <article><div className="eyebrow">CUSTOMERS</div><h2>Customer directory</h2><p>Review customer contact details and recorded marketing consent.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/customers"}>View customers →</Link></article>
       <article><div className="eyebrow">INVENTORY</div><h2>Stock management</h2><p>Monitor stock levels and products that need replenishment.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/inventory"}>Manage inventory →</Link></article>
       <article><div className="eyebrow">CATALOGUE</div><h2>Product categories</h2><p>See how products are grouped and find uncategorised items.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/categories"}>View categories →</Link></article>
       <article><div className="eyebrow">INSIGHTS</div><h2>Store analytics</h2><p>Review paid revenue, average order value and top products.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/analytics"}>View analytics →</Link></article>
       <article><div className="eyebrow">DELIVERY</div><h2>Shipping</h2><p>Configure delivery options and the charges customers see at checkout.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/settings/shipping"}>Configure shipping →</Link></article>
       <article><div className="eyebrow">NOTIFICATIONS</div><h2>Email settings</h2><p>Manage store notifications and use your configured email delivery service.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/settings/email"}>Manage email settings →</Link></article>
      </div>
    </section>
  </main>;
}
