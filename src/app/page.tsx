const plans = [
  {
    name: "Free",
    price: "R0",
    description: "Get your business online at no monthly cost.",
    features: ["1 online store", "Up to 5 products", "3 images per product", "Essential storefront themes", "Ekhaya Hub store address", "Branded mobile storefront and product catalogue"],
    action: "Start for free",
  },
  {
    name: "Growth",
    price: "R89",
    description: "More room to showcase and sell.",
    features: ["1 online store", "Up to 30 products", "8 images per product", "All standard storefront themes", "Custom domain connection", "Discounts and sales insights"],
    action: "Choose Growth",
  },
  {
    name: "Business",
    price: "R149",
    description: "Build a stronger customer experience.",
    features: ["1 online store", "Up to 100 products", "10 images per product", "All storefront themes and advanced styling", "Custom domain connection", "Customer accounts and enhanced analytics"],
    action: "Choose Business",
    featured: true,
  },
  {
    name: "Scale",
    price: "R199",
    description: "Run multiple stores as your business grows.",
    features: ["Up to 3 online stores", "Up to 500 products across your account", "10 images per product", "All Business features", "Advanced marketing and reporting", "Up to 5 team members"],
    action: "Choose Scale",
  },
];

const capabilities = [
  ["01", "Your own storefront", "A branded online shop with products, collections and a smooth mobile shopping experience."],
  ["02", "Orders in one place", "Keep your product catalogue and store activity organised in one workspace."],
  ["03", "Your payment accounts", "Payment gateway checkout will be enabled when a supported provider is approved and configured. Customer payments are intended to settle to your own merchant account."],
  ["04", "Your domain, your brand", "On eligible plans, connect a domain you register and own. Domain registration remains in your name."],
  ["05", "Business notifications", "Keep customers informed through notification features as they become available on your plan."],
  ["06", "Built to grow", "Manage products, digital items, bookings and team access within your plan limits."],
];

