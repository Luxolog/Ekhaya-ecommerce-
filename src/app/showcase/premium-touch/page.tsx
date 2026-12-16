import Link from "next/link";
import PremiumTouchBooking from "./booking-calendar";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const services = [
  { number: "01", name: "Upholstery cleaning", copy: "Refresh sofas, chairs and fabric furniture with careful, detail-led cleaning.", tag: "HOME & BUSINESS" },
  { number: "02", name: "Carpet cleaning", copy: "Bring carpets back to life with a service tailored to the space and fabric.", tag: "DEEP CLEAN" },
  { number: "03", name: "Domestic cleaning", copy: "Reliable cleaning support for homes, apartments and move-in / move-out needs.", tag: "RESIDENTIAL" },
  { number: "04", name: "Commercial cleaning", copy: "Professional cleaning plans for offices, shops and business premises.", tag: "WORKPLACES" },
  { number: "05", name: "Sneaker care", copy: "A dedicated sneaker-care experience from Black Race Sneaker Wash.", tag: "SPECIALIST CARE" },
];

const capabilities = [
  ["Online bookings", "Customers choose a service, preferred date and time, and submit a booking request."],
  ["Booking calendar", "The business reviews appointments, manages availability and updates booking status."],
  ["Collection & delivery", "Capture customer addresses and show an estimated journey from the business's default address."],
  ["Retail catalogue", "List detergents, cleaning products and accessories alongside service offerings."],
  ["Inventory control", "Track retail stock quantities and manage product availability from the business workspace."],
  ["Customer & sales records", "Keep service requests, customer details and retail orders organised in one place."],
];

const retailExamples = [
  ["Laundry detergent", "Household cleaning"],
  ["Multi-purpose cleaner", "Surface care"],
  ["Carpet shampoo", "Carpet care"],
  ["Upholstery cleaner", "Fabric care"],
  ["Cleaning accessories", "Tools & supplies"],
];

