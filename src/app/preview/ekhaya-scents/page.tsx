"use client";

import { useMemo, useState } from "react";

const products = [
  { name: "ISIBINDI", subtitle: "The Scent of Courage", price: "R249", category: "Origin • Signature fragrance", notes: { top: "Pineapple, bergamot, blackcurrant", heart: "Birch, jasmine, rose", base: "Musk, oakmoss, amber, vanilla" } },
  { name: "UMOYA", subtitle: "The Scent of Spirit", price: "R249", category: "Origin • Signature fragrance", notes: { top: "Bergamot, lemon, pepper", heart: "Lavender, geranium, patchouli", base: "Ambroxan, cedar, vetiver" } },
  { name: "AMANDLA", subtitle: "The Scent of Strength", price: "R249", category: "Origin • Signature fragrance", notes: { top: "Grapefruit, mandarin, marine accords", heart: "Bay leaf, jasmine", base: "Guaiac wood, patchouli, ambergris" } },
  { name: "ULONWABO", subtitle: "The Scent of Happiness", price: "R249", category: "Origin • Signature fragrance", notes: { top: "Pear, blackcurrant", heart: "Iris, jasmine, orange blossom", base: "Praline, vanilla, patchouli, tonka bean" } },
  { name: "UBULUMKO", subtitle: "The Scent of Wisdom", price: "R249", category: "Origin • Signature fragrance", notes: { top: "Pink pepper, orange blossom", heart: "Coffee, jasmine, bitter almond", base: "Vanilla, patchouli, cedar" } },
  { name: "UBUNONO", subtitle: "The Scent of Elegance", price: "R249", category: "Origin • Signature fragrance", notes: { top: "Almond, coffee, bergamot", heart: "Tuberose, jasmine, orange blossom", base: "Tonka bean, cacao, vanilla, sandalwood" } },
  { name: "Car Perfume", subtitle: "Bring your signature scent along", price: "R50", category: "Car fragrance" },
  { name: "Reed Diffuser", subtitle: "150ml • Fragrance for your space", price: "R299", category: "Home fragrance" },
  { name: "Linen Spray", subtitle: "250ml • A fresh touch for fabrics", price: "R149", category: "Home fragrance" },
];

const filters = ["All", "Origin", "Car fragrance", "Home fragrance"];

