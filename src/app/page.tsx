import Link from "next/link";

const selfServicePlans = [
  {
    name: "Basic Website",
    price: "R99",
    cadence: "/ month",
    description: "A professional online home for your business.",
    features: ["Business website", "Mobile-friendly layout", "Essential business information", "Hosting and maintenance"],
    featured: false,
  },
  {
    name: "Online Store",
    price: "R149",
    cadence: "/ month",
    description: "Start selling online with a focused product catalogue.",
    features: ["Everything in Basic", "Up to 30 products", "Product pages and collections", "Online store management"],
    featured: true,
    label: "POPULAR",
  },
  {
    name: "Online Store Plus",
    price: "R199",
    cadence: "/ month",
    description: "More room for a growing online catalogue.",
    features: ["Everything in Online Store", "Up to 50 products", "More room to grow", "Online store management"],
    featured: false,
  },
];

const solutions = [
  { number: "01", title: "Business websites", text: "Give your business a professional online presence that explains what you do and helps customers reach you." },
  { number: "02", title: "Online stores", text: "Showcase products, manage your catalogue and give customers a convenient way to shop online." },
  { number: "03", title: "Custom business systems", text: "Purpose-built software that supports the way your business works, from internal workflows to customer services." },
  { number: "04", title: "Driving school platforms", text: "Digital learning and management tools for driving schools, including K53 practice and learner administration." },
  { number: "05", title: "POS and operations", text: "Practical tools to help businesses manage sales, customers, products and day-to-day operations." },
  { number: "06", title: "Hosting and business email", text: "Keep your digital presence supported with website hosting, maintenance and business email solutions." },
];

