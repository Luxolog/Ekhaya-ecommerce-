import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type ProductAudit = { id: string; name: string; slug: string; description: string | null; price: number; sku: string | null; barcode: string | null; inventory_quantity: number; track_inventory: boolean; allow_backorder: boolean; status: string };

export default async function StoreDiscoverabilityPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: store }, { data: membership }] = await Promise.all([
    supabase.from("stores").select("id,name,slug,status,owner_user_id,description,currency").eq("id", storeId).maybeSingle(),
    supabase.from("store_members").select("store_id").eq("store_id", storeId).eq("user_id", user.id).maybeSingle(),
  ]);
  if (!store || (store.owner_user_id !== user.id && !membership)) notFound();

  const [{ data: products, error: productsError }, { data: domains }, { data: images }] = await Promise.all([
    supabase.from("products").select("id,name,slug,description,price,sku,barcode,inventory_quantity,track_inventory,allow_backorder,status").eq("store_id", storeId).eq("status", "published").order("name"),
    supabase.from("store_domains").select("domain,verification_status,is_primary").eq("store_id", storeId),
    supabase.from("storefront_product_images").select("product_id,storage_path,position").eq("store_id", storeId).order("position"),
  ]);
  const primaryDomain = (domains ?? []).find((domain) => domain.is_primary && domain.verification_status === "verified");
  const imageProductIds = new Set((images ?? []).filter(image => image.storage_path).map(image => image.product_id));
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || process.env.RENDER_EXTERNAL_URL)?.replace(/\/$/, "");
  const productRows = ((products ?? []) as ProductAudit[]).map(product => {
    const issues = [
      !product.name?.trim() && "Add a product title",
      !product.description?.trim() && "Add a useful product description",
      !(Number(product.price) > 0) && "Set a valid price",
      !imageProductIds.has(product.id) && "Upload a product image",
      !(product.barcode?.trim() || product.sku?.trim()) && "Add a barcode/GTIN or SKU",
      !baseUrl && "Platform storefront base URL is not configured",
    ].filter(Boolean) as string[];
    return { product, issues };
  });
  const feedReady = productRows.filter(row => row.issues.length === 0).length;
  const feedIssues = productRows.reduce((sum, row) => sum + row.issues.length, 0);
  const feedUrl = `/api/stores/${storeId}/google-product-feed`;
  const checks = [
    { title: "Published storefront", status: store.status === "published" ? "Published" : "Draft", detail: store.status === "published" ? "Platform marks this storefront as published." : "Publish after checking product pages and customer checkout." },
    { title: "Google feed product quality", status: `${feedReady} / ${productRows.length} products pass local checks`, detail: feedIssues ? `${feedIssues} product-level issues need correction. Google can still apply additional policy and destination requirements.` : "All currently listed product fields pass local minimum checks. This is not Google approval." },
    { title: "Verified primary domain", status: primaryDomain ? "Verified in Ekhaya" : "Not verified", detail: primaryDomain ? `${primaryDomain.domain} is saved as the verified primary domain.` : "Connect and verify a custom domain before Google website verification and canonical-domain checks." },
    { title: "Technical SEO", status: "Local route audit required", detail: "Titles, descriptions, canonical URLs, robots directives, sitemap, structured data, mobile usability and crawl status must be checked against published pages." },
    { title: "Google Merchant Center", status: "Not connected", detail: "Feed URL is available; Google account OAuth, merchant selection, feed registration, API sync, diagnostics and approval status are not connected. No Google status is being simulated." },
    { title: "Google Search Console", status: "Not connected", detail: "OAuth, property selection, sitemap submission and Search Console indexing diagnostics require authorized Google access and server-side credentials." },
  ];

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> digital</span></span></Link>
        <Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store workspace</Link>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">MERCHANT DISCOVERABILITY / SEO & GOOGLE</div>
        <h1>Help customers discover {store.name}.</h1>
        <p className="dashboard-lead">Feed health, technical visibility and external Google connections. Local checks are based on saved merchant data; only Google itself can report review, approval and indexing outcomes.</p>
        <div className="dashboard-summary">
          <article><span>STORE</span><strong>{store.status}</strong><small>Platform publication state</small></article>
          <article><span>PUBLISHED PRODUCTS</span><strong>{productRows.length}</strong><small>{feedReady} pass current feed checks</small></article>
          <article><span>PRIMARY DOMAIN</span><strong>{primaryDomain ? "Verified" : "Pending"}</strong><small>{primaryDomain?.domain ?? "No verified primary domain"}</small></article>
        </div>
        <div className="store-settings-grid">
          {checks.map(check => <article key={check.title}><div className="eyebrow">INTEGRATION STATUS</div><h2>{check.title}</h2><p>{check.detail}</p><strong>{check.status}</strong></article>)}
        </div>
        <div className="empty-state"><strong>Connect your Google business tools</strong><p>Google OAuth authorized redirect URI (must match Google Cloud Console exactly): <code>https://ekhaya-digital-staging.onrender.com/api/google/callback</code></p><p>Authorize the Google account that manages Business Profile, Search Console and Merchant Center. Ekhaya Digital links the connection status to this store. Google may require app verification or test-user access while OAuth is in Testing. The connect action starts authorization from this dashboard; Google consent itself is hosted by Google.</p><p><a className="text-link" href={`/api/stores/${storeId}/google/connect`}>Connect Google account →</a></p></div>
        {store.status === "published" && <div className="empty-state"><strong>Google product feed</strong><p>Feed endpoint is generated for this merchant’s published catalogue. Inspect it and use the URL in Merchant Center once account linking is enabled.</p><p><strong>Feed URL:</strong> <code>{feedUrl}</code></p><p>Copy this URL into Merchant Center. Your merchant dashboard stays open while you configure Google.</p><p><small>Feed source: Ekhaya Digital store ID {store.id}. Products are tenant-filtered by store.</small></p></div>}
        <section className="product-form-section"><h2>Product feed diagnostics</h2><p className="dashboard-lead">Fix the listed fields in product management before submitting your feed to Google. These are Ekhaya local checks, not Google's diagnostics.</p>
          {productsError ? <p role="alert">Product audit could not load: {productsError.message}</p> : productRows.length === 0 ? <p>No published products yet. Publish products to create a feed.</p> : <div className="setup-progress-list">{productRows.map(({ product, issues }) => <article className="setup-progress-item" key={product.id}><span className={`setup-step-status ${issues.length ? "is-pending" : "is-ready"}`}>{issues.length ? "!" : "✓"}</span><span className="setup-step-copy"><strong>{product.name}</strong><small>{issues.length ? issues.join(" · ") : "Passes current local feed checks"}</small><span className="setup-step-evidence">SKU: {product.sku || "—"} · Barcode: {product.barcode || "—"} · Price: {Number(product.price).toFixed(2)} {store.currency || "ZAR"}</span></span><Link className="setup-step-action" href={`/dashboard/stores/${storeId}/products`}>Edit product →</Link></article>)}</div>}
        </section>
        <div className="empty-state"><strong>External connection gate</strong><p>To finish real Merchant Center and Search Console connections, configure Google Cloud OAuth client ID/secret and authorized redirect URLs, then authorize the merchant’s Google account and select the correct Merchant Center/Search Console properties. Credentials must be stored server-side and encrypted; tokens need refresh, revocation and audit handling.</p></div>
      </section>
    </main>
  );
}
