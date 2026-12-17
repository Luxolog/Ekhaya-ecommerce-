import Link from "next/link";

const products = [
  { name: "ISIBINDI", subtitle: "The Scent of Courage", price: "R249", category: "Origin • Signature fragrance" },
  { name: "UMOYA", subtitle: "The Scent of Spirit", price: "R249", category: "Origin • Signature fragrance" },
  { name: "AMANDLA", subtitle: "The Scent of Strength", price: "R249", category: "Origin • Signature fragrance" },
  { name: "ULONWABO", subtitle: "The Scent of Happiness", price: "R249", category: "Origin • Signature fragrance" },
  { name: "UBULUMKO", subtitle: "The Scent of Wisdom", price: "R249", category: "Origin • Signature fragrance" },
  { name: "UBUNONO", subtitle: "The Scent of Elegance", price: "R249", category: "Origin • Signature fragrance" },
  { name: "Car Perfume", subtitle: "Bring your signature scent along", price: "R50", category: "Car fragrance" },
  { name: "Reed Diffuser", subtitle: "150ml • Fragrance for your space", price: "R299", category: "Home fragrance" },
  { name: "Linen Spray", subtitle: "250ml • A fresh touch for fabrics", price: "R149", category: "Home fragrance" },
];

export default function EkhayaScentsPreview() {
  return (
    <main style={{ minHeight: "100vh", background: "#151411", color: "#f5efe2", fontFamily: "Arial, sans-serif" }}>
      <header style={{ padding: "24px 6%", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #393329" }}>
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
        <p style={{ color: "#c8c0b3", lineHeight: 1.7 }}>A preview of the planned Ekhaya Scents merchant storefront on Ekhaya Hub.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 18, marginTop: 35 }}>
          {products.map((p) => <article key={p.name} style={{ background: "#24221e", border: "1px solid #393329", padding: 24 }}>
            <div style={{ height: 190, display: "grid", placeItems: "center", background: "radial-gradient(ellipse,#4b4030,#211f1b)", color: "#c3a46c", fontFamily: "Georgia,serif", fontSize: 22, letterSpacing: 3 }}>ORIGIN</div>
            <p style={{ color: "#c3a46c", fontSize: 10, letterSpacing: 2, marginTop: 20 }}>{p.category.toUpperCase()}</p>
            <h3 style={{ letterSpacing: 2, marginBottom: 5 }}>{p.name}</h3>
            <p style={{ color: "#c8c0b3", fontSize: 13 }}>{p.subtitle}</p>
            <strong style={{ display: "block", marginTop: 18, color: "#c3a46c" }}>{p.price}</strong>
          </article>)}
        </div>
      </section>
      <footer style={{ padding: "30px 6%", borderTop: "1px solid #393329", color: "#9b9284", fontSize: 12, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <span>EKHAYA SCENTS • THE SCENT OF ORIGIN</span><span>Storefront concept preview • Powered by Ekhaya Hub</span>
      </footer>
    </main>
  );
}
