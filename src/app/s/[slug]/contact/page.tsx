import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell } from "@/components/storefront";
import BookingEnquiryForm from "../booking-enquiry-form";

export default async function StoreContactPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: store } = await supabase.from("storefront_stores").select("*").eq("slug", slug).maybeSingle();
  if (!store) notFound();
  return <StorefrontShell store={store}>
    <section className="public-store-section">
      <span className="public-store-eyebrow">VISIT · CALL · CONNECT</span>
      <h1 style={{fontSize:"clamp(36px,5vw,58px)",margin:"16px 0"}}>Contact Inganathi</h1>
      <p>Find us at Mthatha LoveLife Y. Center. Speak to our team about learner’s licence preparation, driving lessons and vehicle hire.</p>
      <div className="inganathi-services-copy-grid" style={{marginTop:28}}>
        <article><span>VISIT US</span><h3>Mthatha LoveLife Y. Center</h3><p>Find Inganathi Driving Academy at the LoveLife Y. Center in Mthatha.</p></article>
        <article><span>CALL THE OFFICE</span><h3>047 110 9117<br/>047 531 1013</h3><p>Call for service details, pricing and booking arrangements.</p></article>
        <article><span>WHATSAPP</span><h3>071 326 4047</h3><p>Message us directly to ask about lessons, learner’s licence preparation or vehicle hire.</p><a href="https://wa.me/27713264047" target="_blank" rel="noopener noreferrer">Start WhatsApp chat ↗</a></article>
      </div>
    </section>
    <BookingEnquiryForm storeSlug={slug}/>
  </StorefrontShell>;
}
