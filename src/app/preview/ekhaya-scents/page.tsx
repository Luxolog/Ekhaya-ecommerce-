"use client";

import { useMemo, useState } from "react";

const products = [
  { name: "ISIBINDI", subtitle: "The Scent of Courage", gender: "For Him", description: "A confident, refined fragrance with a fresh opening, a warm aromatic heart and a smooth woody finish.", price: "R249", category: "Origin • Signature fragrance", notes: { top: "Pineapple, bergamot, blackcurrant", heart: "Birch, jasmine, rose", base: "Musk, oakmoss, amber, vanilla" } },
  { name: "UMOYA", subtitle: "The Scent of Spirit", gender: "For Him", description: "Fresh, powerful and unmistakably masculine, balancing bright citrus with aromatic spice and a deep amber-woody dry-down.", price: "R249", category: "Origin • Signature fragrance", notes: { top: "Bergamot, lemon, pepper", heart: "Lavender, geranium, patchouli", base: "Ambroxan, cedar, vetiver" } },
  { name: "AMANDLA", subtitle: "The Scent of Strength", gender: "For Him", description: "An energetic aquatic-woody profile that opens fresh and vibrant before settling into a warm, confident base.", price: "R249", category: "Origin • Signature fragrance", notes: { top: "Grapefruit, mandarin, marine accords", heart: "Bay leaf, jasmine", base: "Guaiac wood, patchouli, ambergris" } },
  { name: "ULONWABO", subtitle: "The Scent of Happiness", gender: "For Her", description: "A luminous gourmand floral built around soft florals, sweet praline and a warm vanilla-patchouli finish.", price: "R249", category: "Origin • Signature fragrance", notes: { top: "Pear, blackcurrant", heart: "Iris, jasmine, orange blossom", base: "Praline, vanilla, patchouli, tonka bean" } },
  { name: "UBULUMKO", subtitle: "The Scent of Wisdom", gender: "For Her", description: "A seductive, sophisticated fragrance where rich coffee and white florals meet a smooth, sweet vanilla base.", price: "R249", category: "Origin • Signature fragrance", notes: { top: "Pink pepper, orange blossom", heart: "Coffee, jasmine, bitter almond", base: "Vanilla, patchouli, cedar" } },
  { name: "UBUNONO", subtitle: "The Scent of Elegance", gender: "For Her", description: "A polished floral-gourmand composition with creamy almond, white florals and a warm tonka-cacao finish.", price: "R249", category: "Origin • Signature fragrance", notes: { top: "Almond, coffee, bergamot", heart: "Tuberose, jasmine, orange blossom", base: "Tonka bean, cacao, vanilla, sandalwood" } },
  { name: "Car Perfume", subtitle: "Bring your signature scent along", price: "R50", category: "Car fragrance" },
  { name: "Reed Diffuser", subtitle: "150ml • Fragrance for your space", price: "R299", category: "Home fragrance" },
  { name: "Linen Spray", subtitle: "250ml • A fresh touch for fabrics", price: "R149", category: "Home fragrance" },
];
const filters = ["All", "Origin", "For Him", "For Her", "Car fragrance", "Home fragrance"];

