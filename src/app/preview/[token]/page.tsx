import { createHash } from "node:crypto";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStorefrontStyle, getStorefrontHeadline, formatStorePrice } from "@/lib/storefront";
import { getStoreTheme } from "@/lib/store-themes";
import type { PublicStore } from "@/lib/storefront";

export const metadata = { robots: { index: false, follow: false }, title: "Private Store Preview | Ekhaya Hub" };

export default async function PrivateDemoPreviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) notFound();
  const hash = createHash("sha256").update(token).digest("hex");
  const supabase = await createClient();
  const { data: storeId, error: tokenError } = await supabase.rpc("resolve_demo_preview_token", { p_token_hash: hash });
  if (tokenError || !storeId) notFound();

  const admin = createAdminClient();
  const [{ data: rawStore }, { data: products }, { data: images }] = await Promise.all([
    admin.from("stores").select("id,name,slug,description,logo_url,favicon_url,currency,country_code,storefront_theme_id,storefront_appearance").eq("id", storeId).maybeSingle(),
    admin.from("products").select("id,store_id,name,slug,description,product_type,price,compare_at_price,category,status,metadata").eq("store_id", storeId).order("created_at", { ascending: false }),
    admin.from("product_images").select("id,product_id,store_id,storage_path,alt_text,position").eq("store_id", storeId).order("position"),
  ]);
  if (!rawStore) notFound();
  const store = rawStore as PublicStore;
  const theme = getStoreTheme(store.storefront_theme_id);
  const appearance = (store.storefront_appearance ?? {}) as { accent?: string; headline?: string };
  const imageByProduct = new Map<string,string>();
  for (const image of images ?? []) {
    if (!imageByProduct.has(image.product_id)) {
      imageByProduct.set(image.product_id, admin.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl);
    }
  }

  return <main className="public-storefront" data-theme={theme.id} style={getStorefrontStyle(store)}>
    <div style={{padding:"10px 20px",textAlign:"center",background:"#17251f",color:"#fff",fontSize:"12px",letterSpacing:".08em"}}>
      PRIVATE SALES PREVIEW · NOT PUBLISHED · LINK EXPIRES AUTOMATICALLY
    </div>
    <header className="public-store-header">
      <div className="public-store-brand">
        {store.logo_url ? <img src={store.logo_url} alt=""/> : <span className="public-store-mark">{(store.name ?? 'Store').slice(0,1).toUpperCase()}</span>}
        <strong>{store.name ?? 'Store'}</strong>
      </div>
      <span className="status-pill status-draft">SHOWCASE</span>
    </header>
    <section className="public-store-hero">
      <div className="public-store-hero-copy">
        <span className="public-store-eyebrow">{theme.heroEyebrow ?? "THE OFFICIAL ONLINE STORE"}</span>
        <h1>{getStorefrontHeadline(store)}</h1>
        <p>{store.description || theme.heroDescription || "Discover the products and services available from this business."}</p>
        <span className="public-store-button">Explore the showcase <span>↓</span></span>
      </div>
      <div className="public-store-hero-art"><span>{store.name ?? 'Store'}</span><i/><b>{theme.id === "driving" ? <>LEARN<br/>TO DRIVE</> : theme.id === "insurance" ? <>COVER<br/>WITH CONFIDENCE</> : theme.id === "household" ? <>EVERYDAY<br/>ESSENTIALS</> : <>SHOP<br/>THE EDIT</>}</b></div>
    </section>
    <section className="public-store-section">
      <div className="public-store-section-heading"><div><span className="public-store-eyebrow">SHOWCASE CATALOGUE</span><h2>Products & services</h2></div></div>
      {products?.length ? <div className="public-product-grid">{products.map(product => {
        const meta = (product.metadata ?? {}) as Record<string, unknown>;
        const priceUnconfirmed = meta.price_unconfirmed === true || Number(product.price) <= 0;
        return <article className="public-product-card" key={product.id}>
          <div className="public-product-image">
            {imageByProduct.get(product.id) ? <img src={imageByProduct.get(product.id)} alt={product.name ?? 'Product'} loading="lazy"/> : <span className="public-product-placeholder">◇</span>}
            <span className="public-sale-tag">PREVIEW</span>
          </div>
          <div className="public-product-info">
            {product.category && <span className="public-product-category">{product.category}</span>}
            <h3>{product.name ?? 'Product'}</h3>
            {product.description && <p>{product.description}</p>}
            <div className="public-product-price"><strong>{priceUnconfirmed ? "Price to be confirmed" : formatStorePrice(Number(product.price),store.currency ?? 'ZAR')}</strong></div>
          </div>
        </article>;
      })}</div> : <div className="public-store-empty">This business catalogue is being prepared. Product and service details will be confirmed with the owner.</div>}
    </section>
    <footer className="public-store-footer"><strong>{store.name ?? 'Store'}</strong><span>Showcase prepared with Ekhaya Hub</span></footer>
    <p style={{maxWidth:"1100px",margin:"0 auto",padding:"0 24px 32px",fontSize:"12px",opacity:.7}}>Demonstration only. Prices, stock and service availability are subject to confirmation by the business owner. No orders or payments can be placed through this preview. Catalogue details are protected by this expiring link; product and logo images use the existing public storefront asset bucket and are not confidential.</p>
  </main>;
}