export default function EkhayaScentsPreview() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState<(typeof products)[number] | null>(null);
  const visible = useMemo(() => products.filter((p) => {
    const matchesFilter = filter === "All" || (filter === "Origin" ? p.name === p.name.toUpperCase() && Boolean(p.notes) : p.category === filter);
    const matchesSearch = [p.name, p.subtitle, p.category, p.notes?.top, p.notes?.heart, p.notes?.base].some((v) => v?.toLowerCase().includes(search.toLowerCase()));
    return matchesFilter && matchesSearch;
  }), [filter, search]);

  return (
    <main style={{ minHeight: "100vh", background: "#151411", color: "#f5efe2", fontFamily: "Arial, sans-serif" }}>
      <header style={{ padding: "24px 6%", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #393329", flexWrap: "wrap", gap: 16 }}>
        <div><span style={{ letterSpacing: 5, color: "#c3a46c", fontSize: 12 }}>EKHAYA SCENTS</span><div style={{ fontSize: 22, letterSpacing: 2, marginTop: 5 }}>ORIGIN</div></div>
        <nav style={{ display: "flex", gap: 24, fontSize: 13 }}><a href="#collection" style={{ color: "#f5efe2" }}>Collection</a><a href="#story" style={{ color: "#f5efe2" }}>Our story</a></nav>
      </header>
      <section id="story" style={{ padding: "90px 6% 100px", background: "linear-gradient(120deg,#171512 55%,#30291f)", borderBottom: "1px solid #393329" }}>
        <p style={{ color: "#c3a46c", letterSpacing: 4, fontSize: 12 }}>SIGNATURE FRAGRANCES • SOUTH AFRICA</p>
        <h1 style={{ fontFamily: "Georgia, serif", fontSize: "clamp(48px,8vw,96px)", fontWeight: 400, lineHeight: 1.02, maxWidth: 780, margin: "24px 0" }}>The Scent<br/><em style={{ color: "#c3a46c" }}>of Origin.</em></h1>
        <p style={{ maxWidth: 560, lineHeight: 1.8, color: "#c8c0b3" }}>Discover signature fragrances and home scents inspired by identity, memory and the moments that make us who we are.</p>
        <a href="#collection" style={{ display: "inline-block", marginTop: 25, border: "1px solid #c3a46c", padding: "15px 24px", color: "#c3a46c", textDecoration: "none", letterSpacing: 1 }}>EXPLORE THE COLLECTION ↓</a>
      </section>
      <section id="collection" style={{ padding: "65px 6%" }}>
        <p style={{ color: "#c3a46c", letterSpacing: 3, fontSize: 11 }}>THE COLLECTION</p>
        <h2 style={{ fontFamily: "Georgia, serif", fontWeight: 400, fontSize: 42, marginTop: 10 }}>Find your signature.</h2>
        <p style={{ color: "#c8c0b3", lineHeight: 1.7 }}>Explore the collection and discover each fragrance’s scent profile.</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, margin: "25px 0" }}>
          <input aria-label="Search products and scent notes" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search fragrance, category or scent note" style={{ flex: "1 1 260px", padding: 13, background: "#24221e", border: "1px solid #514735", color: "#f5efe2" }} />
          {filters.map((item) => <button key={item} onClick={() => setFilter(item)} style={{ padding: "12px 16px", border: "1px solid #c3a46c", background: filter === item ? "#c3a46c" : "transparent", color: filter === item ? "#151411" : "#c3a46c", cursor: "pointer" }}>{item}</button>)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 18, marginTop: 35 }}>
          {visible.map((p) => <article key={p.name} style={{ background: "#24221e", border: "1px solid #393329", padding: 24 }}>
            <div style={{ height: 190, display: "grid", placeItems: "center", background: "radial-gradient(ellipse,#4b4030,#211f1b)", color: "#c3a46c", fontFamily: "Georgia,serif", fontSize: 22, letterSpacing: 3 }}>ORIGIN</div>
            <p style={{ color: "#c3a46c", fontSize: 10, letterSpacing: 2, marginTop: 20 }}>{p.category.toUpperCase()}</p>
            <h3 style={{ letterSpacing: 2, marginBottom: 5 }}>{p.name}</h3>
            <p style={{ color: "#c8c0b3", fontSize: 13 }}>{p.subtitle}</p>
            <strong style={{ display: "block", marginTop: 18, color: "#c3a46c" }}>{p.price}</strong>
            {p.notes ? <button onClick={() => setSelected(p)} style={{ marginTop: 18, padding: "10px 0", border: 0, borderBottom: "1px solid #c3a46c", background: "transparent", color: "#c3a46c", cursor: "pointer" }}>Discover scent notes →</button> : null}
          </article>)}
        </div>
        {visible.length === 0 ? <p style={{ color: "#c8c0b3" }}>No products match. Try another search or category.</p> : null}
      </section>
      {selected ? <div role="dialog" aria-modal="true" aria-labelledby="scent-title" onClick={() => setSelected(null)} style={{ position: "fixed", inset: 0, zIndex: 10, background: "#000b", display: "grid", placeItems: "center", padding: 20 }}>
        <section onClick={(e) => e.stopPropagation()} style={{ width: "min(520px,100%)", maxHeight: "90vh", overflow: "auto", background: "#24221e", border: "1px solid #c3a46c", padding: 28 }}>
          <button onClick={() => setSelected(null)} aria-label="Close fragrance details" style={{ float: "right", background: "transparent", border: 0, color: "#c3a46c", fontSize: 22, cursor: "pointer" }}>×</button>
          <p style={{ color: "#c3a46c", letterSpacing: 2, fontSize: 11 }}>THE SCENT OF ORIGIN</p><h2 id="scent-title" style={{ fontFamily: "Georgia,serif", fontWeight: 400 }}>{selected.name}</h2><p style={{ color: "#c8c0b3" }}>{selected.subtitle}</p>
          <p><strong style={{ color: "#c3a46c" }}>Top notes</strong><br/>{selected.notes?.top}</p><p><strong style={{ color: "#c3a46c" }}>Heart notes</strong><br/>{selected.notes?.heart}</p><p><strong style={{ color: "#c3a46c" }}>Base notes</strong><br/>{selected.notes?.base}</p>
        </section>
      </div> : null}
      <footer style={{ padding: "30px 6%", borderTop: "1px solid #393329", color: "#9b9284", fontSize: 12, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <span>EKHAYA SCENTS • THE SCENT OF ORIGIN</span><span>Storefront concept preview • Powered by Ekhaya Hub</span>
      </footer>
    </main>
  );
}
