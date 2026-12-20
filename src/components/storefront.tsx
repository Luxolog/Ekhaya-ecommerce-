import Link from "next/link";
import type { ReactNode } from "react";
import type { PublicProduct, PublicStore } from "@/lib/storefront";
import { formatStorePrice, getStorefrontHeadline, getStorefrontStyle } from "@/lib/storefront";
import { getStoreTheme } from "@/lib/store-themes";

type ProductCardProps = { store: PublicStore; product: PublicProduct; imageUrl?: string };

export function StorefrontShell({ store, children, content = {} }: { store: PublicStore; children: ReactNode; content?: Record<string, string> }) {
  const theme = getStoreTheme(store.storefront_theme_id);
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
          {theme.id !== "driving" ? <Link href={`/s/${store.slug}/cart`}>Cart</Link> : null}
        </nav>
      </header>
      {children}
      <footer className="public-store-footer"><div><strong>{store.name}</strong>{content.footerText ? <p>{content.footerText}</p> : null}{content.address ? <p>{content.address}</p> : null}{content.phone ? <p>Phone: {content.phone}</p> : null}{content.email ? <p>Email: <a href={`mailto:${content.email}`}>{content.email}</a></p> : null}{content.whatsapp ? <p>WhatsApp: <a href={`https://wa.me/${content.whatsapp.replace(/[^0-9]/g, "")}`}>{content.whatsapp}</a></p> : null}{content.businessHours ? <p>Business hours: {content.businessHours}</p> : null}<nav aria-label="Policies">{content.privacyPolicy ? <Link href={`/s/${store.slug}/policies/privacy`}>Privacy policy</Link> : null}{content.terms ? <Link href={`/s/${store.slug}/policies/terms`}>Terms &amp; conditions</Link> : null}{content.returnsPolicy ? <Link href={`/s/${store.slug}/policies/returns`}>Returns &amp; cancellations</Link> : null}{content.deliveryPolicy ? <Link href={`/s/${store.slug}/policies/delivery`}>Delivery policy</Link> : null}</nav></div><span>Powered by <a href="https://ekhayatech.co.za" target="_blank" rel="noopener noreferrer">Ekhaya Digital</a></span></footer>
    </main>
  );
}

export function StorefrontHero({ store, content = {} }: { store: PublicStore; content?: Record<string, string> }) {
  const theme = getStoreTheme(store.storefront_theme_id);
  return (
    <section className="public-store-hero">
      <div className="public-store-hero-copy">
        <span className="public-store-eyebrow">{theme.heroEyebrow ?? "THE OFFICIAL ONLINE STORE"}</span>
        <h1>{content.homepageTitle || getStorefrontHeadline(store)}</h1>
        <p>{content.homepageSubtitle || store.description || theme.heroDescription || "Discover the latest products from our store."}</p>
        <Link className="public-store-button" href={`/s/${store.slug}/collections`}>{content.heroButtonText || theme.heroCta || "Explore the collection"} <span>→</span></Link>
      </div>
      {theme.id === "driving" ? <div className="public-store-hero-art inganathi-hero-services"><span>{store.name}</span><div className="inganathi-hero-services-content"><h2>Our Services</h2><ul><li>Learners Licence Lessons using computer gadgets</li><li>Code 8 &amp; Code 10 Driving Training Lessons</li><li>We also offer Automatic Vehicle Driving Lessons</li><li>We offer Students (Special) Package, Retail Employees Package, etc.</li><li>Professional and Friendly Services</li></ul></div></div> : <div className="public-store-hero-art"><span>{store.name}</span><i/><b>{theme.id === "insurance" ? <>COVER<br/>WITH CONFIDENCE</> : theme.id === "household" ? <>EVERYDAY<br/>ESSENTIALS</> : <>SHOP<br/>THE EDIT</>}</b></div>}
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
