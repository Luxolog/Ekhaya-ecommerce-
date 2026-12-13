import { createHash } from "node:crypto";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata = { robots: { index: false, follow: false } };

export default async function PrivateDemoPreviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) notFound();
  const hash = createHash("sha256").update(token).digest("hex");
  const supabase = await createClient();
  const { data: storeId, error: tokenError } = await supabase.rpc("resolve_demo_preview_token", { p_token_hash: hash });
  if (tokenError || !storeId) notFound();

  const admin = createAdminClient();
  const [{ data: store }, { data: products }] = await Promise.all([
    admin.from("stores").select("id,name,slug,description,logo_url,currency,storefront_appearance").eq("id", storeId).maybeSingle(),
    admin.from("products").select("id,name,description,price,compare_at_price,category,status,metadata").eq("store_id", storeId).order("created_at", { ascending: false }),
  ]);
  if (!store) notFound();

  return <main className="dashboard-shell">
    <header className="dashboard-header"><span className="brand">ekhaya<span className="brand-light"> hub</span></span><span className="status-pill status-draft">PRIVATE BUSINESS PREVIEW</span></header>
    <section className="dashboard-content">
      <div className="eyebrow">A PRIVATE SHOWCASE · NOT A LIVE STORE</div>
      <h1>{store.name}</h1>
      {store.description && <p className="dashboard-lead">{store.description}</p>}
      <div className="empty-state"><strong>Prepared by Ekhaya Hub</strong><p>This is a private demonstration. Products, prices and availability must be confirmed by the business owner before launch.</p></div>
      <div className="dashboard-section-title"><div><div className="eyebrow">SHOWCASE CATALOGUE</div><h2>Products and services</h2></div></div>
      {products?.length ? <div className="store-list">{products.map(product => {
        const meta = (product.metadata ?? {}) as Record<string, unknown>;
        const unconfirmed = meta.price_unconfirmed === true;
        return <article className="store-row" key={product.id}>
          <div><strong>{product.name}</strong><small>{product.description || product.category || "Details to be confirmed"}</small></div>
          <div><strong>{unconfirmed || Number(product.price) <= 0 ? "Price to be confirmed" : new Intl.NumberFormat("en-ZA",{style:"currency",currency:store.currency || "ZAR"}).format(Number(product.price))}</strong><small>{product.status === "published" ? "Catalogue item" : "Draft showcase item"}</small></div>
        </article>;
      })}</div> : <div className="empty-state"><h3>Catalogue being prepared</h3><p>Product and service details will be added after confirmation with the business.</p></div>}
      <p className="field-hint">This private link expires automatically. It is not indexed by search engines and does not publish the store.</p>
    </section>
  </main>;
}