export default function Home() {
  return (
    <main>
      <header className="site-header">
        <a className="brand" href="/" aria-label="Ekhaya Hub home">
          <img className="brand-mark-image" src="/brand/ekhaya-hub-mark.svg" alt="" />
          <span>ekhaya<span className="brand-light"> hub</span></span>
        </a>
        <nav className="nav-links" aria-label="Main navigation">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <a href="#pricing">Pricing</a>
        </nav>
        <a className="button button-dark header-cta" href="#pricing">Start your store <span>↗</span></a>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> MADE FOR BUSINESSES READY TO GROW</div>
          <h1>Your business.<br /><em>Your store.</em><br />Your next chapter.</h1>
          <p className="hero-description">Build, manage and grow your business with one connected platform. Create your store, manage your sales and build a brand customers remember.</p>
          <div className="hero-actions">
            <a className="button button-primary" href="#pricing">Explore plans <span>→</span></a>
            <a className="text-link" href="#features">Discover the platform <span>↓</span></a>
          </div>
          <div className="hero-note"><span className="note-line" /> Start free. Upgrade when you're ready.</div>
        </div>
        <div className="hero-visual" aria-label="Illustration of an online store dashboard">
          <div className="visual-orbit orbit-one" />
          <div className="visual-orbit orbit-two" />
          <div className="store-window">
            <div className="window-top"><div className="window-dots"><i /><i /><i /></div><span>YOUR BRAND STORE</span><span className="window-menu">•••</span></div>
            <div className="store-banner">
              <span className="store-kicker">THE EVERYDAY EDIT</span>
              <strong>Made for<br />your moment.</strong>
              <span className="store-shop">SHOP COLLECTION ↗</span>
            </div>
            <div className="store-products">
              <div className="product-tile product-one"><span>01 / NEW ARRIVAL</span><div className="product-shape shape-one" /><b>Everyday essentials</b><small>From R249</small></div>
              <div className="product-tile product-two"><span>02 / BEST SELLER</span><div className="product-shape shape-two" /><b>Made to be yours</b><small>From R399</small></div>
            </div>
          </div>
          <div className="floating-card sales-card"><span className="float-icon">↗</span><div><small>STORE ACTIVITY</small><strong>Your next sale starts here</strong></div></div>
          <div className="floating-card domain-card"><span className="domain-icon">⌘</span><div><small>YOUR OWN DOMAIN</small><strong>yourbrand.co.za</strong></div><span className="domain-check">✓</span></div>
          <div className="hero-stamp"><span>BUILT FOR</span><strong>LOCAL<br />BUSINESS</strong><span>MADE TO GROW</span></div>
        </div>
      </section>

      <section className="trust-strip"><span>ONE PLACE TO RUN YOUR ONLINE BUSINESS</span><div><b>STORE</b><i /> <b>SELL</b><i /> <b>MANAGE</b><i /> <b>GROW</b></div></section>

      <section className="section features-section" id="features">
        <div className="section-heading">
          <div><div className="eyebrow">THE TOOLS TO MOVE FORWARD</div><h2>More than a website.<br /><em>Your business home.</em></h2></div>
          <p>Start small, look professional and keep the important parts of your online business connected.</p>
        </div>
        <div className="feature-grid">
          {capabilities.map(([number, title, description]) => (
            <article className="feature-card" key={number}>
              <span className="feature-number">{number}</span><span className="feature-arrow">↗</span>
              <h3>{title}</h3><p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="how-intro"><div className="eyebrow">GET STARTED WITHOUT THE HEADACHE</div><h2>From idea to<br /><em>open for business.</em></h2><p>Set up your store at your own pace. You stay in control of your products, brand and customer relationships.</p></div>
        <div className="steps">
          <div className="step"><span>01</span><div><h3>Create your account</h3><p>Register your business and verify your email address.</p></div></div>
          <div className="step"><span>02</span><div><h3>Make it yours</h3><p>Add your store name, logo, products and preferred look.</p></div></div>
          <div className="step"><span>03</span><div><h3>Publish your storefront</h3><p>Start with a free Ekhaya Hub address. Add a custom domain or payment options when available and when your business is ready.</p></div></div>
        </div>
      </section>

      <section className="section pricing-section" id="pricing">
        <div className="pricing-heading"><div className="eyebrow">STRAIGHTFORWARD MONTHLY PRICING</div><h2>A plan for your <em>next step.</em></h2><p>Start free. Upgrade when your business is ready. All prices are in South African rand.</p></div>
        <div className="pricing-grid">
          {plans.map((plan) => (
            <article className={`price-card ${plan.featured ? "price-featured" : ""}`} key={plan.name}>
              {plan.featured && <div className="popular-label">MOST POPULAR</div>}
              <div className="plan-name">{plan.name}</div><p className="plan-description">{plan.description}</p>
              <div className="price">{plan.price}<span>/ month</span></div>
              <a className={`button ${plan.featured ? "button-primary" : "button-outline"}`} href="/signup">{plan.action} <span>→</span></a>
              <div className="plan-divider" /><div className="includes-label">WHAT'S INCLUDED</div>
              <ul>{plan.features.map((feature) => <li key={feature}><span>✓</span>{feature}</li>)}</ul>
            </article>
          ))}
        </div>
        <p className="pricing-footnote">A 14-day Business trial is planned for new merchants. Payment gateway checkout is not yet available while Ekhaya Technologies awaits provider approval. Merchants can begin setting up their storefront without connecting a gateway. Custom domains require a domain registered by the merchant; domain registration and external email-provider charges may be billed separately. Final feature availability is subject to implementation and service terms.</p>
      </section>

      <section className="closing-cta"><div><div className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</div><h2>Let's get your business<br /><em>out into the world.</em></h2></div><a className="button button-light" href="#pricing">Find your plan <span>↗</span></a></section>

      <footer className="site-footer"><a className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-hub-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> hub</span></span></a><span>© {new Date().getFullYear()} Ekhaya Hub. Build. Grow. Thrive.</span><a href="mailto:hello@ekhaya.co.za">Contact us ↗</a></footer>
    </main>
  );
}
