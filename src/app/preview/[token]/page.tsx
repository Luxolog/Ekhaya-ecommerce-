import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStorefrontStyle, getStorefrontHeadline, formatStorePrice } from "@/lib/storefront";
import { getStoreTheme } from "@/lib/store-themes";
import type { PublicStore } from "@/lib/storefront";
import BookingEnquiryForm from "@/app/s/[slug]/booking-enquiry-form";

export const metadata = { robots: { index: false, follow: false }, title: "Private Store Preview | Ekhaya Hub" };

export default async function PrivateDemoPreviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return <PreviewFailure stage="token-format" detail="The preview token format is invalid."/>;
  const hash = createHash("sha256").update(token).digest("hex");

  // Resolve the private preview token with the server-side key. This avoids
  // relying on the public/anon RPC path for a protected draft-store preview.
  const admin = createAdminClient();
  const { data: storeId, error: tokenError } = await admin.rpc("resolve_demo_preview_token", { p_token_hash: hash });
  if (tokenError || !storeId) { console.error("[private-preview] token resolution failed", { code: tokenError?.code, message: tokenError?.message }); return <PreviewFailure stage="token-resolution" detail={tokenError?.message ?? "Token did not resolve to a store."} code={tokenError?.code}/>; }

  const [{ data: rawStore, error: storeError }, { data: products, error: productsError }, { data: images, error: imagesError }] = await Promise.all([
    admin.from("stores").select("*").eq("id", storeId).maybeSingle(),
    admin.from("products").select("id,store_id,name,slug,description,product_type,price,compare_at_price,category,status,metadata").eq("store_id", storeId).order("created_at", { ascending: false }),
    admin.from("product_images").select("id,product_id,store_id,storage_path,alt_text,position").eq("store_id", storeId).order("position"),
  ]);
  if (storeError || !rawStore) { console.error("[private-preview] store query failed", { storeId, code: storeError?.code, message: storeError?.message, details: storeError?.details, hint: storeError?.hint }); return <PreviewFailure stage="store-load" detail={storeError?.message ?? "Query returned no store row."} code={storeError?.code}/>; }
  if (productsError || imagesError) console.error("[private-preview] catalogue query warning", { products: productsError?.message, images: imagesError?.message });
  const store = rawStore as PublicStore;
  const theme = getStoreTheme(store.storefront_theme_id);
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
        {store.logo_url ? <img src={store.logo_url} alt=""/> : <span className="public-store-mark">{store.name.slice(0,1).toUpperCase()}</span>}
        <strong>{store.name}</strong>
      </div>
      <nav aria-label="Preview navigation"><a href="#preview-shop">{theme.id === "driving" ? "Shop" : "Catalogue"}</a>{theme.id === "driving" ? <a href="#preview-enquiry">Book / Enquire</a> : null}</nav>
      <span className="status-pill status-draft">SHOWCASE</span>
    </header>
    <section className="public-store-hero">
      <div className="public-store-hero-copy">
        <span className="public-store-eyebrow">{theme.heroEyebrow ?? "THE OFFICIAL ONLINE STORE"}</span>
        <h1>{getStorefrontHeadline(store)}</h1>
        <p>{store.description || theme.heroDescription || "Discover the products and services available from this business."}</p>
        <span className="public-store-button">Explore the showcase <span>↓</span></span>
      </div>
      <div className="public-store-hero-art"><span>{store.name}</span><i/><b>{theme.id === "driving" ? <>LEARN<br/>TO DRIVE</> : theme.id === "insurance" ? <>COVER<br/>WITH CONFIDENCE</> : theme.id === "household" ? <>EVERYDAY<br/>ESSENTIALS</> : <>SHOP<br/>THE EDIT</>}</b></div>
    </section>
    {theme.id === "driving" ? <><section className="public-store-section driving-school-options"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">START YOUR JOURNEY</span><h2>Choose how we can help</h2></div></div><div className="public-collection-grid"><article className="public-collection-card"><span className="public-store-eyebrow">01 · LEARNER SUPPORT</span><h3>Learner’s Licence Certificate</h3><p>Bike, Code 8, Code 10 and Code 14 options.</p></article><article className="public-collection-card"><span className="public-store-eyebrow">02 · LESSON PACKAGES</span><h3>Driving Lessons</h3><p>Bike, Code 8 Manual or Automatic, Code 10 and Code 14.</p></article><article className="public-collection-card"><span className="public-store-eyebrow">03 · VEHICLE OPTIONS</span><h3>Car & Truck Hire</h3><p>Availability and package eligibility to be confirmed with the academy.</p></article></div></section><section id="preview-enquiry" className="public-store-section"><BookingEnquiryForm storeSlug={store.slug}/></section></> : null}
    <section id="preview-shop" className="public-store-section">
      <div className="public-store-section-heading"><div><span className="public-store-eyebrow">SHOWCASE CATALOGUE</span><h2>Products & services</h2></div></div>
      {products?.length ? <div className="public-product-grid">{products.map(product => {
        const meta = (product.metadata ?? {}) as Record<string, unknown>;
        const priceUnconfirmed = meta.price_unconfirmed === true || Number(product.price) <= 0;
        return <article className="public-product-card" key={product.id}>
          <div className="public-product-image">
            {imageByProduct.get(product.id) ? <img src={imageByProduct.get(product.id)} alt={product.name} loading="lazy"/> : <span className="public-product-placeholder">◇</span>}
            <span className="public-sale-tag">PREVIEW</span>
          </div>
          <div className="public-product-info">
            {product.category && <span className="public-product-category">{product.category}</span>}
            <h3>{product.name}</h3>
            {product.description && <p>{product.description}</p>}
            <div className="public-product-price"><strong>{priceUnconfirmed ? "Price to be confirmed" : formatStorePrice(Number(product.price),store.currency)}</strong></div>
          </div>
        </article>;
      })}</div> : <div className="public-store-empty">This business catalogue is being prepared. Product and service details will be confirmed with the owner.</div>}
    </section>
    <footer className="public-store-footer"><strong>{store.name}</strong><span>Showcase prepared with Ekhaya Hub</span></footer>
    <p style={{maxWidth:"1100px",margin:"0 auto",padding:"0 24px 32px",fontSize:"12px",opacity:.7}}>Demonstration only. Prices, stock and service availability are subject to confirmation by the business owner. No orders or payments can be placed through this preview. Catalogue details are protected by this expiring link; product and logo images use the existing public storefront asset bucket and are not confidential.</p>
  </main>;
}

function PreviewFailure({stage,detail,code}:{stage:string;detail:string;code?:string}) {
  return <main style={{maxWidth:720,margin:"10vh auto",padding:32,fontFamily:"system-ui",color:"#18231d"}}><h1>Inganathi preview diagnostic</h1><p>The preview route is active, but the server could not finish loading the private draft.</p><p><strong>Failure stage:</strong> {stage}</p><p><strong>Reason:</strong> {detail}</p>{code ? <p><strong>Supabase code:</strong> {code}</p>:null}<p>This page is private and no store data is displayed until access succeeds.</p></main>;
}
