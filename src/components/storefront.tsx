import Link from "next/link";
import type { ReactNode } from "react";
import type { PublicProduct, PublicStore } from "@/lib/storefront";
import { formatStorePrice, getStorefrontHeadline, getStorefrontStyle } from "@/lib/storefront";
import { getStoreTheme } from "@/lib/store-themes";

type ProductCardProps = {
  store: PublicStore;
  product: PublicProduct;
  imageUrl?: string;
};

type StoreContact = { email?: string; phone?: string; whatsapp?: string; address?: string; website?: string };

function getStoreContact(store: PublicStore): StoreContact {
  const raw = store.storefront_appearance;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const contact = (raw as Record<string, unknown>).contact;
  if (!contact || typeof contact !== "object" || Array.isArray(contact)) return {};
  const values = contact as Record<string, unknown>;
  return {
    email: typeof values.email === "string" ? values.email.trim() : "",
    phone: typeof values.phone === "string" ? values.phone.trim() : "",
    whatsapp: typeof values.whatsapp === "string" ? values.whatsapp.trim() : "",
    address: typeof values.address === "string" ? values.address.trim() : "",
    website: typeof values.website === "string" ? values.website.trim() : "",
  };
}

export function StorefrontShell({ store, children, previewBasePath }: { store: PublicStore; children: ReactNode; previewBasePath?: string }) {
  const theme = getStoreTheme(store.storefront_theme_id);
  const contact = getStoreContact(store);
  const websiteUrl = (() => {
    try {
      const url = new URL(contact.website ?? "");
      return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : "";
    } catch { return ""; }
  })();
  const whatsappDigits = (contact.whatsapp ?? "").replace(/\D/g, "");
  return (
    <main className="public-storefront" data-theme={theme.id} style={getStorefrontStyle(store)}>
      <header className="public-store-header">
        <Link href={previewBasePath ?? `/s/${store.slug}`} className="public-store-brand">
          {store.logo_url ? <img src={store.logo_url} alt={`${store.name} logo`} /> : <span className="public-store-mark">{store.name.slice(0,1).toUpperCase()}</span>}
          <strong>{store.name}</strong>
        </Link>
        <nav aria-label="Store navigation">
          <Link href={previewBasePath ?? `/s/${store.slug}`}>Home</Link>
          {store.site_type === "store" ? <>
            <Link href={previewBasePath ? `${previewBasePath}/collections` : `/s/${store.slug}/collections`}>Collections</Link>
            <Link href={previewBasePath ? `${previewBasePath}/cart` : `/s/${store.slug}/cart`}>Cart</Link>
          </> : <a href="#services">Services</a>}
          {store.site_type !== "store" ? <a href="#contact">Contact</a> : null}
        </nav>
      </header>
      {children}
      <footer className="public-store-footer">
        <strong>{store.name}</strong>
        {(contact.email || contact.phone || contact.whatsapp || contact.address || websiteUrl) ? <div className="public-store-contact" aria-label="Business contact details">
          {contact.email ? <a href={`mailto:${contact.email}`}>{contact.email}</a> : null}
          {contact.phone ? <a href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`}>{contact.phone}</a> : null}
          {contact.whatsapp && whatsappDigits ? <a href={`https://wa.me/${whatsappDigits}`} target="_blank" rel="noopener noreferrer">WhatsApp</a> : null}
          {websiteUrl ? <a href={websiteUrl} target="_blank" rel="noopener noreferrer">Website</a> : null}
          {contact.address ? <span>{contact.address}</span> : null}
        </div> : null}
        <span>Powered by Ekhaya Ecommerce</span>
      </footer>
    </main>
  );
}

export function StorefrontHero({ store, previewBasePath }: { store: PublicStore; previewBasePath?: string }) {
  const theme = getStoreTheme(store.storefront_theme_id);
  const website = store.website_content && typeof store.website_content === "object" && !Array.isArray(store.website_content) ? store.website_content as Record<string, unknown> : {};
  const websiteHeadline = typeof website.headline === "string" ? website.headline : "";
  const websiteIntro = typeof website.introduction === "string" ? website.introduction : "";
  return (
    <section className="public-store-hero">
      <div className="public-store-hero-copy">
        <span className="public-store-eyebrow">{store.site_type === "store" ? theme.heroEyebrow ?? "THE OFFICIAL ONLINE STORE" : "WELCOME TO OUR BUSINESS"}</span>
        <h1>{store.site_type !== "store" && websiteHeadline ? websiteHeadline : getStorefrontHeadline(store)}</h1>
        <p>{store.site_type !== "store" && websiteIntro ? websiteIntro : store.description || theme.heroDescription || "Discover the latest products from our store."}</p>
        <Link className="public-store-button" href={store.site_type === "store" ? (previewBasePath ? `${previewBasePath}/collections` : `/s/${store.slug}/collections`) : "#contact"}>{store.site_type === "store" ? theme.heroCta ?? "Explore the collection" : "Contact our team"} <span>→</span></Link>
      </div>
      <div className="public-store-hero-art"><span>{store.name}</span><i/><b>{store.site_type !== "store" ? <>YOUR BUSINESS<br/>STARTS HERE</> : theme.id === "driving" ? <>LEARN<br/>TO DRIVE</> : theme.id === "insurance" ? <>COVER<br/>WITH CONFIDENCE</> : theme.id === "household" ? <>EVERYDAY<br/>ESSENTIALS</> : <>SHOP<br/>THE EDIT</>}</b></div>
    </section>
  );
}

export function ProductCard({ store, product, imageUrl, hrefPrefix }: ProductCardProps & { hrefPrefix?: string }) {
  return (
    <article className="public-product-card">
      <Link href={hrefPrefix ? `${hrefPrefix}/products/${product.slug}` : `/s/${store.slug}/products/${product.slug}`} className="public-product-image">
        {imageUrl ? <img src={imageUrl} alt={product.name} loading="lazy" /> : <span className="public-product-placeholder">◇</span>}
        {product.compare_at_price && product.compare_at_price > product.price ? <span className="public-sale-tag">SALE</span> : null}
      </Link>
      <div className="public-product-info">
        {product.category ? <span className="public-product-category">{product.category}</span> : null}
        <Link href={hrefPrefix ? `${hrefPrefix}/products/${product.slug}` : `/s/${store.slug}/products/${product.slug}`}><h3>{product.name}</h3></Link>
        <div className="public-product-price">
          <strong>{formatStorePrice(Number(product.price), store.currency)}</strong>
          {product.compare_at_price && product.compare_at_price > product.price ? <del>{formatStorePrice(Number(product.compare_at_price), store.currency)}</del> : null}
        </div>
      </div>
    </article>
  );
}

export function BusinessWebsite({ store }: { store: PublicStore }) {
  const content = store.website_content && typeof store.website_content === "object" && !Array.isArray(store.website_content) ? store.website_content as Record<string, unknown> : {};
  const services = typeof content.services === "string" ? content.services.split(/\r?\n/).map(item => item.trim()).filter(Boolean) : [];
  const aboutBody = typeof content.aboutBody === "string" ? content.aboutBody : "";
  const aboutTitle = typeof content.aboutTitle === "string" && content.aboutTitle ? content.aboutTitle : "About our business";
  const action = typeof content.callToAction === "string" && content.callToAction ? content.callToAction : "Get in touch";
  const contact = getStoreContact(store);
  const whatsappDigits = (contact.whatsapp ?? "").replace(/\D/g, "");
  return (
    <>
      <StorefrontHero store={store} />
      {aboutBody ? <section className="business-content-section"><span className="public-store-eyebrow">OUR STORY</span><h2>{aboutTitle}</h2><p>{aboutBody}</p></section> : null}
      <section className="business-content-section" id="services">
        <span className="public-store-eyebrow">HOW WE CAN HELP</span><h2>Our services</h2>
        {services.length ? <div className="business-service-grid">{services.map((service, index) => <article key={service}><span>0{index + 1}</span><h3>{service}</h3></article>)}</div> : <p>Contact us to find out how we can help.</p>}
      </section>
      <section className="business-contact-section" id="contact">
        <div><span className="public-store-eyebrow">LET'S TALK</span><h2>{action}</h2><p>Speak to our team about your needs. We would love to hear from you.</p></div>
        <div className="business-contact-actions">
          {contact.email ? <a className="public-store-button" href={`mailto:${contact.email}`}>Email us →</a> : null}
          {contact.phone ? <a className="public-store-button" href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`}>Call us →</a> : null}
          {contact.whatsapp && whatsappDigits ? <a className="public-store-button" href={`https://wa.me/${whatsappDigits}`} target="_blank" rel="noopener noreferrer">WhatsApp us →</a> : null}
        </div>
      </section>
    </>
  );
}