export default async function PremiumTouchShowcasePage() {
  // This route is an intentionally public showcase for one business. Read only the store settings server-side
  // so its owner-supplied billboard can be previewed while the underlying store remains a draft.
  const supabase = createAdminClient();
  const { data: store } = await supabase.from("stores").select("id,settings,status").eq("slug", "premium-touch-cleaners").maybeSingle();
  const { data: publishedServices } = store
    ? await supabase.from("products").select("id,name,metadata,price").eq("store_id", store.id).eq("status", "published").in("product_type", ["service", "booking"]).order("created_at", { ascending: true })
    : { data: [] };
  const settings = store?.settings && typeof store.settings === "object" && !Array.isArray(store.settings) ? store.settings as { storefront?: { billboardPath?: string | null } } : {};
  const billboardPath = settings.storefront?.billboardPath ?? null;
  const billboardUrl = billboardPath ? supabase.storage.from("store-assets").getPublicUrl(billboardPath).data.publicUrl : null;
  const bookingServices = (publishedServices ?? []).map((item) => {
    const metadata = item.metadata && typeof item.metadata === "object" && !Array.isArray(item.metadata)
      ? item.metadata as Record<string, unknown> : {};
    return { id: item.id, name: item.name, brandCode: typeof metadata.brand_code === "string" ? metadata.brand_code : "premium_touch" };
  });
  const bookingReady = store?.status === "published" && bookingServices.length > 0;
  const formatServicePrice = (name: string) => {
    const product = (publishedServices ?? []).find((item) => item.name.toLowerCase() === name.toLowerCase());
    if (product?.price == null) return null;
    return new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 }).format(Number(product.price));
  };
  const sneakerWashPrice = (publishedServices ?? []).find((item) => item.name.toLowerCase().includes("sneaker"))?.price;
  return (
    <main style={{ background: "#f7f7f5", color: "#101b2b", minHeight: "100vh" }}>
      <div style={{ background: "#08172a", color: "#fff", padding: "12px 6vw", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
        <span style={{ fontSize: 11, fontWeight: 900, letterSpacing: ".2em" }}>EKHAYA HUB · BUSINESS SHOWCASE</span>
        <span style={{ fontSize: 11, color: "#d9e0e8" }}>CUSTOMER PREVIEW · {bookingReady ? "ONLINE BOOKINGS OPEN" : "ONLINE BOOKINGS ACTIVATING"}</span>
      </div>

      <header style={{ padding: "24px 6vw", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 18, flexWrap: "wrap", borderBottom: "1px solid #e5e6e7", background: "#fff" }}>
        <Link href="/showcase/premium-touch" style={{ color: "#101b2b", textDecoration: "none", fontWeight: 950, letterSpacing: ".08em" }}>
          <span style={{ display: "inline-grid", placeItems: "center", background: "#101b2b", color: "#f5c52d", width: 38, height: 38, marginRight: 10, fontSize: 20 }}>PT</span>
          PREMIUM TOUCH <span style={{ color: "#d52d25" }}>CLEANERS</span>
        </Link>
        <nav style={{ display: "flex", gap: 20, flexWrap: "wrap", fontSize: 13, fontWeight: 750 }}>
          <a href="#services" style={{ color: "inherit" }}>Services</a><a href="#sneakers" style={{ color: "inherit" }}>Sneaker care</a><a href="#shop" style={{ color: "inherit" }}>Shop Detergents</a><a href="#hub" style={{ color: "inherit" }}>Business tools</a>
        </nav>
      </header>

      {billboardUrl && (
        <section aria-label="Premium Touch Cleaners storefront billboard" style={{ width: "100%", background: "#e9ecef", borderBottom: "1px solid #e1e4e7" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={billboardUrl}
            alt="Premium Touch Cleaners promotional billboard"
            loading="eager"
            style={{ display: "block", width: "100%", height: "auto", maxHeight: 520, objectFit: "contain", margin: "0 auto" }}
          />
        </section>
      )}

      <section style={{ padding: "clamp(56px,9vw,112px) 7vw", background: "linear-gradient(115deg,#fff 0%,#f1f2f0 65%,#e5eaf0 100%)", display: "grid", gridTemplateColumns: "minmax(0,1.25fr) minmax(260px,.75fr)", gap: 44, alignItems: "center" }}>
        <div>
          <div style={{ color: "#d52d25", fontSize: 12, letterSpacing: ".25em", fontWeight: 950 }}>DOMESTIC · COMMERCIAL · UPHOLSTERY · CARPET CARE</div>
          <h1 style={{ fontFamily: "Georgia,serif", fontSize: "clamp(48px,7.5vw,94px)", lineHeight: .96, letterSpacing: "-.045em", margin: "24px 0" }}>Premium service.<br/>Immaculate results.</h1>
          <p style={{ fontSize: 19, lineHeight: 1.7, color: "#56616e", maxWidth: 660 }}>A professional cleaning experience for homes, workplaces and the things you value. Based in East London.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 30 }}>
            <a href="https://wa.me/27603932943?text=Hello%20Premium%20Touch%20Cleaners%2C%20I%20would%20like%20to%20request%20a%20booking." style={{ padding: "15px 22px", background: "#d52d25", color: "#fff", textDecoration: "none", fontWeight: 850, borderRadius: 4 }}>Request a booking ↗</a>
            <a href="#hub" style={{ padding: "15px 22px", border: "1px solid #101b2b", color: "#101b2b", textDecoration: "none", fontWeight: 850, borderRadius: 4 }}>Explore business features</a>
          </div>
          <p style={{ color: "#707a85", fontSize: 12, marginTop: 16 }}>Use the online booking calendar below. WhatsApp remains available for general enquiries.</p>
        </div>
        <aside style={{ background: "#101b2b", color: "#fff", padding: 32, borderRadius: 8, boxShadow: "0 24px 70px #101b2b24" }}>
          <div style={{ color: "#f04438", letterSpacing: ".2em", fontSize: 11, fontWeight: 900 }}>THE PREMIUM TOUCH STANDARD</div>
          <div style={{ fontFamily: "Georgia,serif", fontSize: 38, lineHeight: 1.1, margin: "18px 0" }}>Clean spaces.<br/>Better places.</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 28 }}>
            {["Professional","Reliable","Detail oriented","Customer focused"].map((v) => <div key={v} style={{ borderTop: "2px solid #f04438", paddingTop: 10, fontSize: 13 }}>{v}</div>)}
          </div>
          <div style={{ borderTop: "1px solid #ffffff33", marginTop: 30, paddingTop: 18, lineHeight: 1.8, color: "#e1e6ec", fontSize: 14 }}>East London<br/>060 393 2943<br/>mabindaa@gmail.com</div>
        </aside>
      </section>

      <section id="services" style={{ padding: "76px 7vw" }}>
        <div style={{ color: "#d52d25", fontSize: 11, fontWeight: 950, letterSpacing: ".24em" }}>CLEANING SERVICES</div>
        <h2 style={{ font: "clamp(38px,5vw,60px) Georgia,serif", margin: "14px 0 34px" }}>Care for every space.</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 16 }}>
          {services.filter((s) => s.name !== "Sneaker care").map((s) => <article key={s.number} style={{ background: "#fff", border: "1px solid #e3e4e3", padding: 25, borderRadius: 6 }}>
            <div style={{ color: "#d52d25", fontSize: 12, fontWeight: 900 }}>{s.number} / {s.tag}</div><h3 style={{ font: "27px Georgia,serif", margin: "22px 0 10px" }}>{s.name}</h3><p style={{ color: "#626d78", lineHeight: 1.7 }}>{s.copy}</p>{formatServicePrice(s.name) && <div style={{ color: "#101b2b", fontSize: 20, fontWeight: 900, marginTop: 14 }}>{formatServicePrice(s.name)}</div>}
            <a href={`https://wa.me/27603932943?text=${encodeURIComponent(`Hello Premium Touch Cleaners, I would like to book ${s.name}.`)}`} style={{ display: "inline-block", color: "#c72b25", fontWeight: 850, marginTop: 12 }}>Request this service ↗</a>
          </article>)}
        </div>
      </section>

      <section id="sneakers" style={{ padding: "72px 7vw", background: "#101b2b", color: "#fff", display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(260px,.8fr)", gap: 36, alignItems: "center" }}>
        <div><div style={{ color: "#f04438", fontWeight: 950, letterSpacing: ".22em", fontSize: 11 }}>A SPECIALIST BRAND</div><h2 style={{ font: "clamp(42px,6vw,68px) Georgia,serif", margin: "14px 0" }}>BLACK RACE<br/>SNEAKER WASH</h2><p style={{ color: "#d5dce5", lineHeight: 1.8, maxWidth: 620 }}>A dedicated sneaker-care identity within the Premium Touch business, with its own service menu, booking durations, pricing and customer instructions configured in Hub.</p>{sneakerWashPrice != null && <div style={{ color: "#f5c52d", fontSize: 24, fontWeight: 900, marginTop: 12 }}>{new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 }).format(Number(sneakerWashPrice))}</div>}<a href="https://wa.me/27603932943?text=Hello%20Black%20Race%20Sneaker%20Wash%2C%20I%20would%20like%20to%20book%20sneaker%20care." style={{ display: "inline-block", marginTop: 16, background: "#f04438", color: "#fff", textDecoration: "none", padding: "14px 20px", fontWeight: 850 }}>Request sneaker care ↗</a></div>
        <div style={{ border: "1px solid #ffffff44", borderRadius: 8, padding: 28 }}><div style={{ color: "#f04438", fontWeight: 900, fontSize: 12, letterSpacing: ".18em" }}>SERVICE MENU CONCEPT</div>{["Standard sneaker clean","Deep sneaker clean","Sneaker whitening","Premium restoration"].map((v,i)=><div key={v} style={{ padding: "17px 0", borderBottom: "1px solid #ffffff2a", display: "flex", justifyContent: "space-between", gap: 12 }}><span>{v}</span><span style={{ color: "#f5c52d" }}>0{i+1}</span></div>)}<p style={{ color: "#aeb9c5", fontSize: 12, marginTop: 16 }}>Illustrative service menu. Prices and turnaround times are confirmed with the business before activation.</p></div>
      </section>

      <section id="shop" style={{ padding: "76px 7vw", background: "#fff" }}>
        <div style={{ color: "#d52d25", fontSize: 11, fontWeight: 950, letterSpacing: ".24em" }}>SHOP DETERGENTS</div>
        <h2 style={{ font: "clamp(38px,5vw,60px) Georgia,serif", margin: "14px 0" }}>Shop detergents.</h2>
        <p style={{ maxWidth: 700, color: "#5c6772", lineHeight: 1.7 }}>The same storefront can sell physical cleaning products as well as services. Stock, product images, prices and availability are managed from the merchant workspace.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 14, marginTop: 28 }}>
          {retailExamples.map(([name,category],i)=><article key={name} style={{ background: "#f7f7f5", border: "1px solid #e5e6e5", padding: 20, borderRadius: 6 }}><div style={{ background: "#e9ecef", height: 112, display: "grid", placeItems: "center", color: "#a1a9b2", fontSize: 32 }}>✳</div><div style={{ color: "#d52d25", fontSize: 10, letterSpacing: ".14em", fontWeight: 900, marginTop: 15 }}>{category}</div><h3 style={{ margin: "8px 0" }}>{name}</h3><div style={{ fontSize: 11, color: "#78828c" }}>DEMO CATALOGUE EXAMPLE</div></article>)}
        </div>
        <p style={{ fontSize: 12, color: "#78828c", marginTop: 18 }}>These are illustrative product categories, not confirmed stock or prices.</p>
      </section>

      <section id="booking" style={{ padding: "72px 7vw", background: "#fff", borderTop: "1px solid #e4e6e8" }}>
        <div style={{ color: "#d52d25", fontSize: 11, fontWeight: 950, letterSpacing: ".24em" }}>ONLINE APPOINTMENTS</div>
        <h2 style={{ font: "clamp(38px,5vw,60px) Georgia,serif", margin: "14px 0" }}>Book directly with Premium Touch.</h2>
        <p style={{ color: "#596570", lineHeight: 1.7, maxWidth: 720, marginBottom: 24 }}>Choose your service, select a date and available time, then send your details and service address. Your request goes to Premium Touch for confirmation.</p>
        {bookingReady ? <PremiumTouchBooking services={bookingServices} /> : <div style={{ border: "1px solid #e1e4e7", background: "#f7f7f5", borderRadius: 8, padding: 24, maxWidth: 900 }}><strong>Online bookings are being prepared.</strong><p style={{ color: "#596570", lineHeight: 1.7, marginBottom: 0 }}>The business storefront and at least one service listing must be published before customers can see real appointment availability. The merchant can publish the store and service listings from the dashboard when ready.</p></div>}
      </section>

      <section id="hub" style={{ padding: "78px 7vw", background: "#eef0f2" }}>
        <div style={{ color: "#d52d25", fontSize: 11, fontWeight: 950, letterSpacing: ".24em" }}>POWERED BY EKHAYA HUB</div>
        <h2 style={{ font: "clamp(38px,5vw,60px) Georgia,serif", margin: "14px 0 12px" }}>More than a website.</h2>
        <p style={{ color: "#596570", lineHeight: 1.7, maxWidth: 700 }}>A business workspace to manage the customer journey, services, bookings and retail operations in one place.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(245px,1fr))", gap: 14, marginTop: 30 }}>
          {capabilities.map(([title,copy],i)=><article key={title} style={{ background: "#fff", padding: 24, borderRadius: 6, borderTop: "3px solid #d52d25" }}><div style={{ color: "#d52d25", fontWeight: 950, fontSize: 11 }}>0{i+1} / HUB FEATURE</div><h3 style={{ font: "25px Georgia,serif", margin: "14px 0 8px" }}>{title}</h3><p style={{ color: "#626d78", lineHeight: 1.7, margin: 0 }}>{copy}</p></article>)}
        </div>
        <div style={{ background: "#101b2b", color: "#fff", padding: 28, borderRadius: 8, marginTop: 28, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
          <div><strong style={{ font: "26px Georgia,serif" }}>See how your business could run on Hub.</strong><div style={{ color: "#c4ced8", marginTop: 8, fontSize: 13 }}>This showcase demonstrates the proposed setup. Live activation follows onboarding and configuration.</div></div>
          <a href="https://wa.me/27603932943?text=Hello%20Premium%20Touch%2C%20I%20would%20like%20to%20see%20the%20Ekhaya%20Hub%20business%20setup." style={{ background: "#f5c52d", color: "#101b2b", padding: "14px 18px", textDecoration: "none", fontWeight: 900, borderRadius: 4 }}>Discuss this setup ↗</a>
        </div>
      </section>
      <footer style={{ background: "#08172a", color: "#d7dee6", padding: "28px 7vw", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12, fontSize: 13 }}><span>PREMIUM TOUCH CLEANERS · EAST LONDON</span><span>060 393 2943 · mabindaa@gmail.com</span><span>Website concept powered by Ekhaya Hub</span></footer>
    </main>
  );
}
