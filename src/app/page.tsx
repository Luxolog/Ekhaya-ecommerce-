import Link from "next/link";

const plans = [
  { name: "Free", price: "R0", description: "Get your business online at no monthly cost.", features: ["1 online store", "Up to 5 products", "Ekhaya Hub store address", "Basic storefront themes"], featured: false },
  { name: "Growth", price: "R89", description: "For businesses ready to grow their online sales.", features: ["1 online store", "Up to 30 products", "Sales insights", "Connect supported payment gateways"], featured: false },
  { name: "Business", price: "R149", description: "More choice, control and room to grow.", features: ["1 online store", "Up to 100 products", "All storefront themes", "Custom domain support"], featured: true },
  { name: "Scale", price: "R199", description: "More stores and tools for a growing team.", features: ["Up to 3 online stores", "Up to 500 products", "Advanced analytics", "Up to 5 team members"], featured: false },
];

const features = [
  ["01", "Your own online store", "Create a branded home for your products and services, without needing to build a website from scratch."],
  ["02", "Manage your business", "Keep your products, orders and customer activity together in one straightforward workspace."],
  ["03", "Built to grow with you", "Start free and move to a plan that suits your business as your needs change."],
  ["04", "More than retail", "Choose a business website, service website or online store for the kind of work you do."],
  ["05", "Your brand, your way", "Choose a storefront look and add your business details, content and contact information."],
  ["06", "One simple workspace", "Manage your public presence and day-to-day store activity from your merchant dashboard."],
];

export default function HomePage() {
  return (
    <main>
      <header className="site-header">
        <Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> hub</span></span></Link>
        <nav className="nav-links" aria-label="Main navigation">
          <a href="#features">What you get</a><a href="#how-it-works">How it works</a><a href="#pricing">Pricing</a>
        </nav>
        <div style={{display:"flex",gap:18,alignItems:"center"}}>
          <Link className="text-link" href="/login">Sign in</Link>
          <Link className="button button-primary header-cta" href="/signup">Create your free store <span>→</span></Link>
        </div>
      </header>

      <section className="hero">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> YOUR BUSINESS DESERVES A HOME</div>
          <h1>Your business.<br /><em>Your own space.</em></h1>
          <p className="hero-description">Build a professional online presence, showcase what you offer and manage your business from one simple place. Start for free and grow at your own pace.</p>
          <div className="hero-actions"><Link className="button button-primary" href="/signup">Start for free <span>→</span></Link><a className="text-link" href="#pricing">Explore plans <span>↓</span></a></div>
          <div className="hero-note"><span className="note-line" /> No monthly fee on the Free plan. No card required to get started.</div>
        </div>
        <div className="hero-visual" aria-label="Illustration of an online store">
          <div className="visual-orbit" /><div className="visual-orbit orbit-two" />
          <div className="store-window">
            <div className="window-top"><span>YOUR BUSINESS ONLINE</span><span className="window-dots"><i/><i/><i/></span></div>
            <div className="store-banner"><span className="store-kicker">A PLACE TO CALL YOUR OWN</span><strong>Made for<br/>your business.</strong><span className="store-shop">EXPLORE THE STORE →</span></div>
            <div className="store-products"><div className="product-tile"><span>YOUR BRAND</span><i className="product-shape shape-one"/><b>Products & services</b><small>Showcase what you do</small></div><div className="product-tile"><span>YOUR WAY</span><i className="product-shape shape-two"/><b>Your own look</b><small>Make it yours</small></div></div>
          </div>
          <div className="floating-card sales-card"><span className="float-icon">✓</span><span><small>GET STARTED</small><strong>Simple setup</strong></span></div>
          <div className="floating-card domain-card"><span className="domain-icon">↗</span><span><small>YOUR BUSINESS</small><strong>Open to customers</strong></span></div>
        </div>
      </section>

      <div className="trust-strip"><div><i/> <b>START FREE</b></div><div><i/> <b>MADE FOR SOUTH AFRICAN BUSINESS</b></div><div><i/> <b>GROW AT YOUR OWN PACE</b></div></div>

      <section className="section" id="features">
        <div className="section-heading"><div><div className="eyebrow">EVERYTHING IN ONE PLACE</div><h2>Bring your business<br/><em>into view.</em></h2></div><p>Whether you sell products or provide a service, Ekhaya Hub gives your business a place to be seen and managed.</p></div>
        <div className="feature-grid">{features.map(([number,title,description])=><article className="feature-card" key={number}><span className="feature-number">{number}</span><span className="feature-arrow">↗</span><h3>{title}</h3><p>{description}</p></article>)}</div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="how-intro"><div className="eyebrow">GET STARTED IN A FEW STEPS</div><h2>From idea to<br/><em>online presence.</em></h2><p>You do not need technical experience to give your business a professional home.</p><Link className="button button-primary" href="/signup">Create your free account <span>→</span></Link></div>
        <div className="steps"><article className="step"><span>01</span><div><h3>Create your account</h3><p>Sign up and tell us a little about your business.</p></div></article><article className="step"><span>02</span><div><h3>Choose your website type</h3><p>Select a business website, service website or online store.</p></div></article><article className="step"><span>03</span><div><h3>Add your content</h3><p>Introduce your business, add your offerings and contact details.</p></div></article><article className="step"><span>04</span><div><h3>Publish when ready</h3><p>Review your website and publish it when everything is in place.</p></div></article></div>
      </section>

      <section className="section pricing-section" id="pricing">
        <div className="pricing-heading"><div className="eyebrow">CLEAR, SIMPLE PRICING</div><h2>A plan for <em>every stage.</em></h2><p>Start free. Upgrade when your business needs more.</p></div>
        <div className="pricing-grid">{plans.map(plan=><article className={`price-card ${plan.featured?"price-featured":""}`} key={plan.name}>{plan.featured&&<span className="popular-label">GREAT FOR GROWING BUSINESSES</span>}<div className="plan-name">{plan.name}</div><p className="plan-description">{plan.description}</p><div className="price">{plan.price}<span>/ month</span></div><Link className={`button ${plan.featured?"button-primary":"button-outline"}`} href="/signup">Get started <span>→</span></Link><div className="plan-divider"/><div className="includes-label">PLAN INCLUDES</div><ul>{plan.features.map(item=><li key={item}><span>✓</span>{item}</li>)}</ul></article>)}</div>
        <p className="pricing-footnote">Plan limits and features apply. Payment gateway availability, custom-domain activation and advanced features depend on plan eligibility and completed setup.</p>
      </section>

      <section className="closing-cta"><div><div className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</div><h2>Give your business<br/><em>a place to grow.</em></h2></div><Link className="button button-light" href="/signup">Create your free store <span>→</span></Link></section>
      <footer className="site-footer"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> hub</span></span></Link><span>© {new Date().getFullYear()} Ekhaya Hub · An Ekhaya Technologies service</span><Link href="/login">Merchant sign in</Link></footer>
    </main>
  );
}
