import Link from "next/link";
import "./technologies-home.css";

const products = [
  { number: "01", icon: "D", name: "Ekhaya Digital", label: "ONLINE STORE & BUSINESS SAAS", description: "Start with your own free online store and up to 5 products. Upgrade as your business grows.", href: "https://ekhaya-digital-staging.onrender.com/", action: "Start a free store", status: "FREE TO START" },
  { number: "02", icon: "E", name: "Ekhaya Elevate", label: "MARKETING & BUSINESS GROWTH", description: "Practical marketing support, content planning and growth guidance to help your business reach more customers.", href: "https://ekhayatech.co.za/elevate", action: "Explore Elevate", status: "PRODUCT" },
  { number: "03", icon: "P", name: "Ekhaya POS", label: "POINT OF SALE & STOCK", description: "Tools for sales, stock and everyday business operations. This product is in development.", href: "https://ekhayatech.co.za/pos", action: "Learn more", status: "IN DEVELOPMENT" },
  { number: "04", icon: "₱", name: "Ekhaya Price Checker", label: "MARKETPLACE PRICE INTELLIGENCE", description: "Compare marketplace prices and estimate selling fees to make more informed pricing decisions.", href: "https://ekhayatech.co.za/price-checker", action: "Explore Price Checker", status: "PRODUCT" },
];

