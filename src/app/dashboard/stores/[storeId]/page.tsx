import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getStoreBaseUrl } from "@/lib/store-seo";
import PublishStoreButton from "./publish-store-button";
import StoreLinkActions from "./store-link-actions";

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
  const isFree = !subscription || subscription.plan_code === "free";
  const siteType = (store as typeof store & { site_type?: string }).site_type ?? "store";
  const isWebsite = siteType !== "store";
  const industry = (store as typeof store & { industry?: string }).industry ?? "general";
  const industryLabels: Record<string,string> = { general:"General business", professional_services:"Professional services", construction_trades:"Construction & trades", beauty_wellness:"Beauty & wellness", education_training:"Education & training", driving_school:"Driving school", insurance_finance:"Insurance & finance", health_wellness:"Health & wellness", hospitality_tourism:"Hospitality & tourism", retail:"Retail", nonprofit:"Non-profit" };
  const websiteContent = (store as typeof store & { website_content?: Record<string, unknown> | null }).website_content ?? {};
  const appearance = store.storefront_appearance && typeof store.storefront_appearance === "object" ? store.storefront_appearance as Record<string, unknown> : {};
  const contact = appearance.contact && typeof appearance.contact === "object" ? appearance.contact as Record<string, unknown> : {};
  const settings = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings) ? store.settings as Record<string, unknown> : {};
  const shipping = settings.shipping && typeof settings.shipping === "object" && !Array.isArray(settings.shipping) ? settings.shipping as Record<string, unknown> : {};
  const offline = settings.offline_payment && typeof settings.offline_payment === "object" && !Array.isArray(settings.offline_payment) ? settings.offline_payment as Record<string, unknown> : {};
  const payment = settings.payment && typeof settings.payment === "object" && !Array.isArray(settings.payment) ? settings.payment as Record<string, unknown> : {};
  const eft = payment.eft && typeof payment.eft === "object" && !Array.isArray(payment.eft) ? payment.eft as Record<string, unknown> : {};
  const bankDetails = Object.keys(eft).length ? eft : offline;
  const hasLivePayment = (paymentConnections ?? []).some(connection => connection.status === "verified" && (connection.public_config as {environment?:string}|null)?.environment === "live");
  const shippingReady = shipping.enabled === true && (shipping.method === "free_shipping" || shipping.method === "quote" || (shipping.method === "flat_rate" && Number.isFinite(Number(shipping.fee)) && Number(shipping.fee) >= 0));
  const paymentReady = Boolean(String(bankDetails.bank_name ?? "").trim() && String(bankDetails.account_name ?? "").trim() && String(bankDetails.account_number ?? "").trim()) && (isFree ? Boolean(String(bankDetails.branch_code ?? "").trim()) : (appearance.eft_enabled === true || hasLivePayment));
  const readiness = isWebsite ? [
    {label:"Business details",detail:"Add your business name and description",href:null,done:Boolean(store.name?.trim() && store.description?.trim())},
    {label:"Homepage content",detail:"Add a headline and introduction",href:"/dashboard/stores/"+storeId+"/website",done:Boolean(String(websiteContent.headline ?? "").trim() && String(websiteContent.introduction ?? "").trim())},
    {label:"Services or offerings",detail:"Tell visitors what your business provides",href:"/dashboard/stores/"+storeId+"/website",done:Boolean(String(websiteContent.services ?? "").trim())},
    {label:"Contact details",detail:"Add an email, phone number or WhatsApp number",href:"/dashboard/stores/"+storeId+"/settings/contact",done:Boolean(String(contact.email ?? "").trim() || String(contact.phone ?? "").trim() || String(contact.whatsapp ?? "").trim())}
  ] : [
    {label:"Store details",detail:"Add your store name and a short description",href:null,done:Boolean(store.name?.trim() && store.description?.trim())},
    {label:"Add products",detail:"Add at least one product to your catalogue",href:"/dashboard/stores/"+storeId+"/products",done:(productCount??0)>0},
    {label:"Publish a product",detail:"At least one product must be visible to customers",href:"/dashboard/stores/"+storeId+"/products",done:(publishedProductCount??0)>0},
    {label:"Set up delivery",detail:"Enable delivery and choose a delivery method",href:"/dashboard/stores/"+storeId+"/settings/shipping",done:shippingReady},
    {label:isFree?"Add EFT bank details":"Connect live payments",detail:isFree?"Add bank name, account holder, account number and branch code":"Verify a live payment gateway before accepting customer payments",href:"/dashboard/stores/"+storeId+"/settings/payments",done:paymentReady}
  ];
  const readyCount=readiness.filter(item=>item.done).length;
  const publicStoreUrl = getStoreBaseUrl(store.slug);

  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> ecommerce</span></span></Link><Link className="signout-button" href="/dashboard">← All stores</Link></header>
    <section className="dashboard-content">
      <div className="eyebrow">{isWebsite ? "BUSINESS WEBSITE / OVERVIEW" : "ONLINE STORE / OVERVIEW"}</div><h1>{store.name}</h1>
      <p className="dashboard-lead"><span className={"status-pill status-"+store.status}>{store.status}</span> · {isFree?"Free plan":"Paid plan"}</p>
      <section className="product-form-section">
        <div className="eyebrow">YOUR CUSTOMER-FACING WEBSITE</div>
        <h2>{store.name} {isWebsite ? "website" : "online store"}</h2>
        <p className="dashboard-lead">Share this link with customers. It opens your public website—not your private dashboard.</p>
        <div className="store-publish-row"><Link className="button button-primary" href={`/dashboard/stores/${storeId}/preview`} target="_blank">Preview store ↗</Link><StoreLinkActions url={publicStoreUrl} isPublished={store.status === "published"} /></div>
      </section>
      <div className="store-publish-row"><PublishStoreButton storeId={store.id} status={store.status} canPublish={readyCount===readiness.length}/>{store.status==="published"?<><Link className="text-link" href={publicStoreUrl} target="_blank" rel="noopener noreferrer">View live storefront ↗</Link></>:<span className="field-hint">{readyCount===readiness.length?"All checks passed. Your store is ready to publish.":(readiness.length-readyCount)+" item(s) still need attention before publishing."}</span>}</div>
      <section className="store-settings-grid"><article><div className="eyebrow">YOUR NEXT STEPS</div><h2>Store readiness · {readyCount}/{readiness.length}</h2>
       <ul className="store-readiness-list">{readiness.map(item=><li key={item.label}><strong>{item.done?"✓":"○"} {item.label}</strong><small>{item.detail}</small>{!item.done&&item.href?<Link className="text-link" href={item.href}>Complete this step →</Link>:null}</li>)}</ul>
      </article></section>
      <div className="dashboard-summary">
       {isWebsite ? <>
         <article><span>WEBSITE</span><strong>{store.status==="published"?"Live":"Draft"}</strong><small>Public business website</small></article>
         <article><span>BUSINESS TYPE</span><strong>{siteType==="service"?"Services":"Website"}</strong><small>{industryLabels[industry] ?? "General business"}</small></article>
          <article><span>SERVICES</span><strong>{String(websiteContent.services ?? "").split(/\r?\n/).filter(Boolean).length}</strong><small>Listed on your website</small></article>
         <article><span>ACCOUNT</span><strong>Active</strong><small>Business workspace</small></article>
       </> : <>
         <article><span>PRODUCTS</span><strong>{productCount??0}</strong><small>In your catalogue</small></article>
         <article><span>ORDERS</span><strong>{orderCount??0}</strong><small>All checkout orders</small></article>
         <article><span>ENQUIRIES</span><strong>{enquiryCount??0}</strong><small>Customer requests</small></article>
         <article><span>STOREFRONT</span><strong>{store.status==="published"?"Live":"Draft"}</strong><small>Store visibility</small></article>
       </>}
      </div>
      <div className="store-settings-grid">
       {isWebsite ? <>
       <article><div className="eyebrow">WEBSITE BUILDER</div><h2>Edit your website</h2><p>Update your homepage, about section and services. No shop setup required.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/website`}>Open website builder →</Link></article>
       <article><div className="eyebrow">BRANDING & CONTACT</div><h2>Business details</h2><p>Upload your logo and add your email, phone and WhatsApp contact.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/contact`}>Manage business details →</Link></article>
       <article><div className="eyebrow">DESIGN</div><h2>Website appearance</h2><p>Choose a visual theme and set your brand colours.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/design`}>Customise design →</Link></article>
       <article><div className="eyebrow">SEARCH VISIBILITY</div><h2>SEO settings</h2><p>Set your website title and description for search engines.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/seo`}>Manage SEO →</Link></article>
       <article><div className="eyebrow">YOUR DOMAIN</div><h2>Custom domain</h2><p>{domains?.length?domains.map(d=>d.domain).join(", "):"Connect a domain you already own on an eligible plan."}</p><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/domain`}>Connect your domain →</Link></article>
       <article><div className="eyebrow">CUSTOMER CONTACT</div><h2>Enquiries</h2><p>Customers can contact your business directly using the contact details on your website.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/contact`}>Update contact options →</Link></article>
       </> : <>
       <article><div className="eyebrow">STOREFRONT</div><h2>Store design</h2><p>Choose a theme and customise your brand.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/design"}>Explore themes →</Link></article>
       <article><div className="eyebrow">CATALOGUE</div><h2>Products</h2><p>Add products, prices and images.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/products"}>Manage products →</Link></article>
       <article><div className="eyebrow">CUSTOMER REQUESTS</div><h2>Enquiries</h2><p>Respond to product questions and customer requests.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/enquiries"}>Manage enquiries ({enquiryCount??0}) →</Link></article>
       <article><div className="eyebrow">SALES</div><h2>Orders</h2><p>Review checkout orders and fulfilment.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/orders"}>Manage orders →</Link></article>
       <article><div className="eyebrow">GROWTH</div><h2>Search optimisation</h2><p>Manage your Google search title, description, social preview and catalogue health checks.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/seo`}>Manage SEO settings →</Link></article>
       <article><div className="eyebrow">CUSTOMER EXPERIENCE</div><h2>Brand & contact details</h2><p>Upload your business logo and choose the email, phone, WhatsApp and address customers see.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/settings/contact`}>Manage store branding →</Link></article>
       <article><div className="eyebrow">YOUR DOMAIN</div><h2>Domain settings</h2><p>{domains?.length?domains.map(d=>d.domain).join(", "):"Connect a domain you already own later."}</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/settings/domain"}>Connect your domain →</Link></article>
       <article><div className="eyebrow">CHECKOUT</div><h2>Payments</h2><p>{isFree?"Configure offline/EFT payment details for customer orders.":"Connect your own supported payment gateway."}</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/settings/payments"}>Configure payment methods →</Link></article>
       <article><div className="eyebrow">CUSTOMERS</div><h2>Customer directory</h2><p>Review customer contact details and recorded marketing consent.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/customers"}>View customers →</Link></article>
       <article><div className="eyebrow">INVENTORY</div><h2>Stock management</h2><p>Monitor stock levels and products that need replenishment.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/inventory"}>Manage inventory →</Link></article>
       <article><div className="eyebrow">CATALOGUE</div><h2>Product categories</h2><p>See how products are grouped and find uncategorised items.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/categories"}>View categories →</Link></article>
       <article><div className="eyebrow">INSIGHTS</div><h2>Store analytics</h2><p>Review paid revenue, average order value and top products.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/analytics"}>View analytics →</Link></article>
       <article><div className="eyebrow">DELIVERY</div><h2>Shipping</h2><p>Configure delivery options and the charges customers see at checkout.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/settings/shipping"}>Configure shipping →</Link></article>
       <article><div className="eyebrow">NOTIFICATIONS</div><h2>Email settings</h2><p>Manage store notifications and use your configured email delivery service.</p><Link className="text-link" href={"/dashboard/stores/"+storeId+"/settings/email"}>Manage email settings →</Link></article>
       </>}
      </div>
    </section>
  </main>;
}
