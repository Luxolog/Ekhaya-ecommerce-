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
  const { data: merchantSettings } = await supabase.from("stores").select("settings").eq("id", store.id).maybeSingle();
  const rawSettings = merchantSettings?.settings && typeof merchantSettings.settings === "object" && !Array.isArray(merchantSettings.settings) ? merchantSettings.settings as Record<string, unknown> : {};
  const websiteContent = rawSettings.websiteContent && typeof rawSettings.websiteContent === "object" && !Array.isArray(rawSettings.websiteContent) ? rawSettings.websiteContent as Record<string, string> : {};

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
    <StorefrontShell store={store} content={websiteContent}>
      {theme.id === "driving" ? <a className="inganathi-whatsapp-float" href="https://wa.me/27713264047?text=Hi%20Inganathi%20Driving%20Academy%2C%20I%20would%20like%20to%20enquire%20about%20your%20services." target="_blank" rel="noopener noreferrer" aria-label="Chat with Inganathi on WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.52 3.48A11.8 11.8 0 0 0 12.1 0C5.56 0 .24 5.32.24 11.86c0 2.09.55 4.13 1.6 5.93L.14 24l6.37-1.67a11.85 11.85 0 0 0 5.58 1.42h.01c6.54 0 11.86-5.32 11.86-11.86 0-3.17-1.23-6.15-3.44-8.41ZM12.1 21.74a9.85 9.85 0 0 1-5.02-1.37l-.36-.21-3.78.99 1.01-3.69-.23-.38a9.83 9.83 0 1 1 8.38 4.66Zm5.4-7.37c-.3-.15-1.76-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.27-.47-2.42-1.49-.9-.8-1.5-1.79-1.67-2.09-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.5 1.69.64.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z"/></svg><span>Chat on WhatsApp</span></a> : null}
      <StorefrontHero store={store} content={websiteContent}/>\n      {websiteContent.aboutText ? <section className="public-store-section"><span className="public-store-eyebrow">ABOUT US</span><h2>{websiteContent.aboutTitle || "About our business"}</h2><div style={{whiteSpace:"pre-wrap",lineHeight:1.8}}>{websiteContent.aboutText}</div></section> : null}\n      {websiteContent.servicesText ? <section className="public-store-section"><span className="public-store-eyebrow">WHAT WE OFFER</span><h2>{websiteContent.servicesTitle || "Our services"}</h2><div style={{whiteSpace:"pre-wrap",lineHeight:1.8}}>{websiteContent.servicesText}</div></section> : null}\n      {websiteContent.faqText ? <section className="public-store-section"><span className="public-store-eyebrow">HELP & INFORMATION</span><h2>{websiteContent.faqTitle || "Frequently asked questions"}</h2><div style={{whiteSpace:"pre-wrap",lineHeight:1.8}}>{websiteContent.faqText}</div></section> : null}\n      {Array.isArray(websiteContent.sections) ? (websiteContent.sections as unknown as {title:string;body:string;visible:boolean}[]).filter(section => section.visible && (section.title || section.body)).map((section,index)=><section className="public-store-section" key={index}><h2>{section.title}</h2><div style={{whiteSpace:"pre-wrap",lineHeight:1.8}}>{section.body}</div></section>) : null}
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
      {theme.id === "driving" ? <section className="public-store-section inganathi-tablet-classroom"><div className="inganathi-classroom-heading"><span className="public-store-eyebrow">SMART LEARNING · K53 PREPARATION</span><h2>Study smart. Practise with tablets.<br/><em>Get ready for your Learner’s Licence.</em></h2><p>Learn road signs, rules and essential learner knowledge in a guided classroom, with digital study tools to help you practise and build confidence.</p></div><div className="inganathi-classroom-gallery"><figure><img src="/images/inganathi/Inganathi%20Driving%20Academy%20Classroom%20Training.png" alt="Inganathi learners studying together in their driving academy classroom"/><figcaption>Learn together in the classroom</figcaption></figure><figure><img src="/images/inganathi/K53%20Classroom%20Driving%20Academy%20Training.png" alt="Driving instructor teaching learners K53 road signs and rules"/><figcaption>Understand K53 road signs and rules</figcaption></figure><figure><img src="/images/inganathi/Student%20with%20tablet.png" alt="Learner practising K53 questions on a tablet"/><figcaption>Practise and prepare with tablets</figcaption></figure><figure><img src="/images/inganathi/Get%20Ready%20Test.png" alt="Inganathi Get Ready Test learner licence preparation"/><figcaption>Get ready for your learner’s licence test</figcaption></figure></div></section> : null}
      {theme.id === "driving" ? <BookingEnquiryForm storeSlug={slug}/> : null}
      {theme.id === "driving" ? <section className="public-store-section driving-school-options" id="driving-school-options">
        <div className="public-store-section-heading"><div><span className="public-store-eyebrow">START YOUR JOURNEY</span><h2>Choose how we can help</h2></div><Link href={`/s/${slug}/collections`}>Visit Shop →</Link></div>
        <div className="inganathi-service-categories">
          <div className="inganathi-service-category"><header><span>01</span><div><h3>Driving Lessons</h3><p>Choose the vehicle and transmission for your learning journey.</p></div></header><div className="inganathi-service-cards">
            <Link className="inganathi-service-card" href="#booking-enquiry-form"><span className="vehicle-art"><img src="/images/inganathi/Code%208%20Automatic.png" alt="Code 8 automatic driving lesson vehicle" /></span><span className="inganathi-service-tag">CODE 8 · AUTOMATIC</span><h4>Small Car — Automatic</h4><p>Driving lessons in a small automatic car.</p><strong>Contact Inganathi for pricing <b>↗</b></strong></Link>
            <Link className="inganathi-service-card" href="#booking-enquiry-form"><span className="vehicle-art"><img src="/images/inganathi/Code%208%20Manual.png" alt="Code 8 manual driving lesson vehicle" /></span><span className="inganathi-service-tag">CODE 8 · MANUAL</span><h4>Small Car — Manual</h4><p>Driving lessons in a small manual car.</p><strong>Contact Inganathi for pricing <b>↗</b></strong></Link>
          </div></div>
          <div className="inganathi-service-category"><header><span>02</span><div><h3>Truck Driving Lessons</h3><p>Training options for heavier vehicle licences.</p></div></header><div className="inganathi-service-cards">
            <Link className="inganathi-service-card" href="#booking-enquiry-form"><span className="vehicle-art"><img src="/images/inganathi/Code%2010.png" alt="Code 10 truck driving lesson vehicle" /></span><span className="inganathi-service-tag">CODE 10</span><h4>Code 10 Truck</h4><p>Driving lessons and preparation for Code 10.</p><strong>Contact Inganathi for pricing <b>↗</b></strong></Link>
            <Link className="inganathi-service-card" href="#booking-enquiry-form"><span className="vehicle-art"><img src="/images/inganathi/Code%2014.png" alt="Code 14 truck driving lesson vehicle" /></span><span className="inganathi-service-tag">CODE 14</span><h4>Code 14 Truck</h4><p>Driving lessons and preparation for Code 14.</p><strong>Contact Inganathi for pricing <b>↗</b></strong></Link>
          </div></div>
          <div className="inganathi-service-category"><header><span>03</span><div><h3>Vehicle Hire</h3><p>Ask about a vehicle for your test or other hire needs.</p></div></header><div className="inganathi-service-cards">
            <Link className="inganathi-service-card" href="#booking-enquiry-form"><span className="vehicle-art"><img src="/images/inganathi/Code%208%20Automatic.png" alt="Car hire vehicle" /></span><span className="inganathi-service-tag">CAR HIRE</span><h4>Car Hire</h4><p>Enquire about car hire for your driving test.</p><strong>Contact Inganathi for pricing <b>↗</b></strong></Link>
            <Link className="inganathi-service-card" href="#booking-enquiry-form"><span className="vehicle-art"><img src="/images/inganathi/Code%208%20Manual.png" alt="Small car hire vehicle" /></span><span className="inganathi-service-tag">SMALL CAR HIRE</span><h4>Small Car Hire</h4><p>Ask about hiring a small car to suit your needs.</p><strong>Contact Inganathi for pricing <b>↗</b></strong></Link>
          </div></div>
        </div>
      </section> : null}
      {collections?.length ? <section className="public-store-section"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">{sectionLabels.browse}</span><h2>{sectionLabels.collections}</h2></div><Link href={`/s/${slug}/collections`}>View all →</Link></div><div className="public-collection-grid">{collections.slice(0,3).map((collection)=><Link className="public-collection-card" href={`/s/${slug}/collections/${collection.slug}`} key={collection.id}><h3>{collection.name}</h3><p>{collection.description || "Explore this collection."}</p></Link>)}</div></section>:null}
      {theme.id === "driving" ? <section className="public-store-section">
        <div className="public-store-section-heading"><div><span className="public-store-eyebrow">OUR SERVICES</span><h2>Knowledge. Practice. Confidence.</h2></div><Link href="#booking-enquiry-form">Ask about a service ↗</Link></div>
        <div className="inganathi-services-copy-grid">
          <article><span>01 · LEARN</span><h3>Learner’s Licence Lessons</h3><p>Learn road rules, signs and essential knowledge with guided preparation for your learner’s certificate.</p></article>
          <article><span>02 · BUILD SKILLS</span><h3>Code 8, Code 10 & Code 14 Driving Lessons</h3><p>Beginner-friendly and practical driver training, including manual and automatic small-car lessons.</p></article>
          <article><span>03 · GET TEST-READY</span><h3>Driving Test Vehicle Hire</h3><p>Ask about car and truck hire options to support your driving test and your next step.</p></article>
          <article><span>04 · SPECIAL SUPPORT</span><h3>Student & Employee Packages</h3><p>Enquire about special packages for students, retail employees and other learner groups.</p></article>
          <article><span>05 · PERSONAL SUPPORT</span><h3>Professional, Friendly Service</h3><p>Get helpful guidance from a team focused on safer drivers and stronger communities.</p></article>
          <article><span>06 · PRICING</span><h3>Service Enquiries</h3><p>All prices are confirmed by Inganathi. Contact us for pricing, availability and booking arrangements.</p></article>
        </div>
      </section> : <section className="public-store-section"><div className="public-store-section-heading"><div><span className="public-store-eyebrow">{sectionLabels.featured}</span><h2>{sectionLabels.products}</h2></div></div>
        {products?.length ? <div className="public-product-grid">{(visibleProducts as PublicProduct[]).map((product)=><ProductCard key={product.id} store={store} product={product} imageUrl={imageByProduct.get(product.id)}/>)}</div>:<div className="public-store-empty">This store is getting its products ready. Please check back soon.</div>}
      </section>}
      {theme.id === "driving" ? <section className="public-store-section inganathi-final-cta"><span>YOUR FUTURE IS IN YOUR HANDS</span><h2>Ready to take the wheel?</h2><p>Let’s help you take the next step with knowledge, confidence and purpose.</p><Link className="inganathi-primary-cta" href="#booking-enquiry-form">Make an enquiry <span>↗</span></Link></section> : null}
    </StorefrontShell>
  );
}
