import Link from "next/link";

export default function EkhayaDigitalHomePage() {
  return (
    <main className="digital-home">
      <header className="digital-header">
        <Link className="digital-brand" href="/" aria-label="Ekhaya Digital home">
          <span className="digital-brand-main">EKHAYA</span>
          <span className="digital-brand-sub">DIGITAL</span>
        </Link>
        <span className="digital-parent">A product of<br /><strong>Ekhaya Technologies</strong></span>
        <nav className="digital-nav" aria-label="Main navigation">
          <a href="#home">Home</a><a href="#solutions">Features</a><a href="#plans">Plans</a><a href="#how">How it works</a><a href="#contact">Support</a>
        </nav>
        <div className="digital-header-actions">
          <Link className="digital-signin" href="/login">Sign In</Link>
          <Link className="digital-button digital-button-gold" href="/signup">Get Started <span>→</span></Link>
        </div>
      </header>

      <section className="digital-hero" id="home">
        <div className="digital-hero-copy">
          <div className="digital-eyebrow">BUILD&nbsp; | &nbsp;SELL&nbsp; | &nbsp;MANAGE&nbsp; | &nbsp;GROW</div>
          <h1>Your Business<br />Online with<br /><em>Ekhaya Digital</em></h1>
          <p>Create a professional business website or a powerful online store. Manage your products, orders and business presence — all in one place.</p>
          <div className="digital-hero-actions">
            <Link className="digital-button digital-button-gold" href="/signup">Get Started Free <span>→</span></Link>
            <a className="digital-button digital-button-ghost" href="#how"><span className="digital-play">▶</span> See How It Works</a>
          </div>
          <div className="digital-hero-points"><span>✦ Quick Setup</span><span>♢ Built to Grow</span><span>⌂ Local Focus</span></div>
        </div>
        <div className="digital-hero-art" aria-label="Website and online store displayed on desktop and mobile devices">
          <div className="digital-device-glow" />
          <div className="digital-laptop">
            <div className="digital-screen">
              <div className="digital-store-nav"><b>YOUR BRAND</b><span>Home&nbsp;&nbsp; About&nbsp;&nbsp; Shop&nbsp;&nbsp; Contact</span></div>
              <div className="digital-store-visual"><small>WELCOME TO YOUR ONLINE HOME</small><strong>Make your<br />business stand out.</strong><span>YOUR BUSINESS. YOUR BRAND.</span></div>
              <div className="digital-store-bottom"><i/><i/><i/></div>
            </div>
            <div className="digital-laptop-base"/>
          </div>
          <div className="digital-phone"><div className="digital-phone-notch"/><div className="digital-phone-screen"><b>YOUR BRAND</b><div className="digital-phone-banner">Your business<br/>looks good here.</div><div className="digital-phone-items"><i/><i/></div><small>DISCOVER MORE</small></div></div>
          <div className="digital-float digital-float-top"><span>✓</span><div><small>YOUR ONLINE PRESENCE</small><b>All in one place</b></div></div>
          <div className="digital-float digital-float-bottom"><span>↗</span><div><small>MADE FOR BUSINESS</small><b>Room to grow</b></div></div>
        </div>
      </section>

      <section className="digital-solutions" id="solutions">
        <div className="digital-section-title"><h2>What You Can Build with Ekhaya Digital</h2><p>Flexible solutions for different types of businesses.</p></div>
        <div className="digital-solution-grid">
          <article className="digital-solution-card"><div className="digital-solution-icon">▣</div><div className="digital-solution-copy"><h3>Business Website</h3><p>Showcase your services, build your brand and attract more customers online.</p><Link href="/signup">Create a Website <span>→</span></Link></div><div className="digital-mini-site"><div/><strong>YOUR BUSINESS</strong><small>Professional. Clear. Yours.</small></div></article>
          <article className="digital-solution-card"><div className="digital-solution-icon">🛒</div><div className="digital-solution-copy"><h3>Online Store</h3><p>Sell your products online, manage orders and grow your revenue.</p><Link href="/signup">Create a Store <span>→</span></Link></div><div className="digital-mini-shop"><i/><i/><i/></div></article>
        </div>
      </section>

      <section className="digital-benefits">
        <div><span>▱</span><section><b>All-in-One Platform</b><small>Build, sell and manage with ease.</small></section></div>
        <div><span>▥</span><section><b>Grow Your Business</b><small>Reach more customers online.</small></section></div>
        <div><span>▯</span><section><b>Mobile Ready</b><small>Looks great across devices.</small></section></div>
        <div><span>♧</span><section><b>South African Focus</b><small>Designed with local businesses in mind.</small></section></div>
      </section>

      <section className="digital-how" id="how">
        <div><div className="digital-eyebrow">GET STARTED IN A FEW STEPS</div><h2>From idea to<br/><em>online presence.</em></h2><p>Get your business online with a straightforward setup process.</p></div>
        <div className="digital-steps"><article><b>01</b><section><strong>Create your account</strong><small>Register and set up your Ekhaya Digital account.</small></section></article><article><b>02</b><section><strong>Choose your solution</strong><small>Start with a business website or an online store.</small></section></article><article><b>03</b><section><strong>Make it yours</strong><small>Add your business details, content, products and branding.</small></section></article><article><b>04</b><section><strong>Grow your presence</strong><small>Manage your online business as it develops.</small></section></article></div>
      </section>

      <section className="digital-plans" id="plans">
        <div className="digital-plans-heading"><div className="digital-eyebrow">SIMPLE, FLEXIBLE PLANS</div><h2>Choose what your business needs.</h2><p>Start with the essentials. Scale when you are ready.</p></div>
        <div className="digital-plan-grid">
          <article><span className="digital-plan-icon">▣</span><h3>Business Website</h3><p>A professional website to introduce your business and showcase your services.</p><div className="digital-price">R99<small>/ month</small></div><Link href="/signup">Get Started <b>→</b></Link></article>
          <article className="digital-plan-highlight"><span className="digital-plan-icon">🛒</span><h3>Online Store</h3><p>Start selling online with a catalogue of up to 30 products.</p><div className="digital-price">R149<small>/ month</small></div><Link href="/signup">Get Started <b>→</b></Link></article>
          <article><span className="digital-plan-icon">◇</span><h3>Custom Solution</h3><p>A tailored online store for your business, with setup and ongoing support.</p><div className="digital-price digital-price-custom">Let's talk</div><Link href="#contact">Discuss Your Project <b>→</b></Link></article>
        </div>
        <p className="digital-plan-note">Custom solutions are scoped to your business requirements. Contact us for details.</p>
      </section>

      <section className="digital-final-cta" id="contact"><div><div className="digital-eyebrow">YOUR NEXT CHAPTER STARTS HERE</div><h2>Give your business<br/><em>a home online.</em></h2></div><Link className="digital-button digital-button-gold" href="/signup">Get Started with Ekhaya Digital <span>→</span></Link></section>
      <footer className="digital-footer"><span>© {new Date().getFullYear()} Ekhaya Digital</span><span>A product of Ekhaya Technologies</span><Link href="/privacy/">Privacy Notice</Link><Link href="/login">Merchant Sign In</Link></footer>
    </main>
  );
}
