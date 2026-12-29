import Link from "next/link";
import type { ReactNode } from "react";
import type { PublicProduct, PublicStore } from "@/lib/storefront";
import { formatStorePrice, getStorefrontHeadline, getStorefrontStyle } from "@/lib/storefront";
import { getStoreTheme } from "@/lib/store-themes";
import { createClient } from "@/lib/supabase/server";
import { getThemeRecipe, themeNavigation } from "@/components/theme-homepage-renderer";

type ProductCardProps = { store: PublicStore; product: PublicProduct; imageUrl?: string };

type StoreMenuItem = { label?: unknown; type?: unknown; value?: unknown };

function storefrontCategorySlug(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function getStoreMenuHref(slug: string, item: StoreMenuItem) {
  const label = typeof item.label === "string" ? item.label.trim() : "Menu";
  const value = typeof item.value === "string" ? item.value.trim() : "/";
  switch (item.type) {
    case "home": return `/s/${slug}`;
    case "collections": return `/s/${slug}/collections`;
    case "category": return `/s/${slug}/collections?category=${encodeURIComponent(storefrontCategorySlug(value))}`;
    case "product": return `/s/${slug}/products/${encodeURIComponent(value)}`;
    case "page": return value === "cart" ? `/s/${slug}/cart` : `/s/${slug}/${value.startsWith("/") ? value.slice(1) : value}`;
    case "url": return value;
    default: return `/s/${slug}/collections`;
  }
}



export async function StorefrontShell({ store, children }: { store: PublicStore; children: ReactNode }) {
  const theme = getStoreTheme(store.storefront_theme_id);
  const recipe = getThemeRecipe(store.storefront_theme_id ?? "");
  const themed = Boolean(store.storefront_theme_id && recipe);
  const journeyNav = recipe ? themeNavigation[recipe.journey] : [];
  const templateNav = theme.menu ?? [];
  const driving = theme.id === "driving" || store.slug === "inganathi-driving-academy";
  const whatsapp = "https://wa.me/27713264047?text=Hi%20Inganathi%20Driving%20Academy%2C%20I%20would%20like%20to%20enquire%20about%20your%20services.";
  const sb = await createClient();
  const { data: merchant } = await sb.from("stores").select("owner_user_id,settings").eq("id", store.id ?? "").maybeSingle();
  const { data: subscription } = merchant?.owner_user_id
    ? await sb.from("store_subscriptions").select("plan_code,status").eq("user_id", merchant.owner_user_id).in("status", ["active","trialing"]).order("created_at", { ascending: false }).limit(1).maybeSingle()
    : { data: null };
  const { data: plan } = subscription?.plan_code
    ? await sb.from("plans").select("monthly_price_zar").eq("code", subscription.plan_code).maybeSingle()
    : { data: null };
  const settings = merchant?.settings && typeof merchant.settings === "object" && !Array.isArray(merchant.settings) ? merchant.settings as Record<string, unknown> : {};
  const storefront = settings.storefront && typeof settings.storefront === "object" && !Array.isArray(settings.storefront) ? settings.storefront as Record<string, unknown> : {};
  const appearance = storefront.appearance && typeof storefront.appearance === "object" && !Array.isArray(storefront.appearance) ? storefront.appearance as Record<string, unknown> : {};
  const logoUrl = typeof appearance.logoUrl === "string" ? appearance.logoUrl : store.logo_url;
  const hidePlatformBranding = Number(plan?.monthly_price_zar ?? 0) > 0 && settings.hide_ekhaya_branding === true;
  const businessProfile = settings.business_profile && typeof settings.business_profile === "object" && !Array.isArray(settings.business_profile) ? settings.business_profile as Record<string, unknown> : {};
  const businessEmail = typeof businessProfile.contact_email === "string" ? businessProfile.contact_email.trim() : "";
  const businessPhone = typeof businessProfile.phone === "string" ? businessProfile.phone.trim() : "";
  const businessWebsite = typeof businessProfile.website === "string" ? businessProfile.website.trim() : "";
  const businessAddress = typeof businessProfile.address === "string" ? businessProfile.address.trim() : "";
  const businessDescription = typeof businessProfile.description === "string" ? businessProfile.description.trim() : "";
  return (
    <main className={`public-storefront ${driving ? "driving-storefront" : ""} ${themed ? `theme-storefront theme-storefront-${recipe.journey}` : ""}`} data-theme={driving ? "driving" : theme.id} data-layout={theme.layout ?? "classic"} style={getStorefrontStyle(store)}>
      <header className={`public-store-header ${driving ? "driving-store-header" : ""}`}>
        <Link href={`/s/${store.slug}`} className="public-store-brand">
          {driving ? <img className="driving-brand-logo" src="/inganathi-logo.svg" alt="Inganathi Driving Academy" /> : logoUrl ? <img src={logoUrl} alt={`${store.name ?? "Store"} logo`} /> : <span className="public-store-mark">{(store.name ?? 'Store').slice(0,1).toUpperCase()}</span>}
          {driving ? <span className="driving-brand-tagline">LEARNER’S LICENCE &amp; DRIVING LESSONS SUPPORT</span> : <strong>{store.name ?? 'Store'}</strong>}
        </Link>
        <nav aria-label="Store navigation" className={themed ? `store-theme-nav store-theme-nav-${recipe.journey}` : ""}>
          {Array.isArray(storefront.navigation) && storefront.navigation.length > 0
            ? (storefront.navigation as StoreMenuItem[]).map((item, index) => {
                const label = typeof item.label === "string" && item.label.trim() ? item.label.trim() : "Menu";
                return <Link key={index} href={getStoreMenuHref(store.slug ?? "", item)} aria-label={label}>{label}</Link>;
              })
            : templateNav.length > 0
              ? templateNav.map((item, index) => <Link key={`${item.label}-${index}`} href={getStoreMenuHref(store.slug ?? "", item)} aria-label={item.label}>{item.label}</Link>)
              : themed
                ? journeyNav.map((label, index) => <Link key={label} href={index === 0 ? `/s/${store.slug}` : label.toLowerCase() === "bag" || label.toLowerCase() === "basket" || label.toLowerCase() === "order" ? `/s/${store.slug}/cart` : `/s/${store.slug}/collections`} aria-label={label}>{label}</Link>)
              : <><Link href={`/s/${store.slug}`}>Home</Link><Link href={`/s/${store.slug}/collections`}>{driving ? "Packages" : "Collections"}</Link><Link href={`/s/${store.slug}/cart`}>Cart</Link></>}
          {driving ? <a href={whatsapp} target="_blank" rel="noopener noreferrer">Enquire</a> : null}
        </nav>
        {driving ? <><a className="driving-header-phone" href="tel:+27713264047">☎ <span>+27 71 326 4047</span></a><a className="driving-header-cta" href={whatsapp} target="_blank" rel="noopener noreferrer">Enquire Now ↗</a></> : null}
      </header>
      {children}
      {(businessDescription || businessEmail || businessPhone || businessWebsite || businessAddress) ? <section className="public-business-profile" aria-label="Business information">
        <div className="public-business-profile-inner">
          <h2>About {store.name ?? "this business"}</h2>
          {businessDescription ? <p>{businessDescription}</p> : null}
          <div className="public-business-contact">
            {businessEmail ? <a href={`mailto:${businessEmail}`}>{businessEmail}</a> : null}
            {businessPhone ? <a href={`tel:${businessPhone.replace(/[^+0-9]/g, "")}`}>{businessPhone}</a> : null}
            {businessWebsite ? <a href={businessWebsite} target="_blank" rel="noopener noreferrer">{businessWebsite.replace(/^https?:\/\//i, "").replace(/\/$/, "")}</a> : null}
            {businessAddress ? <address>{businessAddress}</address> : null}
          </div>
        </div>
      </section> : null}
      <footer className={`public-store-footer ${driving ? "driving-store-footer" : ""}`}>
        <strong>{store.name ?? 'Store'}</strong>
        {!hidePlatformBranding ? <span>Powered by Ekhaya Digital</span> : null}
        {driving ? <a href={whatsapp} target="_blank" rel="noopener noreferrer">Chat on WhatsApp ↗</a> : null}
      </footer>
    </main>
  );
}

export function StorefrontHero({ store, heroImageUrl, customHero, customLogo, customEyebrow, customDescription, customCta, customArtLabel }: { store: PublicStore; heroImageUrl?: string; customHero?: string; customLogo?: string; customEyebrow?: string; customDescription?: string; customCta?: string; customArtLabel?: string }) {
  const theme = getStoreTheme(store.storefront_theme_id);
  return (
    <section className="public-store-hero">
      <div className="public-store-hero-copy">
        <span className="public-store-eyebrow">{customEyebrow?.trim() || theme.heroEyebrow || "THE OFFICIAL ONLINE STORE"}</span>
        <h1>{getStorefrontHeadline(store)}</h1>
        <p>{customDescription?.trim() || store.description || theme.heroDescription || "Discover the latest products from our store."}</p>
        <Link className="public-store-button" href={`/s/${store.slug}/collections`}>{customCta?.trim() || theme.heroCta || "Explore the collection"} <span>→</span></Link>
      </div>
      <div className={`public-store-hero-art public-store-hero-art-${theme.id}`} aria-label={`${store.name} storefront feature`}>{customHero || heroImageUrl ? <img className="public-store-hero-product-image" src={customHero ?? heroImageUrl!} alt={`${store.name} featured image`} /> : customLogo ? <img className="public-store-hero-logo" src={customLogo} alt={`${store.name} logo`} /> : <span className="public-store-hero-initial">{(store.name ?? "Store").slice(0, 1).toUpperCase()}</span>}<span className="public-store-hero-name">{store.name ?? "Store"}</span><b>{customArtLabel?.trim() || (theme.id === "driving" ? "LEARN TO DRIVE" : theme.id === "insurance" ? "COVER WITH CONFIDENCE" : theme.id === "household" ? "EVERYDAY ESSENTIALS" : theme.id === "beauty" ? "CARE FOR YOU" : theme.id === "boutique" ? "YOUR OWN STYLE" : theme.id === "luxury" ? "THE SIGNATURE EDIT" : "SHOP THE EDIT")}</b></div>
    </section>
  );
}

export function ProductCard({ store, product, imageUrl }: ProductCardProps) {
  return (
    <article className="public-product-card">
      <Link href={`/s/${store.slug}/products/${product.slug}`} className="public-product-image">
        {imageUrl ? <img src={imageUrl} alt={product.name ?? 'Product'} loading="lazy" /> : <span className="public-product-placeholder">◇</span>}
        {product.compare_at_price && product.compare_at_price > (product.price ?? 0) ? <span className="public-sale-tag">SALE</span> : null}
      </Link>
      <div className="public-product-info">
        {product.category ? <span className="public-product-category">{product.category}</span> : null}
        <Link href={`/s/${store.slug}/products/${product.slug}`}><h3>{product.name ?? 'Product'}</h3></Link>
        <div className="public-product-price">
          <strong>{formatStorePrice(Number(product.price ?? 0), store.currency ?? 'ZAR')}</strong>
          {product.compare_at_price && product.compare_at_price > (product.price ?? 0) ? <del>{formatStorePrice(Number(product.compare_at_price), store.currency ?? 'ZAR')}</del> : null}
        </div>
      </div>
    </article>
  );
}
