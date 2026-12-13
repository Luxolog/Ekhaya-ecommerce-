"use client";

import Link from "next/link";

const plans = [
  { name: "Free", price: "R0", description: "Start selling online", features: ["1 online store", "Up to 5 products", "3 images per product", "Essential storefront themes", "Ekhaya Hub store address"] },
  { name: "Growth", price: "R89", description: "More room to grow", features: ["1 online store", "Up to 30 products", "8 images per product", "Standard storefront themes", "Connect your own domain", "Discounts and sales insights"] },
  { name: "Business", price: "R149", description: "A stronger customer experience", featured: true, features: ["1 online store", "Up to 100 products", "10 images per product", "Advanced storefront styling", "Custom domain connection", "Customer accounts and enhanced analytics"] },
  { name: "Scale", price: "R199", description: "For a growing operation", features: ["Up to 3 online stores", "Up to 500 products total", "10 images per product", "Advanced marketing and reporting", "Up to 5 team members"] },
];

const features = [
  ["Your own online store", "Build a branded storefront that customers can browse on desktop or mobile."],
  ["Products and collections", "Add product photos, descriptions, prices and organise your catalogue."],
  ["Orders in one workspace", "Keep track of customer orders and the activity happening in your store."],
  ["Storefront themes", "Choose a design that suits your business and present your brand consistently."],
  ["Your own domain", "Connect a domain you own on an eligible plan. Domain registration is separate."],
  ["Grow at your pace", "Start with the essentials and move to a plan with more room when you need it."],
];

const steps = [
  ["01", "Create your account", "Register with your business email and verify your address."],
  ["02", "Set up your store", "Add your store name, business details, logo and preferred look."],
  ["03", "Add your products", "Upload product images, descriptions, prices and stock details."],
  ["04", "Publish and share", "Review your storefront, publish it and share your store link with customers."],
];

export default function HubHomePage() {
  return (
    <main>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="Ekhaya Hub home">
          <img className="brand-mark-image" src="/brand/ekhaya-hub-mark.svg" alt="" />
          <span>ekhaya<span className="brand-light"> hub</span></span>
        </Link>
        <nav className="nav-links" aria-label="Main navigation">
          <a href="#features">Features</a><a href="#how-it-works">How it works</a><a href="#pricing">Pricing</a>
        </nav>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <Link className="text-link" href="/login">Sign in</Link>
          <Link className="button button-dark header-cta" href="/signup">Create your store <span>→</span></Link>
        </div>
      </header>

      <section className="hero">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> YOUR BUSINESS. YOUR STORE. YOUR WAY.</div>
          <h1>Your business deserves <em>its own online store.</em></h1>
          <p className="hero-description">Create a beautiful online shop for your products, share it with customers and manage your store from one simple workspace. Start free and grow when you're ready.</p>
          <div className="hero-actions">
            <Link className="button button-primary" href="/signup">CREATE YOUR FREE STORE <span>→</span></Link>
            <a className="text-link" href="#pricing">See plans and pricing <span>↓</span></a>
          </div>
          <div className="hero-note"><span className="note-line" /> Start free. No technical skills required.</div>
        </div>
        <div className="hero-visual" aria-label="Illustration of an online shop">
          <div className="visual-orbit" /><div className="visual-orbit orbit-two" />
          <div className="store-window">
            <div className="window-top"><span>YOUR ONLINE STORE</span><span className="window-dots"><i/><i/><i/></span></div>
            <div className="store-banner"><span className="store-kicker">A STORE THAT FEELS LIKE YOU</span><strong>Made to<br/>be yours.</strong><span className="store-shop">SHOP THE COLLECTION ↗</span></div>
            <div className="store-products"><div className="product-tile"><span>FEATURED PRODUCT</span><i className="product-shape shape-one"/><b>Your product</b><small>R 249.00</small></div><div className="product-tile"><span>NEW ARRIVAL</span><i className="product-shape shape-two"/><b>Your next bestseller</b><small>R 189.00</small></div></div>
          </div>
          <div className="floating-card sales-card"><span className="float-icon">✓</span><div><small>YOUR STORE</small><strong>Ready to share</strong></div></div>
          <div className="floating-card domain-card"><span className="domain-icon">↗</span><div><small>YOUR BRAND</small><strong>Your own storefront</strong></div></div>
        </div>
      </section>

      <div className="trust-strip"><div><b>YOUR BRAND</b><i/> YOUR PRODUCTS <i/> YOUR CUSTOMERS <i/> YOUR STORE</div></div>

      <section className="section" id="features">
        <div className="section-heading"><div><div className="eyebrow">THE TOOLS TO GET STARTED</div><h2>Everything you need to<br/><em>start selling online.</em></h2></div><p>From your first product to your growing catalogue, Ekhaya Hub gives you the essentials to build and manage your online store.</p></div>
        <div className="feature-grid">{features.map(([title,description],i)=><article className="feature-card" key={title}><span className="feature-number">0{i+1}</span><span className="feature-arrow">↗</span><h3>{title}</h3><p>{description}</p></article>)}</div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="how-intro"><div className="eyebrow">SIMPLE TO GET STARTED</div><h2>From business idea to <em>online store.</em></h2><p>You don't need to be a developer. Follow a few simple steps and build your storefront at your own pace.</p><Link className="button button-primary" href="/signup">START YOUR STORE <span>→</span></Link></div>
        <div className="steps">{steps.map(([number,title,description])=><article className="step" key={number}><span>{number}</span><div><h3>{title}</h3><p>{description}</p></div></article>)}</div>
      </section>

      <section className="section pricing-section" id="pricing">
        <div className="pricing-heading"><div className="eyebrow">CLEAR, SIMPLE MONTHLY PRICING</div><h2>A plan for <em>where you are.</em></h2><p>Start with Free. Upgrade when your business needs more.</p></div>
        <div className="pricing-grid">{plans.map(plan=><article className={`price-card ${plan.featured ? "price-featured" : ""}`} key={plan.name}>
          {plan.featured&&<div className="popular-label">POPULAR CHOICE</div>}
          <div className="plan-name">{plan.name}</div><p className="plan-description">{plan.description}</p>
          <div className="price">{plan.price}<span>{plan.price==="R0"?"forever":"/ month"}</span></div>
          <Link className={plan.featured?"button button-primary":"button button-dark"} href="/signup">GET STARTED <span>→</span></Link>
          <div className="plan-divider"/><div className="includes-label">WHAT'S INCLUDED</div>
          <ul>{plan.features.map(feature=><li key={feature}><span>✓</span>{feature}</li>)}</ul>
        </article>)}</div>
        <p className="pricing-footnote">Prices are in South African rand (ZAR). Custom domain registration and third-party services may cost extra. Plan features and limits are subject to the active subscription configuration.</p>
      </section>

      <section className="closing-cta"><div><div className="eyebrow">YOUR NEXT STEP STARTS HERE</div><h2>Ready to put your business <em>online?</em></h2><p style={{color:"#d2ddd2",fontSize:12,lineHeight:1.8}}>Create your free account and start building your own online store.</p></div><Link className="button button-light" href="/signup">CREATE YOUR FREE STORE <span>→</span></Link></section>
      <footer className="site-footer"><Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-hub-mark.svg" alt=""/> <span>ekhaya<span className="brand-light"> hub</span></span></Link><span>© {new Date().getFullYear()} Ekhaya Hub. Part of Ekhaya Technologies.</span><Link href="/login">Merchant sign in →</Link></footer>
    </main>
  );
}
