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
  const visibleProducts = theme.id === "driving" ? (products ?? []).filter((product) => !/bike/i.test(`${product.name ?? ""} ${product.category ?? ""} ${product.description ?? ""}`)) : products;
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
      {theme.id === "driving" ? <div className="inganathi-lovelife-banner"><span>YOUTH DEVELOPMENT · DRIVING FORWARD TOGETHER</span><strong>In partnership with LoveLife</strong></div> : null}
      <StorefrontHero store={store}/>
      {theme.id === "driving" ? <>
        <section className="public-store-section inganathi-youth-intro">
          <div className="inganathi-youth-copy">
            <span className="public-store-eyebrow">YOUR JOURNEY STARTS HERE</span>
            <h2>Your Journey. Your Freedom. <em>Your Future.</em></h2>
            <p>We, the youth. Our future is in our hands. Get the knowledge, confidence and skills to take your next step—on the road and in life.</p>
            <div className="inganathi-youth-actions"><Link className="inganathi-primary-cta" href="#booking-enquiry-form">Start your journey <span>↗</span></Link><Link className="inganathi-secondary-cta" href="#our-story">Meet Inganathi</Link></div>
          </div>
          <div className="inganathi-stat-panel"><div><strong>96%</strong><span>Learner’s licence pass rate*</span></div><div><strong>2009</strong><span>Established in Mthatha</span></div><div><strong>Hundreds</strong><span>Prepared for the road and their next opportunity</span></div><small>*Pass rate achieved over the years since CLLT introduction.</small></div>
        </section>
        <section className="public-store-section inganathi-empowerment" id="our-story">
          <div className="inganathi-empowerment-heading"><span className="public-store-eyebrow">MORE THAN A DRIVING SCHOOL</span><h2>Empowering drivers.<br/><em>Building safer communities.</em></h2></div>
          <p>Since 2009, Inganathi has helped hundreds of learners in Mthatha and surrounding areas prepare for and pass their learner’s licence and driving tests. We believe pertinent knowledge, practical preparation and confidence can open doors—to independence, education and employment.</p>
          <div className="inganathi-pillars"><article><span>01</span><h3>Knowledge</h3><p>Build the road knowledge and understanding you need to become a safer, more confident driver.</p></article><article><span>02</span><h3>Confidence</h3><p>Start from the basics, learn at your pace and prepare with purpose for your test.</p></article><article><span>03</span><h3>Opportunity</h3><p>Take a step towards greater independence, new opportunities and a future you shape.</p></article></div>
        </section>
        <section className="public-store-section inganathi-programmes"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">FIND YOUR NEXT STEP</span><h2>Learn. Prepare. Move forward.</h2></div><Link href="#booking-enquiry-form">Enquire now ↗</Link></div>
          <div className="inganathi-programme-grid"><article><span>01 / START WITH THE BASICS</span><h3>Beginner’s Course</h3><p>Build your understanding from the ground up with approachable guidance and essential driving knowledge.</p></article><article><span>02 / GET TEST-READY</span><h3>Learner’s Licence Preparation</h3><p>Prepare with pertinent knowledge and focused support for your learner’s licence test.</p></article><article><span>03 / TAKE THE NEXT STEP</span><h3>Car & Truck Hire for Driving Tests</h3><p>Ask us about vehicle hire options to support your driving test journey.</p></article></div>
        </section>
      </> : null}
      {theme.id === "driving" ? <BookingEnquiryForm storeSlug={slug}/> : null}
      {theme.id === "driving" ? <section className="public-store-section driving-school-options">
        <div className="public-store-section-heading"><div><span className="public-store-eyebrow">START YOUR JOURNEY</span><h2>Choose how we can help</h2></div><Link href={`/s/${slug}/collections`}>Visit Shop →</Link></div>
        <div className="inganathi-service-categories">
          <div className="inganathi-service-category"><header><span>01</span><div><h3>Driving Lessons</h3><p>Choose the vehicle and transmission for your learning journey.</p></div></header><div className="inganathi-service-cards">
            <Link className="inganathi-service-card" href="#booking-enquiry-form"><span className="vehicle-art car-art">🚘</span><span className="inganathi-service-tag">CODE 8 · AUTOMATIC</span><h4>Small Car — Automatic</h4><p>Driving lessons in a small automatic car.</p><strong>Contact Inganathi for pricing <b>↗</b></strong></Link>
            <Link className="inganathi-service-card" href="#booking-enquiry-form"><span className="vehicle-art car-art">🚗</span><span className="inganathi-service-tag">CODE 8 · MANUAL</span><h4>Small Car — Manual</h4><p>Driving lessons in a small manual car.</p><strong>Contact Inganathi for pricing <b>↗</b></strong></Link>
          </div></div>
          <div className="inganathi-service-category"><header><span>02</span><div><h3>Truck Driving Lessons</h3><p>Training options for heavier vehicle licences.</p></div></header><div className="inganathi-service-cards">
            <Link className="inganathi-service-card" href="#booking-enquiry-form"><span className="vehicle-art truck-art">🚚</span><span className="inganathi-service-tag">CODE 10</span><h4>Code 10 Truck</h4><p>Driving lessons and preparation for Code 10.</p><strong>Contact Inganathi for pricing <b>↗</b></strong></Link>
            <Link className="inganathi-service-card" href="#booking-enquiry-form"><span className="vehicle-art truck-art">🚛</span><span className="inganathi-service-tag">CODE 14</span><h4>Code 14 Truck</h4><p>Driving lessons and preparation for Code 14.</p><strong>Contact Inganathi for pricing <b>↗</b></strong></Link>
          </div></div>
          <div className="inganathi-service-category"><header><span>03</span><div><h3>Vehicle Hire</h3><p>Ask about a vehicle for your test or other hire needs.</p></div></header><div className="inganathi-service-cards">
            <Link className="inganathi-service-card" href="#booking-enquiry-form"><span className="vehicle-art car-art">🚘</span><span className="inganathi-service-tag">CAR HIRE</span><h4>Car Hire</h4><p>Enquire about car hire for your driving test.</p><strong>Contact Inganathi for pricing <b>↗</b></strong></Link>
            <Link className="inganathi-service-card" href="#booking-enquiry-form"><span className="vehicle-art car-art">🚗</span><span className="inganathi-service-tag">SMALL CAR HIRE</span><h4>Small Car Hire</h4><p>Ask about hiring a small car to suit your needs.</p><strong>Contact Inganathi for pricing <b>↗</b></strong></Link>
          </div></div>
        </div>
      </section> : null}
      {collections?.length ? <section className="public-store-section"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">{sectionLabels.browse}</span><h2>{sectionLabels.collections}</h2></div><Link href={`/s/${slug}/collections`}>View all →</Link></div><div className="public-collection-grid">{collections.slice(0,3).map((collection)=><Link className="public-collection-card" href={`/s/${slug}/collections/${collection.slug}`} key={collection.id}><h3>{collection.name}</h3><p>{collection.description || "Explore this collection."}</p></Link>)}</div></section>:null}
      <section className="public-store-section"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">{sectionLabels.featured}</span><h2>{sectionLabels.products}</h2></div></div>
        {products?.length ? <div className="public-product-grid">{(visibleProducts as PublicProduct[]).map((product)=><ProductCard key={product.id} store={store} product={product} imageUrl={imageByProduct.get(product.id)}/>)}</div>:<div className="public-store-empty">This store is getting its products ready. Please check back soon.</div>}
      </section>
      {theme.id === "driving" ? <section className="public-store-section inganathi-final-cta"><span>YOUR FUTURE IS IN YOUR HANDS</span><h2>Ready to take the wheel?</h2><p>Let’s help you take the next step with knowledge, confidence and purpose.</p><Link className="inganathi-primary-cta" href="#booking-enquiry-form">Make an enquiry <span>↗</span></Link><small>In partnership with LoveLife · Youth. Opportunity. Safer roads.</small></section> : null}
    </StorefrontShell>
  );
}