export default function DigitalHomePage() {
  return (
    <main className="digital-home">
      <header className="digital-header">
        <Link className="digital-brand" href="/" aria-label="Ekhaya Digital home">
          <img src="/brand/ekhaya-digital-mark.svg" alt="" />
          <span>ekhaya <b>digital</b></span>
        </Link>
        <nav className="digital-nav" aria-label="Main navigation">
          <a href="#solutions">Solutions</a>
          <a href="#pricing">Pricing</a>
          <a href="#custom">Custom development</a>
        </nav>
        <div className="digital-header-actions">
          <Link className="digital-signin" href="/login">Sign in</Link>
          <Link className="digital-button digital-button-dark" href="/signup">Get started <span>↗</span></Link>
        </div>
      </header>

      <section className="digital-hero">
        <div className="digital-hero-copy">
          <div className="digital-eyebrow"><span /> DIGITAL SOLUTIONS FOR AMBITIOUS BUSINESSES</div>
          <h1>Build your business.<br /><em>Bring it online.</em></h1>
          <p>From your first business website to a complete online store or custom-built business system, Ekhaya Digital gives your ideas the tools and technology to grow.</p>
          <div className="digital-hero-actions">
            <Link className="digital-button digital-button-accent" href="#pricing">Explore our pricing <span>↗</span></Link>
            <a className="digital-text-link" href="#solutions">Discover what we build <span>↓</span></a>
          </div>
          <div className="digital-hero-footnote"><span /> Practical technology. Built around your business.</div>
        </div>
        <div className="digital-hero-art" aria-label="Illustration of connected digital business tools">
          <div className="digital-art-glow" />
          <div className="digital-art-orbit orbit-a" />
          <div className="digital-art-orbit orbit-b" />
          <div className="digital-dashboard">
            <div className="digital-dashboard-top"><span><i /><i /><i /></span><b>YOUR BUSINESS, CONNECTED</b><small>EKHAYA DIGITAL</small></div>
            <div className="digital-dashboard-body">
              <div className="digital-dashboard-label">YOUR DIGITAL WORKSPACE</div>
              <div className="digital-dashboard-title">One business.<br /><em>More possibilities.</em></div>
              <div className="digital-dashboard-grid">
                <div className="digital-mini-card"><span className="mini-icon">▦</span><b>Website</b><small>Your online presence</small></div>
                <div className="digital-mini-card"><span className="mini-icon">◇</span><b>Online store</b><small>Your products, online</small></div>
                <div className="digital-mini-card"><span className="mini-icon">⌘</span><b>Business systems</b><small>Tools that work for you</small></div>
                <div className="digital-mini-card"><span className="mini-icon">✓</span><b>K53 learning</b><small>Support for learners</small></div>
              </div>
            </div>
          </div>
          <div className="digital-float digital-float-one"><span>↗</span><div><small>STARTING FROM</small><b>R99 / month</b></div></div>
          <div className="digital-float digital-float-two"><span>✳</span><div><small>MADE FOR BUSINESS</small><b>Built to help you grow</b></div></div>
          <div className="digital-art-caption">YOUR NEXT STEP STARTS HERE</div>
        </div>
      </section>

      <div className="digital-proof-strip">
        <span>WEBSITE DEVELOPMENT</span><i /><span>ONLINE COMMERCE</span><i /><span>CUSTOM SOFTWARE</span><i /><span>DIGITAL LEARNING</span>
      </div>

      <section className="digital-section" id="solutions">
        <div className="digital-section-heading">
          <div><div className="digital-eyebrow">WHAT WE DO</div><h2>Technology for the<br /><em>way you do business.</em></h2></div>
          <p>We bring websites, online selling and business software together under one digital solutions partner.</p>
        </div>
        <div className="digital-solutions-grid">
          {solutions.map((item) => (
            <article className="digital-solution-card" key={item.number}>
              <div className="digital-solution-top"><span>{item.number} / 06</span><b>↗</b></div>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="digital-pricing-section" id="pricing">
        <div className="digital-pricing-heading">
          <div className="digital-eyebrow">STRAIGHTFORWARD MONTHLY PRICING</div>
          <h2>Start with what you need.<br /><em>Grow when you're ready.</em></h2>
          <p>Clear starting prices for your website or online store. No complicated packages.</p>
        </div>
        <div className="digital-pricing-grid">
          {selfServicePlans.map((plan) => (
            <article className={`digital-price-card ${plan.featured ? "is-featured" : ""}`} key={plan.name}>
              {plan.label && <div className="digital-popular-label">{plan.label}</div>}
              <div className="digital-plan-name">{plan.name}</div>
              <p>{plan.description}</p>
              <div className="digital-price">{plan.price}<span>{plan.cadence}</span></div>
              <Link className={`digital-button ${plan.featured ? "digital-button-accent" : "digital-button-outline"}`} href="/signup">Get started <span>↗</span></Link>
              <div className="digital-plan-divider" />
              <div className="digital-includes">WHAT'S INCLUDED</div>
              <ul>{plan.features.map((feature) => <li key={feature}><span>✓</span>{feature}</li>)}</ul>
            </article>
          ))}
        </div>
        <p className="digital-pricing-note">All prices are in South African rand (ZAR) and billed monthly.</p>
      </section>

      <section className="digital-custom-section" id="custom">
        <div className="digital-custom-copy">
          <div className="digital-eyebrow">WHEN YOUR BUSINESS NEEDS MORE</div>
          <h2>Built around<br /><em>your business.</em></h2>
          <p>For businesses that need a more tailored online store or a specialised digital platform, we design and build around your requirements.</p>
          <a className="digital-button digital-button-light" href="mailto:hello@ekhayatech.co.za?subject=Custom%20development%20enquiry">Discuss your project <span>↗</span></a>
        </div>
        <div className="digital-custom-cards">
          <article className="digital-custom-card">
            <div className="digital-custom-kicker">CUSTOM-BUILT E-COMMERCE</div>
            <h3>A store shaped<br />around your brand.</h3>
            <div className="digital-custom-price">R1,500 <span>once-off setup</span></div>
            <div className="digital-custom-monthly">R249 <span>/ month hosting &amp; maintenance</span></div>
            <ul><li>Up to 100 products</li><li>5 business email accounts</li><li>Custom-built online store</li><li>Ongoing hosting and maintenance</li></ul>
          </article>
          <article className="digital-custom-card digital-k53-card">
            <div className="digital-custom-kicker">EKHAYA K53 · DRIVING SCHOOL LMS</div>
            <h3>Help learners prepare.<br />Help schools grow.</h3>
            <p>A digital learning management system for driving schools, supporting K53 learning and learner administration.</p>
            <div className="digital-custom-monthly">R249 <span>/ month hosting &amp; maintenance</span></div>
            <ul><li>Digital K53 learning platform</li><li>Driving school-focused tools</li><li>Initial development quoted privately</li></ul>
            <a className="digital-inline-link" href="mailto:hello@ekhayatech.co.za?subject=Ekhaya%20K53%20enquiry">Enquire about Ekhaya K53 ↗</a>
          </article>
        </div>
      </section>

      <section className="digital-steps-section">
        <div><div className="digital-eyebrow">A SIMPLE WAY FORWARD</div><h2>From your idea<br /><em>to your digital presence.</em></h2></div>
        <div className="digital-steps">
          <article><span>01</span><div><h3>Tell us what you need</h3><p>Share your business, your goals and the problem you want technology to solve.</p></div></article>
          <article><span>02</span><div><h3>Choose the right solution</h3><p>Start with a website or store, or discuss a custom-built system.</p></div></article>
          <article><span>03</span><div><h3>Build, launch and grow</h3><p>Get the digital tools and ongoing support to move your business forward.</p></div></article>
        </div>
      </section>

      <section className="digital-final-cta">
        <div><div className="digital-eyebrow">LET'S BUILD WHAT'S NEXT</div><h2>Your business has a future<br /><em>worth building online.</em></h2></div>
        <Link className="digital-button digital-button-light" href="/signup">Get started with Ekhaya <span>↗</span></Link>
      </section>

      <footer className="digital-footer">
        <Link className="digital-brand" href="/"><img src="/brand/ekhaya-digital-mark.svg" alt="" /><span>ekhaya <b>digital</b></span></Link>
        <span>Digital solutions for businesses.</span>
        <div><a href="mailto:hello@ekhayatech.co.za">hello@ekhayatech.co.za</a><Link href="/login">Merchant sign in</Link></div>
        <small>© {new Date().getFullYear()} Ekhaya Digital · Ekhaya Technologies</small>
      </footer>
    </main>
  );
}
