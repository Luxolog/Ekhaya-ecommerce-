import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function StoreDiscoverabilityPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: owned }, { data: membership }] = await Promise.all([
    supabase.from("stores").select("id,name,slug,status,owner_user_id").eq("id", storeId).maybeSingle(),
    supabase.from("store_members").select("store_id").eq("store_id", storeId).eq("user_id", user.id).maybeSingle(),
  ]);
  const store = owned;
  if (!store || (store.owner_user_id !== user.id && !membership)) notFound();

  const [{ count: productCount }, { data: domains }] = await Promise.all([
    supabase.from("products").select("id", { count: "exact", head: true }).eq("store_id", storeId),
    supabase.from("store_domains").select("domain,verification_status,is_primary").eq("store_id", storeId),
  ]);

  const primaryDomain = (domains ?? []).find((domain) => domain.is_primary && domain.verification_status === "verified");
  const checks = [
    { title: "Store publishing", status: store.status === "published" ? "Published" : "Draft", detail: store.status === "published" ? "Your storefront is marked published in Ekhaya." : "Publish after reviewing your store and its customer journey." },
    { title: "Product catalogue", status: (productCount ?? 0) > 0 ? `${productCount} product(s)` : "Needs products", detail: (productCount ?? 0) > 0 ? "Products exist in the store catalogue. Product field completeness still needs a feed/SEO audit." : "Add real product data before building a Google product feed." },
    { title: "Verified primary domain", status: primaryDomain ? "Verified domain found" : "Not verified", detail: primaryDomain ? `${primaryDomain.domain} is listed as verified and primary.` : "Connect and verify your domain in store settings before final canonical and indexing checks." },
    { title: "Technical SEO audit", status: "Not yet audited", detail: "Page titles, descriptions, canonicals, robots directives, sitemap and structured data require a real route-level audit." },
    { title: "Google product feed", status: "Generator implemented; not submitted", detail: "A merchant-specific RSS feed route is implemented for published stores. Merchant Center submission, diagnostics from Google and approval status are not connected or confirmed." },
    { title: "Elevate-guided improvements", status: "Workspace foundation", detail: "Elevate integration is present as a foundation. Store-specific crawl findings and verified recommendations are not yet displayed here." },
  ];

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> digital</span></span></Link>
        <Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store workspace</Link>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">MERCHANT DISCOVERABILITY / SEO & GOOGLE FEED</div>
        <h1>Help customers discover {store.name}.</h1>\n        {store.status === "published" ? <p className="dashboard-lead"><a href={`/api/stores/${storeId}/google-product-feed`} target="_blank" rel="noreferrer">Open this store’s Google product feed →</a></p> : null}
        <p className="dashboard-lead">A clear visibility workspace for technical SEO, Google product feed readiness and Elevate-guided improvements. Statuses below reflect currently available store data—not a claim that Google has indexed or approved your store.</p>
        <div className="dashboard-summary">
          <article><span>STORE</span><strong>{store.status}</strong><small>Current platform status</small></article>
          <article><span>PRODUCTS</span><strong>{productCount ?? 0}</strong><small>Catalogue entries</small></article>
          <article><span>PRIMARY DOMAIN</span><strong>{primaryDomain ? "Verified" : "Pending"}</strong><small>{primaryDomain?.domain ?? "No verified primary domain"}</small></article>
        </div>
        <div className="store-settings-grid">
          {checks.map((check) => <article key={check.title}><div className="eyebrow">DISCOVERABILITY CHECK</div><h2>{check.title}</h2><p>{check.detail}</p><strong>{check.status}</strong></article>)}
        </div>
        <div className="empty-state"><strong>Next implementation gate</strong><p>Build a tenant-specific technical SEO audit and validated product feed generator, then connect Merchant Center and surface real sync errors and results. Never report feed submission as approval or indexing.</p><Link className="text-link" href={`/dashboard/stores/${storeId}/products`}>Review catalogue →</Link></div>
      </section>
    </main>
  );
}
