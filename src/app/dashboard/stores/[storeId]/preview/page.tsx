import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getStorefrontStyle, getStorefrontHeadline, formatStorePrice } from "@/lib/storefront";
import { getStoreTheme } from "@/lib/store-themes";
import type { PublicStore } from "@/lib/storefront";

export const metadata = { robots: { index: false, follow: false }, title: "Store Preview | Ekhaya Hub" };

export default async function MerchantStorePreview({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: store }, { data: member }] = await Promise.all([
    supabase.from("stores").select("id,name,slug,description,logo_url,favicon_url,currency,country_code,status,storefront_theme_id,storefront_appearance,owner_user_id,public_contact_email,public_contact_phone,public_whatsapp,public_business_address").eq("id", storeId).maybeSingle(),
    supabase.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle(),
  ]);
  if (!store || (store.owner_user_id !== user.id && !["owner", "admin", "manager"].includes(member?.role ?? ""))) notFound();

  const [{ data: products }, { data: images }, { data: collections }] = await Promise.all([
    supabase.from("products").select("id,name,slug,description,product_type,status,price,compare_at_price,category").eq("store_id", storeId).in("status", ["published", "active", "draft"]).order("created_at", { ascending: false }).limit(60),
    supabase.from("product_images").select("id,product_id,storage_path,position").eq("store_id", storeId).order("position"),
    supabase.from("collections").select("id,name,description,is_published,position").eq("store_id", storeId).order("position"),
  ]);
  const imageByProduct = new Map<string, string>();
  for (const image of images ?? []) {
    if (!imageByProduct.has(image.product_id)) imageByProduct.set(image.product_id, supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl);
  }
  const publicStore = store as unknown as PublicStore;
  const theme = getStoreTheme(publicStore.storefront_theme_id);

  return <main className="public-storefront" data-theme={theme.id} style={getStorefrontStyle(publicStore)}>
    <div style={{padding:"11px 20px",textAlign:"center",background:"#17251f",color:"#fff",fontSize:"12px",letterSpacing:".06em"}}>
      PRIVATE MERCHANT PREVIEW · ONLY VISIBLE TO YOUR SIGNED-IN STORE TEAM · NO ORDERS OR PAYMENTS
    </div>
    <header className="public-store-header">
      <Link href={`/dashboard/stores/${storeId}`} className="public-store-brand">
        {store.logo_url ? <img src={store.logo_url} alt="" /> : <span className="public-store-mark">{store.name.slice(0,1).toUpperCase()}</span>}
        <strong>{store.name}</strong>
      </Link>
      <div style={{display:"flex",gap:"12px",alignItems:"center"}}>
        <span className={store.status === "published" ? "status-pill status-published" : "status-pill status-draft"}>{store.status === "published" ? "PUBLISHED" : "DRAFT"}</span>
        <Link className="button button-outline" href={`/dashboard/stores/${storeId}`}>Back to dashboard</Link>
      </div>
    </header>
    <section className="public-store-hero">
      <div className="public-store-hero-copy">
        <span className="public-store-eyebrow">{theme.heroEyebrow ?? "THE OFFICIAL ONLINE STORE"}</span>
        <h1>{getStorefrontHeadline(publicStore)}</h1>
        <p>{store.description || theme.heroDescription || "Discover the products and services available from this store."}</p>
        <span className="public-store-button">Store preview <span>↗</span></span>
      </div>
      <div className="public-store-hero-art"><span>{store.name}</span><i/><b>{theme.id === "driving" ? <>LEARN<br/>TO DRIVE</> : theme.id === "insurance" ? <>COVER<br/>WITH CONFIDENCE</> : theme.id === "household" ? <>EVERYDAY<br/>ESSENTIALS</> : <>SHOP<br/>THE EDIT</>}</b></div>
    </section>
    {collections?.some((c) => c.is_published) ? <section className="public-store-section">
      <div className="public-store-section-heading"><div><span className="public-store-eyebrow">BROWSE BY CATEGORY</span><h2>Collections</h2></div></div>
      <div className="public-collection-grid">{collections.filter((c) => c.is_published).slice(0,6).map((c) => <article className="public-collection-card" key={c.id}><h3>{c.name}</h3><p>{c.description || "Explore this collection."}</p></article>)}</div>
    </section> : null}
    <section className="public-store-section">
      <div className="public-store-section-heading"><div><span className="public-store-eyebrow">YOUR CATALOGUE</span><h2>Products & services</h2></div><span>{products?.length ?? 0} items</span></div>
      {products?.length ? <div className="public-product-grid">{products.map((product) => <article className="public-product-card" key={product.id}>
        <div className="public-product-image">{imageByProduct.get(product.id) ? <img src={imageByProduct.get(product.id)} alt={product.name} loading="lazy"/> : <span className="public-product-placeholder">◇</span>}<span className="public-sale-tag">{product.status === "draft" ? "DRAFT" : "PREVIEW"}</span></div>
        <div className="public-product-info">{product.category ? <span className="public-product-category">{product.category}</span> : null}<h3>{product.name}</h3>{product.description ? <p>{product.description}</p> : null}<div className="public-product-price"><strong>{formatStorePrice(Number(product.price), store.currency || "ZAR")}</strong>{product.compare_at_price && product.compare_at_price > product.price ? <del>{formatStorePrice(Number(product.compare_at_price),store.currency || "ZAR")}</del> : null}</div></div>
      </article>)}</div> : <div className="public-store-empty">Your products will appear here after you add them to your catalogue.</div>}
    </section>
    <footer className="public-store-footer">
      <strong>{store.name}</strong>
      <div className="public-store-contact" aria-label="Store contact details">
        {store.public_contact_email ? <a href={`mailto:${store.public_contact_email}`}>{store.public_contact_email}</a> : null}
        {store.public_contact_phone ? <a href={`tel:${store.public_contact_phone}`}>{store.public_contact_phone}</a> : null}
        {store.public_whatsapp ? <a href={`https://wa.me/${store.public_whatsapp.replace(/\\D/g, "")}`} target="_blank" rel="noreferrer">WhatsApp</a> : null}
        {store.public_business_address ? <span>{store.public_business_address}</span> : null}
      </div>
      <span>Private preview · Powered by Ekhaya Hub</span>
    </footer>
    <p style={{maxWidth:"1100px",margin:"0 auto",padding:"0 24px 32px",fontSize:"12px",opacity:.7}}>This is a private visual preview. It does not accept orders, collect payments or expose a public store URL. Product details and images shown here are available to authorised members of this store.</p>
  </main>;
}
