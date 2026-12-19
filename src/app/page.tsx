import Link from "next/link";

const offerings = [
  { name: "Ekhaya Digital", label: "WEBSITES & ONLINE STORES", description: "Build a professional business website or online store, without the complexity.", href: "/digital", number: "01" },
  { name: "Ekhaya POS", label: "POINT OF SALE", description: "Manage sales, products and day-to-day transactions in one place.", href: "/pos", number: "02" },
  { name: "Ekhaya Elevate", label: "BUSINESS GROWTH", description: "Practical digital tools to help your business improve and grow.", href: "/elevate", number: "03" },
  { name: "Ekhaya Price Checker", label: "MARKETPLACE INTELLIGENCE", description: "Compare marketplace prices and understand selling costs before listing.", href: "/price-checker", number: "04" },
];

export default function HomePage() {
  return (
    <main>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="Ekhaya Digital home">
          <span>ekhaya<span className="brand-light"> digital</span></span>
        </Link>
        <nav className="nav-links" aria-label="Main navigation">
          <a href="#solutions">Our solutions</a>
          <a href="#about">About</a>
        </nav>
        <Link className="button button-dark header-cta" href="/digital">Explore Ekhaya Digital <span>→</span></Link>
      </header>

      <section className="hero">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot"/> DIGITAL TOOLS FOR LOCAL BUSINESS</div>
          <h1>Make your business<br/><em>work smarter online.</em></h1>
          <p className="hero-description">Ekhaya Digital helps businesses build their online presence and manage everyday operations with practical, accessible digital solutions.</p>
          <div className="hero-actions">
            <Link className="button button-primary" href="#solutions">Explore our solutions <span>→</span></Link>
            <Link className="text-link" href="#about">Get to know us <span>↓</span></Link>
          </div>
          <div className="hero-note"><span className="note-line"/> Digital solutions built around your business.</div>
        </div>
        <div className="hero-visual" aria-label="Ekhaya Digital solutions">
          <div className="visual-orbit"/><div className="visual-orbit orbit-two"/>
          <div className="store-window">
            <div className="window-top"><span className="window-dots"><i/><i/><i/></span><span>EKHAYA DIGITAL</span><span>BUSINESS TOOLS</span></div>
            <div className="store-banner"><span className="store-kicker">YOUR BUSINESS. YOUR NEXT STEP.</span><strong>Build. Manage.<br/>Grow.</strong><span className="store-shop">DIGITAL SOLUTIONS FOR BUSINESS ↗</span></div>
            <div className="store-products">{offerings.slice(0,2).map(item=><div className="product-tile" key={item.number}><span>{item.label}</span><div className="product-shape shape-one"/><b>{item.name}</b><small>Explore solution ↗</small></div>)}</div>
          </div>
          <div className="floating-card sales-card"><span className="float-icon">✓</span><div><small>BUILT FOR BUSINESS</small><strong>Practical digital tools</strong></div></div>
          <div className="floating-card domain-card"><span className="domain-icon">↗</span><div><small>YOUR NEXT STEP</small><strong>Bring your business online</strong></div></div>
          <div className="hero-stamp"><span>MADE FOR</span><strong>Local<br/>business</strong></div>
        </div>
      </section>

      <div className="trust-strip"><div><i/><b>WEBSITES & STORES</b></div><div><i/><b>BUSINESS OPERATIONS</b></div><div><i/><b>MARKETPLACE TOOLS</b></div><div><i/><b>DIGITAL GROWTH</b></div></div>

      <section className="section" id="solutions">
        <div className="section-heading"><div><div className="eyebrow">OUR DIGITAL SOLUTIONS</div><h2>Tools to move your business<br/><em>forward.</em></h2></div><p>Choose the solution that meets your needs today. Build your digital foundation and grow from there.</p></div>
        <div className="feature-grid">{offerings.map(item=><article className="feature-card" key={item.number}><span className="feature-number">{item.number} / 04</span><span className="feature-arrow">↗</span><h3>{item.name}</h3><p>{item.description}</p><Link className="text-link" href={item.href}>Learn more <span>→</span></Link></article>)}</div>
      </section>

      <section className="how-section" id="about">
        <div className="how-intro"><div className="eyebrow">ABOUT EKHAYA DIGITAL</div><h2>Technology that<br/><em>serves business.</em></h2><p>We make useful digital tools more accessible to businesses—helping you establish an online presence, simplify operations and make better-informed decisions.</p><Link className="button button-primary" href="/digital">Explore Ekhaya Digital <span>→</span></Link></div>
        <div className="steps">{[["01","Start with what you need","Find the right website, store or business tool."],["02","Set up your digital foundation","Create a professional presence and organise your work."],["03","Manage with confidence","Use practical tools to support your daily business."],["04","Grow at your own pace","Add capabilities as your business and needs evolve."]].map(([n,title,description])=><article className="step" key={n}><span>{n}</span><div><h3>{title}</h3><p>{description}</p></div></article>)}</div>
      </section>

      <section className="closing-cta"><div><div className="eyebrow">YOUR BUSINESS, READY FOR WHAT'S NEXT</div><h2>Let's build your<br/><em>digital future.</em></h2></div><Link className="button button-light" href="/digital">Discover our solutions <span>→</span></Link></section>
      <footer className="site-footer"><span>© {new Date().getFullYear()} Ekhaya Digital · Ekhaya Technologies</span><Link href="/digital">Websites & online stores</Link><Link href="/pos">Ekhaya POS</Link><Link href="/elevate">Ekhaya Elevate</Link><Link href="/price-checker">Price Checker</Link></footer>
    </main>
  );
}