export default function EkhayaTechnologiesCorporateHome() {
  return <main className="et-home">
    <header className="et-header">
      <Link href="/technologies-home" className="et-brand" aria-label="Ekhaya Technologies home"><span className="et-brand-symbol">E</span><span><strong>EKHAYA</strong><small>TECHNOLOGIES</small></span></Link>
      <nav className="et-nav" aria-label="Main navigation"><a href="#home">Home</a><a href="#platforms">Platforms</a><a href="#consultancy">Consultancy</a><a href="#training">Training</a><a href="#about">About</a></nav>
      <a className="et-header-cta" href="https://ekhaya-digital-staging.onrender.com/">Start Free ↗</a>
    </header>

    <section className="et-hero et-hero-free" id="home">
      <div className="et-hero-copy">
        <div className="et-kicker"><span/> TECHNOLOGY | CONSULTANCY | TRAINING | BUSINESS GROWTH</div>
        <h1>Start Your Online Store<br/>for <em>FREE.</em></h1>
        <p>Get your business online in minutes. Build your store, showcase your products and grow with Ekhaya Technologies.</p>
        <div className="et-free-benefits"><span>✓ No setup fees</span><span>✓ No credit card required</span><span>✓ Start with up to 5 products</span></div>
        <div className="et-actions"><a className="et-button et-button-gold" href="https://ekhaya-digital-staging.onrender.com/">Get Started for Free <span>→</span></a><a className="et-button et-button-outline" href="mailto:hello@ekhayatech.co.za?subject=Book%20a%20Consultation">Book a Consultation</a></div>
        <div className="et-note">Your own online store <i/> Simple setup <i/> Grow at your own pace</div>
      </div>
      <div className="et-hero-art et-store-hero" aria-label="Online store shown on laptop and mobile">
        <div className="et-art-glow"/><div className="et-dashboard">
          <div className="et-dashboard-top"><span className="et-dots">● ● ●</span><b>MY ONLINE STORE</b><span>EKHAYA DIGITAL</span></div>
          <div className="et-store-showcase"><small>A STORE THAT IS YOURS</small><h3>Your Store<br/>Online.</h3><p>Showcase your latest products.</p><span className="et-mini-button">Shop Now ↗</span></div>
          <div className="et-store-product-row"><span>FEATURED PRODUCT</span><span>NEW ARRIVAL</span><span>BEST SELLER</span></div>
        </div>
        <div className="et-phone"><div className="et-phone-top"/><b>MY STORE</b><span>Your Store<br/>Online.</span><i>Shop Now →</i></div>
        <div className="et-float et-float-one"><span>✓</span><div><small>YOUR ONLINE STORE</small><b>Ready to grow</b></div></div>
      </div>
    </section>

    <section className="et-steps" aria-label="Three simple steps to get online"><div className="et-steps-title">Get Online in<br/><em>3 Simple Steps</em></div><div className="et-step"><span>1</span><div><b>Create Your Free Account</b><small>Sign up in minutes.</small></div></div><i>›</i><div className="et-step"><span>2</span><div><b>Set Up Your Store</b><small>Add business details, choose a design and add products.</small></div></div><i>›</i><div className="et-step"><span>3</span><div><b>Share & Start Selling</b><small>Share your store link with customers.</small></div></div></section>

    <section className="et-section et-platforms" id="platforms"><div className="et-section-head"><div><div className="et-kicker">START FREE. GROW WITH EKHAYA.</div><h2>More tools for<br/><em>your next stage.</em></h2></div><p>Begin with a free online store, then add the business software and services that help you operate better and reach more customers.</p></div>
      <div className="et-product-grid">{products.map((product,index)=><article className={`et-product et-product-${index+1}`} key={product.number}><div className="et-product-head"><span>{product.number} / {product.status}</span><span>{product.label}</span></div><div className="et-product-icon">{product.icon}</div><h3>{product.name}</h3><p>{product.description}</p><a href={product.href}>{product.action} <span>↗</span></a></article>)}</div>
    </section>

    <section className="et-solutions" id="consultancy"><div className="et-solutions-copy"><div className="et-kicker">BUSINESS CONSULTANCY & ADVISORY</div><h2>Better service.<br/><em>Smarter operations. Stronger growth.</em></h2><p>Hands-on business support informed by real experience in customer support, sales, account management, logistics and operations leadership.</p><a href="mailto:hello@ekhayatech.co.za?subject=Business%20Consultancy" className="et-inline-link">Book a business consultation ↗</a></div>
      <div className="et-service-list"><div><span>01</span><p><b>Customer service training</b><small>Customer communication, complaint handling, service quality and customer retention.</small></p><i>↗</i></div><div><span>02</span><p><b>Business operations consulting</b><small>Process improvement, team accountability, logistics and operational efficiency.</small></p><i>↗</i></div><div><span>03</span><p><b>Strategic business growth</b><small>Sales development, customer acquisition, business planning and practical growth roadmaps.</small></p><i>↗</i></div><div><span>04</span><p><b>SaaS & digital enablement</b><small>Business software setup, workflow improvements and staff adoption support.</small></p><i>↗</i></div></div>
    </section>

    <section className="et-training" id="training"><div className="et-kicker">BUILD A CUSTOMER-FIRST TEAM</div><h2>Customer service is more than a department.<br/><em>It's your business reputation.</em></h2><p>Practical training for frontline staff, customer support teams, salespeople and business owners. Improve communication, confidence, complaint resolution and the customer experience.</p><a href="mailto:hello@ekhayatech.co.za?subject=Customer%20Service%20Training" className="et-button et-button-gold">Enquire About Training ↗</a></section>

    <section className="et-about" id="about"><div className="et-kicker">A PRACTICAL PARTNER FOR BUSINESS</div><h2>Technology built around<br/><em>real business needs.</em></h2><p>Ekhaya Technologies brings together digital products and practical consultancy to help small businesses build a stronger foundation, serve customers well and grow sustainably.</p><div className="et-about-points"><span>Customer-first service</span><span>Practical business strategy</span><span>Technology that supports growth</span></div></section>
    <section className="et-cta"><div><div className="et-kicker">YOUR BUSINESS DESERVES A HOME ONLINE</div><h2>Start for free.<br/>Grow with Ekhaya.</h2><p>Get online today or talk to us about taking your business to the next level.</p></div><div className="et-actions"><a href="https://ekhaya-digital-staging.onrender.com/" className="et-button et-button-gold">Create Your Free Store ↗</a><a href="mailto:hello@ekhayatech.co.za" className="et-button et-button-outline">Talk to our team</a></div></section>
    <footer className="et-footer"><Link href="/technologies-home" className="et-brand"><span className="et-brand-symbol">E</span><span><strong>EKHAYA</strong><small>TECHNOLOGIES</small></span></Link><p>Technology, training and strategic support for growing businesses.</p><small>© {new Date().getFullYear()} Ekhaya Technologies · South Africa</small></footer>
  </main>;
}