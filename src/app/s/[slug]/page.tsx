import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProductCard, StorefrontHero, StorefrontShell } from "@/components/storefront";
import type { PublicImage, PublicProduct } from "@/lib/storefront";
import { getStoreTheme } from "@/lib/store-themes";
import BookingEnquiryForm from "./booking-enquiry-form";

type WebsiteConfig = { businessType?: string; siteName?: string; tagline?: string; description?: string; logoUrl?: string; primaryColor?: string; accentColor?: string; contactEmail?: string; contactPhone?: string; pages?: { title?: string; slug?: string; content?: string }[]; sections?: { type?: string; heading?: string; content?: string }[] };
const validBrandColor = (value?: string) => typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? value : undefined;

export default async function PublicStorePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: store } = await supabase.from("storefront_stores").select("*").eq("slug", slug).maybeSingle();
  if (!store) notFound();

  const [{ data: products }, { data: collections }, { data: images }] = await Promise.all([
    supabase.from("storefront_products").select("*").eq("store_id", store.id).order("name").limit(12),
    supabase.from("storefront_collections").select("*").eq("store_id", store.id).order("position"),
    supabase.from("storefront_product_images").select("*").eq("store_id", store.id).order("position"),
  ]);

  const theme = getStoreTheme(store.storefront_theme_id);
  // Read merchant settings server-side, then expose only validated public website fields.
  const { data: configuredStore } = await supabase.from("stores").select("settings").eq("id", store.id).maybeSingle();
  const rawSettings = configuredStore?.settings && typeof configuredStore.settings === "object" && !Array.isArray(configuredStore.settings)
    ? configuredStore.settings as Record<string, unknown>
    : {};
  const rawWebsite = rawSettings.website && typeof rawSettings.website === "object" && !Array.isArray(rawSettings.website)
    ? rawSettings.website as WebsiteConfig
    : {};
  const website: WebsiteConfig = {
    businessType: ["website", "online_shop", "website_shop"].includes(String(rawWebsite.businessType)) ? rawWebsite.businessType : "online_shop",
    siteName: typeof rawWebsite.siteName === "string" ? rawWebsite.siteName.slice(0, 80) : undefined,
    tagline: typeof rawWebsite.tagline === "string" ? rawWebsite.tagline.slice(0, 140) : undefined,
    description: typeof rawWebsite.description === "string" ? rawWebsite.description.slice(0, 3000) : undefined,
    logoUrl: typeof rawWebsite.logoUrl === "string" && /^https?:\/\//i.test(rawWebsite.logoUrl) ? rawWebsite.logoUrl.slice(0, 500) : undefined,
    primaryColor: validBrandColor(rawWebsite.primaryColor),
    accentColor: validBrandColor(rawWebsite.accentColor),
    contactEmail: typeof rawWebsite.contactEmail === "string" && rawWebsite.contactEmail.length <= 254 ? rawWebsite.contactEmail : undefined,
    contactPhone: typeof rawWebsite.contactPhone === "string" && rawWebsite.contactPhone.length <= 40 ? rawWebsite.contactPhone : undefined,
    pages: Array.isArray(rawWebsite.pages) ? rawWebsite.pages.slice(0, 12).map(page => ({ title: String(page.title ?? "").slice(0, 80), slug: String(page.slug ?? "").slice(0, 60), content: String(page.content ?? "").slice(0, 4000) })) : [],
    sections: Array.isArray(rawWebsite.sections) ? rawWebsite.sections.slice(0, 12).map(section => ({ type: String(section.type ?? "text").slice(0, 30), heading: String(section.heading ?? "").slice(0, 120), content: String(section.content ?? "").slice(0, 4000) })) : [],
  };
  const websiteMode = website.businessType === "website" || website.businessType === "website_shop";
  const websiteName = website.siteName?.trim() || store.name;
  const brandedStore = { ...store, name: websiteName, description: website.description || store.description, logo_url: website.logoUrl || store.logo_url };
  const brandColors = { primary: website.primaryColor, accent: website.accentColor };
  const pageAnchor = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  const websiteSections = Array.isArray(website.sections) ? website.sections.slice(0, 12) : [];
  const websitePages = Array.isArray(website.pages) ? website.pages.slice(0, 12) : [];
  const sectionLabels = theme.id === "driving"
    ? { browse: "LESSON CATEGORIES", collections: "Explore lesson packages", featured: "POPULAR LESSONS", products: "Driving lessons & learner resources" }
    : theme.id === "insurance"
      ? { browse: "COVER OPTIONS", collections: "Explore cover options", featured: "PROTECTION OPTIONS", products: "Explore available cover" }
      : theme.id === "household"
        ? { browse: "SHOP BY CATEGORY", collections: "Explore home collections", featured: "EVERYDAY FAVOURITES", products: "Household essentials" }
        : { browse: "BROWSE BY CATEGORY", collections: "Explore collections", featured: "CURATED FOR YOU", products: "Featured products" };

  const imageByProduct = new Map<string,string>();
  for (const image of (images ?? []) as PublicImage[]) {
    if (!imageByProduct.has(image.product_id)) imageByProduct.set(image.product_id, supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl);
  }

  return (
    <StorefrontShell store={brandedStore} brandColors={brandColors}>
      <StorefrontHero store={brandedStore}/>
      {websiteMode ? <section className="public-store-section" style={{ borderTop: `3px solid ${validBrandColor(website.accentColor) ?? "#c59b53"}` }}>
        {website.tagline ? <p className="public-store-eyebrow">{website.tagline}</p> : null}
        {website.description ? <p>{website.description}</p> : null}
        {websiteSections.map((section, index) => <article className="public-collection-card" key={`${section.type ?? "section"}-${index}`}><h2>{section.heading || websiteName}</h2><p>{section.content}</p></article>)}
        {websitePages.length ? <nav aria-label="Website pages" className="public-store-section-heading">{websitePages.map((page, index) => <a key={`${page.slug ?? "page"}-${index}`} href={`#website-page-${pageAnchor(page.slug || page.title || `page-${index}`)}`} className="text-link">{page.title || page.slug}</a>)}</nav> : null}
        {website.contactEmail || website.contactPhone ? <div className="public-store-section-heading"><h2>Contact {websiteName}</h2><p>{website.contactEmail ? <a href={`mailto:${website.contactEmail}`}>{website.contactEmail}</a> : null}{website.contactPhone ? <> · <a href={`tel:${website.contactPhone}`}>{website.contactPhone}</a></> : null}</p></div> : null}
      </section> : null}
      {websiteMode && websitePages.length ? <section className="public-store-section" aria-label="Website pages">{websitePages.map((page, index) => <article className="public-collection-card" id={`website-page-${pageAnchor(page.slug || page.title || `page-${index}`)}`} key={`${page.slug ?? "page"}-${index}`} style={{ scrollMarginTop: 24 }}><h2>{page.title || page.slug || `Page ${index + 1}`}</h2><p>{page.content}</p></article>)}</section> : null}
      {theme.id === "driving" ? <section className="public-store-section driving-school-options">
        <div className="public-store-section-heading"><div><span className="public-store-eyebrow">START YOUR JOURNEY</span><h2>Choose how we can help</h2></div><Link href={`/s/${slug}/collections`}>Visit Shop →</Link></div>
        <div className="public-collection-grid">
          <Link className="public-collection-card" href={`/s/${slug}/collections`}><span className="public-store-eyebrow">01 · LEARNER SUPPORT</span><h3>Learner’s Licence Certificate</h3><p>Explore Bike, Code 8, Code 10 and Code 14 options.</p></Link>
          <Link className="public-collection-card" href={`/s/${slug}/collections`}><span className="public-store-eyebrow">02 · LESSON PACKAGES</span><h3>Driving Lessons</h3><p>Find lessons for Bike, Code 8, Code 10 and Code 14. Code 8 includes Manual and Automatic choices.</p></Link>
          <Link className="public-collection-card" href={`/s/${slug}/collections`}><span className="public-store-eyebrow">03 · VEHICLE OPTIONS</span><h3>Car & Truck Hire</h3><p>Browse vehicle hire options and package availability.</p></Link>
        </div>
      </section> : null}
      {theme.id === "driving" ? <BookingEnquiryForm storeSlug={slug}/> : null}
      {collections?.length ? <section className="public-store-section"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">{sectionLabels.browse}</span><h2>{sectionLabels.collections}</h2></div><Link href={`/s/${slug}/collections`}>View all →</Link></div><div className="public-collection-grid">{collections.slice(0,3).map((collection)=><Link className="public-collection-card" href={`/s/${slug}/collections/${collection.slug}`} key={collection.id}><h3>{collection.name}</h3><p>{collection.description || "Explore this collection."}</p></Link>)}</div></section>:null}
      <section className="public-store-section"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">{sectionLabels.featured}</span><h2>{sectionLabels.products}</h2></div></div>
        {products?.length ? <div className="public-product-grid">{(products as PublicProduct[]).map((product)=><ProductCard key={product.id} store={store} product={product} imageUrl={imageByProduct.get(product.id)}/>)}</div>:<div className="public-store-empty">This store is getting its products ready. Please check back soon.</div>}
      </section>
    </StorefrontShell>
  );
}
