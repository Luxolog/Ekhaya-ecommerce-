import Link from "next/link";

const products = [
  { name: "Everyday Tote", category: "Accessories", price: "R249.00", mark: "T" },
  { name: "Ceramic Home Set", category: "Home & Living", price: "R399.00", mark: "H" },
  { name: "Signature Gift Box", category: "Gifts", price: "R549.00", mark: "G" },
];

export default function DemoStorePage() {
  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> hub</span></span></Link>
        <div style={{display:"flex",gap:12,alignItems:"center"}}>
          <Link className="text-link" href="/login">Merchant sign in</Link>
          <Link className="button button-primary" href="/signup">Create your store →</Link>
        </div>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">LIVE STORE EXPERIENCE / DEMO PREVIEW</div>
        <div className="product-form-section" style={{textAlign:"center",padding:"52px 24px"}}>
          <span className="status-pill status-published">DEMO STOREFRONT</span>
          <h1 style={{marginTop:18}}>The Little Market</h1>
          <p className="dashboard-lead" style={{maxWidth:620,margin:"12px auto"}}>A sample online shop showing how your products, collections, prices and brand can appear to customers on Ekhaya Hub.</p>
          <Link className="button button-primary" href="/signup">Build a store like this →</Link>
        </div>
        <div className="dashboard-section-title"><div><div className="eyebrow">CURATED FOR YOU</div><h2>Featured products</h2></div><span className="field-hint">Sample products · Demo only</span></div>
        <div className="store-settings-grid">
          {products.map((product) => (
            <article key={product.name} style={{padding:24}}>
              <div style={{height:180,display:"grid",placeItems:"center",borderRadius:12,background:"linear-gradient(135deg,#eaf4fa,#f6f8fb)",fontSize:54,color:"#007fb5",fontWeight:700}}>{product.mark}</div>
              <div className="eyebrow" style={{marginTop:18}}>{product.category}</div>
              <h2>{product.name}</h2>
              <p className="dashboard-lead">{product.price}</p>
              <span className="field-hint">Sample item — no purchase will be made.</span>
            </article>
          ))}
        </div>
        <div className="product-form-section" style={{textAlign:"center",marginTop:28}}>
          <h2>Your business could have its own storefront.</h2>
          <p className="dashboard-lead">Choose your look, add products, set delivery and payment details, then publish when your readiness checklist is complete.</p>
          <Link className="button button-primary" href="/signup">Start your free store →</Link>
          <p style={{marginTop:14}}><Link className="text-link" href="/login">Already have an account? Sign in</Link></p>
        </div>
      </section>
    </main>
  );
}
