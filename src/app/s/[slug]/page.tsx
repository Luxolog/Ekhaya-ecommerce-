import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProductCard, StorefrontHero, StorefrontShell } from "@/components/storefront";
import type { PublicImage, PublicProduct } from "@/lib/storefront";
import { getStoreTheme } from "@/lib/store-themes";
import BookingEnquiryForm from "./booking-enquiry-form";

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
  const visibleProducts = theme.id === "driving" ? (products ?? []).filter((product: { name?: string | null; category?: string | null; description?: string | null }) => !/bike/i.test(`${product.name ?? ""} ${product.category ?? ""} ${product.description ?? ""}`)) : products;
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
    <StorefrontShell store={store}>
      <StorefrontHero store={store}/>
      {theme.id === "driving" ? <section className="public-store-section driving-school-options">
        <div className="public-store-section-heading"><div><span className="public-store-eyebrow">START YOUR JOURNEY</span><h2>Choose how we can help</h2></div><Link href={`/s/${slug}/collections`}>Visit Shop →</Link></div>
        <div className="public-collection-grid">
          <Link className="public-collection-card" href={`/s/${slug}/collections`}><span className="public-store-eyebrow">01 · LEARNER SUPPORT</span><h3>Learner’s Licence Certificate</h3><p>Explore Bike, Code 8, Code 10 and Code 14 options.</p></Link>
          <Link className="public-collection-card" href={`/s/${slug}/collections`}><span className="public-store-eyebrow">02 · LESSON PACKAGES</span><h3>Driving Lessons</h3><p>Find lessons for Code 8, Code 10 and Code 14. Code 8 includes Manual and Automatic choices.</p></Link>
          <Link className="public-collection-card" href={`/s/${slug}/collections`}><span className="public-store-eyebrow">03 · VEHICLE OPTIONS</span><h3>Car & Truck Hire</h3><p>Browse vehicle hire options and package availability.</p></Link>
        </div>
      </section> : null}
      {theme.id === "driving" ? <BookingEnquiryForm storeSlug={slug}/> : null}
      {collections?.length ? <section className="public-store-section"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">{sectionLabels.browse}</span><h2>{sectionLabels.collections}</h2></div><Link href={`/s/${slug}/collections`}>View all →</Link></div><div className="public-collection-grid">{collections.slice(0,3).map((collection)=><Link className="public-collection-card" href={`/s/${slug}/collections/${collection.slug}`} key={collection.id}><h3>{collection.name}</h3><p>{collection.description || "Explore this collection."}</p></Link>)}</div></section>:null}
      <section className="public-store-section"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">{sectionLabels.featured}</span><h2>{sectionLabels.products}</h2></div></div>
        {products?.length ? <div className="public-product-grid">{(visibleProducts as PublicProduct[]).map((product)=><ProductCard key={product.id} store={store} product={product} imageUrl={imageByProduct.get(product.id)}/>)}</div>:<div className="public-store-empty">This store is getting its products ready. Please check back soon.</div>}
      </section>
    </StorefrontShell>
  );
}