export default function EkhayaScentsPreview() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState<(typeof products)[number] | null>(null);
  const visible = useMemo(() => products.filter((p) => {
    const matchesFilter = filter === "All" || (filter === "Origin" ? Boolean(p.notes) : filter === "For Him" || filter === "For Her" ? p.gender === filter : p.category === filter);
    const matchesSearch = [p.name, p.subtitle, p.description, p.gender, p.category, p.notes?.top, p.notes?.heart, p.notes?.base].some((v) => v?.toLowerCase().includes(search.toLowerCase()));
    return matchesFilter && matchesSearch;
  }), [filter, search]);

  return (
    <main style={{ minHeight: "100vh", background: "#101713", color: "#f4f0e6", fontFamily: "Arial, sans-serif" }}>
      <div role="status" style={{ padding: "10px 6%", background: "#234b38", color: "#e5f3e8", fontSize: 12, letterSpacing: 0.4 }}>
        Storefront preview in progress — catalogue browsing is available; cart, checkout, account and order services are being integrated.
      </div>
      <header style={{ padding: "24px 6%", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #304238", flexWrap: "wrap", gap: 16 }}>
        <div><span style={{ letterSpacing: 5, color: "#9bc49b", fontSize: 12 }}>EKHAYA SCENTS</span><div style={{ fontSize: 24, letterSpacing: 3, marginTop: 5 }}>ORIGIN</div><small style={{ color: "#9bc49b", letterSpacing: 1 }}>THE SCENT OF ORIGIN</small></div>
        <nav aria-label="Store navigation" style={{ display: "flex", gap: 24, fontSize: 13, flexWrap: "wrap" }}><a href="#collection" style={{ color: "#f4f0e6" }}>Shop collection</a><a href="#story" style={{ color: "#f4f0e6" }}>Our story</a><a href="#help" style={{ color: "#f4f0e6" }}>Customer care</a></nav>
      </header>
      <section id="story" style={{ padding: "clamp(60px,9vw,110px) 6%", background: "radial-gradient(ellipse at 82% 45%,#254b36 0%,#18271e 28%,#101713 68%)", borderBottom: "1px solid #304238" }}>
        <p style={{ color: "#9bc49b", letterSpacing: 4, fontSize: 12 }}>SIGNATURE FRAGRANCES • SOUTH AFRICA</p>
        <h1 style={{ fontFamily: "Georgia, serif", fontSize: "clamp(48px,8vw,96px)", fontWeight: 400, lineHeight: 1.02, maxWidth: 780, margin: "24px 0" }}>The Scent<br/><em style={{ color: "#9bc49b" }}>of Origin.</em></h1>
        <p style={{ maxWidth: 560, lineHeight: 1.8, color: "#c9d3ca" }}>A collection of signature fragrances and home scents inspired by identity, memory and the moments that make us who we are. Find the scent that tells your story.</p>
        <a href="#collection" style={{ display: "inline-block", marginTop: 25, background: "#9bc49b", padding: "15px 24px", color: "#102016", textDecoration: "none", letterSpacing: 1, fontWeight: 700 }}>EXPLORE THE COLLECTION ↓</a>
      </section>
      <section id="collection" style={{ padding: "65px 6%" }}>
        <p style={{ color: "#9bc49b", letterSpacing: 3, fontSize: 11 }}>THE COLLECTION</p>
        <h2 style={{ fontFamily: "Georgia, serif", fontWeight: 400, fontSize: 42, marginTop: 10 }}>Find your signature.</h2>
        <p style={{ color: "#c9d3ca", lineHeight: 1.7 }}>Browse Origin signature perfumes, car fragrances and scents for your home.</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, margin: "25px 0" }}>
          <input aria-label="Search products and scent notes" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products, categories or scent notes" style={{ flex: "1 1 260px", padding: 13, background: "#1a2620", border: "1px solid #47614d", color: "#f4f0e6" }} />
          {filters.map((item) => <button key={item} onClick={() => setFilter(item)} style={{ padding: "12px 16px", border: "1px solid #9bc49b", background: filter === item ? "#9bc49b" : "transparent", color: filter === item ? "#102016" : "#b9d8bc", cursor: "pointer" }}>{item}</button>)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 18, marginTop: 35 }}>
          {visible.map((p) => <article key={p.name} style={{ background: "#1a2620", border: "1px solid #304238", padding: 24 }}>
            <div style={{ height: 190, display: "grid", placeItems: "center", background: "radial-gradient(ellipse,#3b6348,#17221b)", color: "#b9d8bc", fontFamily: "Georgia,serif", fontSize: 22, letterSpacing: 3 }}>ORIGIN</div>
            <p style={{ color: "#9bc49b", fontSize: 10, letterSpacing: 2, marginTop: 20 }}>{p.category.toUpperCase()}</p>
            <h3 style={{ letterSpacing: 2, marginBottom: 5 }}>{p.name}</h3>
            <p style={{ color: "#c9d3ca", fontSize: 13 }}>{p.subtitle}</p>
            <strong style={{ display: "block", marginTop: 18, color: "#b9d8bc" }}>{p.price}</strong>
            {p.notes ? <button onClick={() => setSelected(p)} style={{ marginTop: 18, padding: "10px 0", border: 0, borderBottom: "1px solid #9bc49b", background: "transparent", color: "#b9d8bc", cursor: "pointer" }}>Discover scent notes →</button> : <p style={{ color: "#9aa99c", fontSize: 12, marginTop: 18 }}>Product details and purchasing will be connected in the next build phase.</p>}
          </article>)}
        </div>
        {visible.length === 0 ? <p style={{ color: "#c9d3ca" }}>No products match. Try another search or category.</p> : null}
      </section>
      <section id="help" style={{ padding: "50px 6%", background: "#17221b", borderTop: "1px solid #304238" }}>
        <h2 style={{ fontFamily: "Georgia,serif", fontWeight: 400 }}>A fragrance for every moment.</h2>
        <p style={{ color: "#c9d3ca", lineHeight: 1.8, maxWidth: 650 }}>We are preparing the complete Ekhaya Scents experience in Ekhaya Hub, including customer accounts, secure checkout, order tracking, reseller services and supplier operations. This preview is for browsing and design review only.</p>
      </section>
      {selected ? <div role="dialog" aria-modal="true" aria-labelledby="scent-title" onClick={() => setSelected(null)} style={{ position: "fixed", inset: 0, zIndex: 10, background: "#000b", display: "grid", placeItems: "center", padding: 20 }}>
        <section onClick={(e) => e.stopPropagation()} style={{ width: "min(520px,100%)", maxHeight: "90vh", overflow: "auto", background: "#1a2620", border: "1px solid #9bc49b", padding: 28 }}>
          <button onClick={() => setSelected(null)} aria-label="Close fragrance details" style={{ float: "right", background: "transparent", border: 0, color: "#b9d8bc", fontSize: 22, cursor: "pointer" }}>×</button>
          <p style={{ color: "#9bc49b", letterSpacing: 2, fontSize: 11 }}>THE SCENT OF ORIGIN</p><h2 id="scent-title" style={{ fontFamily: "Georgia,serif", fontWeight: 400 }}>{selected.name}</h2><p style={{ color: "#c9d3ca" }}>{selected.subtitle}</p>
          {selected.description ? <p style={{ color: "#c9d3ca", lineHeight: 1.7 }}>{selected.description}</p> : null}
          {selected.gender ? <p style={{ color: "#9bc49b", fontSize: 11, letterSpacing: 1 }}>{selected.gender.toUpperCase()}</p> : null}
          <p><strong style={{ color: "#9bc49b" }}>Top notes</strong><br/>{selected.notes?.top}</p><p><strong style={{ color: "#9bc49b" }}>Heart notes</strong><br/>{selected.notes?.heart}</p><p><strong style={{ color: "#9bc49b" }}>Base notes</strong><br/>{selected.notes?.base}</p>
        </section>
      </div> : null}
      <footer style={{ padding: "30px 6%", borderTop: "1px solid #304238", color: "#9aa99c", fontSize: 12, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <span>EKHAYA SCENTS • THE SCENT OF ORIGIN</span><span>Storefront placeholder • Powered by Ekhaya Hub</span>
      </footer>
    </main>
  );
}
