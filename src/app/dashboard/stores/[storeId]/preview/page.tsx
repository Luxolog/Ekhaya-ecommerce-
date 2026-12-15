import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const serviceCards = [
  { name: "Upholstery Cleaning", detail: "Careful cleaning for upholstered furniture and fabric seating.", icon: "▱" },
  { name: "Carpet Cleaning", detail: "Deep carpet care for homes and business spaces.", icon: "▤" },
  { name: "Commercial Cleaning", detail: "Cleaning services for offices and commercial premises.", icon: "▥" },
  { name: "Domestic Cleaning", detail: "Professional cleaning support for your home.", icon: "⌂" },
  { name: "Sneaker Care", detail: "A dedicated sneaker-care offering from Black Race Sneaker Wash.", icon: "◈" },
];

export default async function PremiumTouchPreviewPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: store } = await supabase.from("stores")
    .select("id,name,slug,description,status,owner_user_id")
    .eq("id", storeId).maybeSingle();
  if (!store) notFound();
  if (store.owner_user_id !== user.id) notFound();

  const { data: products } = await supabase.from("products")
    .select("id,name,slug,description,category,product_type,price,status,metadata")
    .eq("store_id", storeId).eq("status", "published").order("name");

  const retailProducts = (products ?? []).filter((item) => item.product_type === "physical");
  const publishedServices = (products ?? []).filter((item) => item.product_type === "service" || item.product_type === "booking");

  return (
    <main style={{ minHeight: "100vh", background: "#f6f5f2", color: "#101b2b" }}>
      <div style={{ background: "#08172a", color: "#fff", padding: "12px 5vw", display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center" }}>
        <span style={{ letterSpacing: ".16em", fontSize: 12, fontWeight: 800 }}>PREVIEW MODE · NOT PUBLIC</span>
        <Link href={`/dashboard/stores/${storeId}`} style={{ color: "#fff", textDecoration: "none" }}>← Back to store dashboard</Link>
      </div>
      <section style={{ padding: "72px 7vw 64px", background: "linear-gradient(120deg,#fff 0%,#f3f3f1 64%,#e8edf2 100%)", display: "grid", gridTemplateColumns: "minmax(0,1.3fr) minmax(260px,.7fr)", gap: 36, alignItems: "center" }}>
        <div>
          <div style={{ color: "#d52d25", fontWeight: 900, letterSpacing: ".22em", fontSize: 12 }}>PREMIUM TOUCH CLEANERS · EAST LONDON</div>
          <h1 style={{ fontFamily: "Georgia,serif", fontSize: "clamp(46px,7vw,86px)", lineHeight: .98, margin: "20px 0" }}>Premium service.<br/>Immaculate results.</h1>
          <p style={{ maxWidth: 640, color: "#4c5662", fontSize: 19, lineHeight: 1.65 }}>Professional domestic, commercial, upholstery and carpet cleaning. A cleaner space makes a better place.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 28 }}>
            <a href="#services" style={{ background: "#d52d25", color: "#fff", padding: "14px 22px", borderRadius: 4, textDecoration: "none", fontWeight: 800 }}>Explore services</a>
            <a href="#retail" style={{ border: "1px solid #101b2b", color: "#101b2b", padding: "14px 22px", borderRadius: 4, textDecoration: "none", fontWeight: 800 }}>Cleaning products</a>
          </div>
        </div>
        <div style={{ background: "#101b2b", color: "#fff", padding: 30, borderRadius: 8, boxShadow: "0 20px 60px #101b2b22" }}>
          <div style={{ color: "#f04438", fontSize: 12, letterSpacing: ".2em", fontWeight: 900 }}>OUR PROMISE</div>
          <div style={{ fontFamily: "Georgia,serif", fontSize: 34, margin: "16px 0" }}>Clean spaces.<br/>Better places.</div>
          <ul style={{ paddingLeft: 20, lineHeight: 2, color: "#e2e7ed" }}><li>Professional</li><li>Reliable</li><li>Detail oriented</li><li>Customer focused</li></ul>
          <div style={{ borderTop: "1px solid #ffffff33", paddingTop: 18, marginTop: 18, fontWeight: 800 }}>Call 060 393 2943</div>
          <div style={{ color: "#cbd3dc", marginTop: 8 }}>mabindaa@gmail.com</div>
        </div>
      </section>
      <section id="services" style={{ padding: "64px 7vw" }}>
        <div style={{ color: "#d52d25", letterSpacing: ".2em", fontWeight: 900, fontSize: 12 }}>WHAT WE DO</div>
        <h2 style={{ font: "clamp(34px,5vw,54px) Georgia,serif", margin: "12px 0 28px" }}>Cleaning services</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16 }}>
          {serviceCards.map((service) => <article key={service.name} style={{ background: "#fff", padding: 24, border: "1px solid #e0e2e5", borderRadius: 8 }}>
            <div style={{ color: "#d52d25", fontSize: 28 }}>{service.icon}</div>
            <h3 style={{ fontSize: 20, margin: "16px 0 8px" }}>{service.name}</h3>
            <p style={{ color: "#626c77", lineHeight: 1.6 }}>{service.detail}</p>
          </article>)}
        </div>
        <p style={{ color: "#65707d", marginTop: 18 }}>Online booking and service-area details will be enabled when service prices, durations and operating hours are confirmed.</p>
        {publishedServices.length > 0 ? <div style={{ marginTop: 24, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12 }}>{publishedServices.map((p) => <article key={p.id} style={{ background: "#fff", padding: 18, borderRadius: 6 }}><strong>{p.name}</strong><p>{p.description}</p><span>R {Number(p.price).toFixed(2)}</span></article>)}</div> : null}
      </section>
      <section id="retail" style={{ padding: "56px 7vw", background: "#101b2b", color: "#fff" }}>
        <div style={{ color: "#f04438", letterSpacing: ".2em", fontWeight: 900, fontSize: 12 }}>SHOP THE CLEAN</div>
        <h2 style={{ font: "clamp(34px,5vw,54px) Georgia,serif", margin: "12px 0" }}>Cleaning products & detergents</h2>
        <p style={{ color: "#d5dce5", maxWidth: 650, lineHeight: 1.7 }}>The retail catalogue is part of this business too. Detergents and cleaning accessories will appear here as products, with stock and prices managed in the Hub dashboard.</p>
        {retailProducts.length ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 14, marginTop: 24 }}>{retailProducts.map((p) => <article key={p.id} style={{ background: "#fff", color: "#101b2b", padding: 20, borderRadius: 6 }}><strong>{p.name}</strong><p>{p.description}</p><strong>R {Number(p.price).toFixed(2)}</strong></article>)}</div> : <div style={{ border: "1px dashed #ffffff66", padding: 24, borderRadius: 8, marginTop: 24, color: "#d5dce5" }}>Retail section is ready. Add the confirmed detergent names, pack sizes, prices and stock to publish products here.</div>}
      </section>
      <footer style={{ padding: "28px 7vw", background: "#08172a", color: "#d5dce5", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <span>© Premium Touch Cleaners · East London</span><span>060 393 2943 · mabindaa@gmail.com</span>
      </footer>
    </main>
  );
}
