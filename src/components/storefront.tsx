import Link from "next/link";
import type { ReactNode } from "react";
import type { PublicProduct, PublicStore } from "@/lib/storefront";
import { formatStorePrice, getStorefrontHeadline, getStorefrontStyle } from "@/lib/storefront";
import { getStoreTheme } from "@/lib/store-themes";

type ProductCardProps = { store: PublicStore; product: PublicProduct; imageUrl?: string };

export function StorefrontShell({ store, children, commerceMode = "online_store" }: { store: PublicStore; children: ReactNode; commerceMode?: "website" | "online_store" }) {
  const theme = getStoreTheme(store.storefront_theme_id);
  const robogirls = theme.id === "robogirls";
  return (
    <main className="public-storefront" data-theme={theme.id} style={getStorefrontStyle(store)}>
      <header className="public-store-header">
        <Link href={`/s/${store.slug}`} className="public-store-brand">
          {store.logo_url ? <img src={store.logo_url} alt="" /> : <span className="public-store-mark">{store.name.slice(0,1).toUpperCase()}</span>}
          <strong>{store.name}</strong>
        </Link>
        <nav aria-label="Store navigation">
          <Link href={`/s/${store.slug}`}>Home</Link>
          <Link href={theme.id === "driving" ? `/s/${store.slug}#driving-school-options` : `/s/${store.slug}/collections`}>{theme.id === "driving" ? "Shop" : "Collections"}</Link>
          {theme.id === "driving" ? <><Link href={`/s/${store.slug}#booking-enquiry-form`}>Book / Enquire</Link><Link href={`/s/${store.slug}/contact`}>Contact</Link></> : null}
          {theme.id !== "driving" && commerceMode === "online_store" ? <Link href={`/s/${store.slug}/cart`}>Cart</Link> : null}
        </nav>
      </header>
      {children}
      <footer className={`public-store-footer ${robogirls ? "robogirls-footer" : "inganathi-contact-footer"}`}><div><strong>{store.name}</strong>{robogirls ? <p>Fashion, fun and colourful everyday style.</p> : <><p>Find us at Mthatha LoveLife Y. Center</p><p>Office: 047 110 9117 · 047 531 1013</p><p>WhatsApp: 071 326 4047 · 083 723 1725 · 083 464 0487</p><a href="https://wa.me/27713264047" target="_blank" rel="noopener noreferrer">Chat with us on WhatsApp ↗</a></>}</div><span>Powered by <a href="https://ekhayatech.co.za" target="_blank" rel="noopener noreferrer">Ekhaya Digital</a></span></footer>
    </main>
  );
}

export function StorefrontHero({ store }: { store: PublicStore }) {
  const theme = getStoreTheme(store.storefront_theme_id);
  return (
    <section className="public-store-hero">
      <div className="public-store-hero-copy">
        <span className="public-store-eyebrow">{theme.heroEyebrow ?? "THE OFFICIAL ONLINE STORE"}</span>
        <h1>{getStorefrontHeadline(store)}</h1>
        <p>{store.description || theme.heroDescription || "Discover the latest products from our store."}</p>
        <Link className="public-store-button" href={`/s/${store.slug}/collections`}>{theme.heroCta ?? "Explore the collection"} <span>→</span></Link>
      </div>
      {theme.id === "robogirls" ? <div className="public-store-hero-art robogirls-hero-art"><span>ROBOGIRLS</span><i/><b>COLOURFUL<br/>CONFIDENT<br/>YOUR STYLE</b><small>FASHION · FUN · EVERYDAY</small></div> : theme.id === "driving" ? <div className="public-store-hero-art inganathi-hero-services"><span>{store.name}</span><div className="inganathi-hero-services-content"><h2>Our Services</h2><ul><li>Learners Licence Lessons using computer gadgets</li><li>Code 8 &amp; Code 10 Driving Training Lessons</li><li>We also offer Automatic Vehicle Driving Lessons</li><li>We offer Students (Special) Package, Retail Employees Package, etc.</li><li>Professional and Friendly Services</li></ul></div></div> : <div className="public-store-hero-art"><span>{store.name}</span><i/><b>{theme.id === "insurance" ? <>COVER<br/>WITH CONFIDENCE</> : theme.id === "household" ? <>EVERYDAY<br/>ESSENTIALS</> : <>SHOP<br/>THE EDIT</>}</b></div>}
    </section>
  );
}

export function ProductCard({ store, product, imageUrl }: ProductCardProps) {
  const driving = getStoreTheme(store.storefront_theme_id).id === "driving";
  return (
    <article className="public-product-card">
      <Link href={`/s/${store.slug}/products/${product.slug}`} className="public-product-image">
        {imageUrl ? <img src={imageUrl} alt={product.name} loading="lazy" /> : <span className="public-product-placeholder">◇</span>}
        {!driving && product.compare_at_price && product.compare_at_price > product.price ? <span className="public-sale-tag">SALE</span> : null}
      </Link>
      <div className="public-product-info">
        {product.category ? <span className="public-product-category">{product.category}</span> : null}
        <Link href={`/s/${store.slug}/products/${product.slug}`}><h3>{product.name}</h3></Link>
        <div className="public-product-price"><strong>{driving ? "Contact Inganathi for pricing" : formatStorePrice(Number(product.price), store.currency)}</strong>
          {!driving && product.compare_at_price && product.compare_at_price > product.price ? <del>{formatStorePrice(Number(product.compare_at_price), store.currency)}</del> : null}
        </div>
      </div>
    </article>
  );
}
