import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { getStorefrontStyle, getStorefrontHeadline } from "@/lib/storefront";
import { getStoreTheme } from "@/lib/store-themes";
import type { PublicStore } from "@/lib/storefront";
import BookingEnquiryForm from "@/app/s/[slug]/booking-enquiry-form";

export const metadata = { robots: { index: false, follow: false }, title: "Private Store Preview | Ekhaya Hub" };

export default async function PrivateDemoPreviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return <PreviewFailure stage="token-format" detail="The preview token format is invalid."/>;
  const hash = createHash("sha256").update(token).digest("hex");

  // Load a narrow payload through a SECURITY DEFINER RPC. The RPC validates
  // the bearer token hash and returns only the matching draft store/catalogue.
  // This avoids requiring a service-role key in Vercel Preview envs.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return <PreviewFailure stage="configuration" detail="Public Supabase connection settings are missing."/>;
  const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: payload, error: payloadError } = await supabase.rpc("get_demo_preview_payload", { p_token_hash: hash });
  if (payloadError || !payload) {
    console.error("[private-preview] secure payload RPC failed", { code: payloadError?.code, message: payloadError?.message });
    return <PreviewFailure stage="draft-load" detail={payloadError?.message ?? "Token is expired, revoked, or not authorized."} code={payloadError?.code}/>;
  }
  const rawStore = payload.store;
  const products = (payload.products ?? []).filter((product: { name?: string; category?: string; description?: string }) => !/bike/i.test(`${product.name ?? ""} ${product.category ?? ""} ${product.description ?? ""}`));
  const images = payload.images ?? [];
  if (!rawStore) return <PreviewFailure stage="store-load" detail="The validated preview token did not return a store record."/>;
  const store = rawStore as PublicStore;
  const theme = getStoreTheme(store.storefront_theme_id);
  const imageByProduct = new Map<string,string>();
  for (const image of images ?? []) {
    if (!imageByProduct.has(image.product_id)) {
      imageByProduct.set(image.product_id, supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl);
    }
  }

  return <main className="public-storefront" data-theme={theme.id} style={{...getStorefrontStyle(store), "--sf-accent":"#e10600", "--sf-ink":"#05070c", "--sf-bg":"#ffffff", "--sf-surface":"#f2f2f4"} as React.CSSProperties}>
    <div style={{padding:"10px 20px",textAlign:"center",background:"#17251f",color:"#fff",fontSize:"12px",letterSpacing:".08em"}}>
      PRIVATE SALES PREVIEW · NOT PUBLISHED · LINK EXPIRES AUTOMATICALLY
    </div>
    <header className="public-store-header">
      <div className="public-store-brand">
        <img src="/inganathi-logo.webp" alt="Inganathi Driving Academy logo"/>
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
      <div className="public-store-hero-art"><span>{store.name}</span><i/><b>{theme.id === "driving" ? <>DRIVE<br/>WITH US</> : theme.id === "insurance" ? <>COVER<br/>WITH CONFIDENCE</> : theme.id === "household" ? <>EVERYDAY<br/>ESSENTIALS</> : <>SHOP<br/>THE EDIT</>}</b></div>
    </section>
    {theme.id === "driving" ? <><section className="public-store-section driving-school-options"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">START YOUR JOURNEY</span><h2>Choose how we can help</h2></div></div><div className="public-collection-grid"><article className="public-collection-card"><span className="public-store-eyebrow">01 · LEARNER SUPPORT</span><h3>Learner’s Licence Certificate</h3><p>Code 8, Code 10 and Code 14 options.</p></article><article className="public-collection-card"><span className="public-store-eyebrow">02 · LESSON PACKAGES</span><h3>Driving Lessons</h3><p>Code 8 Manual or Automatic, Code 10 and Code 14.</p></article><article className="public-collection-card"><span className="public-store-eyebrow">03 · VEHICLE OPTIONS</span><h3>Car & Truck Hire</h3><p>Availability and package eligibility to be confirmed with the academy.</p></article></div></section><section id="preview-enquiry" className="public-store-section"><BookingEnquiryForm storeSlug={store.slug}/></section></> : null}
    <section id="preview-shop" className="public-store-section">
      <div className="public-store-section-heading"><div><span className="public-store-eyebrow">SHOWCASE CATALOGUE</span><h2>Driving services & packages</h2></div></div>
      {products?.length ? <div className="public-product-grid">{products.map((product: { id: string; name: string; price: number | string; category?: string | null; description?: string | null; metadata?: Record<string, unknown> }) => {
        const meta = (product.metadata ?? {}) as Record<string, unknown>;
        const priceUnconfirmed = meta.price_unconfirmed === true || Number(product.price) <= 0;
        return <details className="public-product-card inganathi-product-detail" key={product.id}><summary>
          <div className="public-product-image">
            {imageByProduct.get(product.id) ? <img src={imageByProduct.get(product.id)} alt={product.name} loading="lazy"/> : <span className="public-product-placeholder">◇</span>}
            <span className="public-sale-tag">PREVIEW</span>
          </div>
          <div className="public-product-info">
            {product.category && <span className="public-product-category">{product.category}</span>}
            <h3>{product.name}</h3>
            {product.description && <p>{product.description}</p>}
            <div className="public-product-price"><strong>{priceUnconfirmed ? "Contact Inganathi" : "Contact Inganathi"}</strong></div>
          </div></summary><div className="inganathi-product-expanded"><p>{product.description || `Ask Inganathi Driving Academy about ${product.name}, availability and requirements.`}</p><a className="public-store-button" href="#preview-enquiry">Book / enquire about this →</a></div>
        </details>;
      })}</div> : <div className="public-store-empty">Inganathi’s services are being prepared. Contact the academy to discuss your requirements.</div>}
    </section>
    <footer className="public-store-footer"><strong>{store.name}</strong><span>Showcase prepared with Ekhaya Hub</span></footer>
    <p style={{maxWidth:"1100px",margin:"0 auto",padding:"0 24px 32px",fontSize:"12px",opacity:.7}}>All prices are available by contacting Inganathi Driving Academy. This showcase directs visitors to a booking and enquiry form; no online payment is taken.</p>
  </main>;
}

function PreviewFailure({stage,detail,code}:{stage:string;detail:string;code?:string}) {
  return <main style={{maxWidth:720,margin:"10vh auto",padding:32,fontFamily:"system-ui",color:"#18231d"}}><h1>Inganathi preview diagnostic</h1><p>The preview route is active, but the server could not finish loading the private draft.</p><p><strong>Failure stage:</strong> {stage}</p><p><strong>Reason:</strong> {detail}</p>{code ? <p><strong>Supabase code:</strong> {code}</p>:null}<p>This page is private and no store data is displayed until access succeeds.</p></main>;
}
