import Link from "next/link";
import "./technologies-home.css";

const products = [
  { number: "01", icon: "D", name: "Ekhaya Digital", label: "WEBSITE, E-COMMERCE & GROWTH", description: "Create and manage your online store for free, start with up to 5 products, then grow into more powerful business tools as you need them.", href: "https://ekhaya-digital-staging.onrender.com/", action: "Explore Ekhaya Digital", status: "LIVE PLATFORM" },
  { number: "02", icon: "E", name: "Ekhaya Elevate", label: "MARKETING & BUSINESS GROWTH", description: "A distinct marketing and growth solution with campaign planning, content support, business insights and practical growth guidance. Its features are also available inside Ekhaya Digital.", href: "https://ekhayatech.co.za/elevate", action: "Explore Ekhaya Elevate", status: "PRODUCT" },
  { number: "03", icon: "P", name: "Ekhaya POS", label: "POINT OF SALE & STOCK", description: "A point-of-sale and business operations system is in development. We are preparing it before opening it to customers.", href: "https://ekhayatech.co.za/pos", action: "Explore Ekhaya POS", status: "IN DEVELOPMENT" },
  { number: "04", icon: "₱", name: "Ekhaya Price Checker", label: "MARKETPLACE PRICE INTELLIGENCE", description: "Help sellers compare marketplace prices, estimate selling fees and make more informed pricing decisions.", href: "https://ekhayatech.co.za/price-checker", action: "Learn about Price Checker", status: "PRODUCT" },\n  { number: "05", icon: "G", name: "Ekhaya Business Growth", label: "CONSULTING, TRAINING & ADVISORY", description: "Practical customer service training, business operations consulting and strategic growth support—backed by real-world sales, logistics, management and customer support experience.", href: "mailto:hello@ekhayatech.co.za?subject=Ekhaya%20Business%20Growth%20Consultancy", action: "Explore consultancy services", status: "NEW SERVICE" },
];

export default function EkhayaTechnologiesCorporateHome() {
  return (
    <main className="et-home">
      <header className="et-header">
        <Link href="/technologies-home" className="et-brand" aria-label="Ekhaya Technologies home">
          <span className="et-brand-symbol">E</span>
          <span><strong>EKHAYA</strong><small>TECHNOLOGIES</small></span>
        </Link>
        <nav className="et-nav" aria-label="Main navigation">
          <a href="#home">Home</a><a href="#platforms">Platforms</a><a href="#solutions">Consultancy</a><a href="#about">About</a>
        </nav>
        <a className="et-header-cta" href="mailto:hello@ekhayatech.co.za">Partner with us <span>↗</span></a>
      </header>

      <section className="et-hero" id="home">
        <div className="et-hero-copy">
          <div className="et-kicker"><span/> TECHNOLOGY  |  CONSULTANCY  |  TRAINING  |  BUSINESS GROWTH</div>
          <h1>Run, Grow and Sell Online<br/><em>with Ekhaya Technologies.</em></h1>
          <p>We give entrepreneurs and businesses the technology, training and strategic support to operate efficiently, serve customers better and grow sustainably.</p>
          <div className="et-actions"><a className="et-button et-button-dark" href="https://ekhaya-digital-staging.onrender.com/">Get Started for Free <span>→</span></a><a className="et-button et-button-outline" href="mailto:hello@ekhayatech.co.za?subject=Book%20a%20Consultation">Book a Consultation</a></div>
          <div className="et-note">Free online store <i/> Simple setup <i/> Grow at your own pace</div>
        </div>
        <div className="et-hero-art" aria-label="Illustration of a business dashboard on a laptop">
          <div className="et-art-glow"/><div className="et-dashboard">
            <div className="et-dashboard-top"><span className="et-dots">● ● ●</span><b>EKHAYA BUSINESS</b><span>•••</span></div>
            <div className="et-dashboard-body"><aside><b>EKHAYA</b><span className="active">Overview</span><span>Products</span><span>Orders</span><span>Customers</span><span>Reports</span></aside>
              <div className="et-dash-main"><small>YOUR BUSINESS AT A GLANCE</small><h3>Good things are growing.</h3><div className="et-stat-row"><div><small>ORDERS</small><strong>24</strong></div><div><small>SALES</small><strong>R18,450</strong></div><div><small>PRODUCTS</small><strong>48</strong></div></div><div className="et-chart"><span/><span/><span/><span/><span/><span/><span/><span/><span/><span/><span/><span/></div></div>
            </div>
          </div>
          <div className="et-phone"><div className="et-phone-top"/><b>EKHAYA</b><span>Your business,<br/>online.</span><i>Explore store →</i></div>
          <div className="et-float et-float-one"><span>✓</span><div><small>ONE CONNECTED SUITE</small><b>Work, made simpler</b></div></div>
          <div className="et-float et-float-two"><span>↗</span><div><small>BUILT FOR BUSINESS</small><b>Room to grow</b></div></div>
        </div>
      </section>

\n      <section className="et-free-store" id="free-store">\n        <div className="et-free-copy"><span className="et-free-label">✦ OWN AN ONLINE STORE</span><h2>Start Your Online Store<br/>for <em>FREE</em></h2><p>Get your own online store in minutes. No setup fees. No credit card required.</p><ul><li>✓ Add up to 5 products on the free plan</li><li>✓ Choose a professional design</li><li>✓ Start showcasing your products online</li></ul><a className="et-button et-button-gold" href="https://ekhaya-digital-staging.onrender.com/">Create Your Free Store <span>→</span></a></div>\n        <div className="et-free-visual"><div className="et-store-browser"><div className="et-browser-bar"><span>● ● ●</span><b>YOUR ONLINE STORE</b><span>EKHAYA DIGITAL</span></div><div className="et-store-banner"><small>A STORE THAT IS YOURS</small><h3>Made to make<br/>it yours.</h3><span>EXPLORE YOUR COLLECTION ↗</span></div><div className="et-store-products"><div><span className="et-product-shape et-shape-one"></span><small>FEATURED PRODUCT</small></div><div><span className="et-product-shape et-shape-two"></span><small>NEW ARRIVAL</small></div></div></div><div className="et-store-float">✓ <span><small>STORE STATUS</small><b>Ready to grow</b></span></div></div>\n      </section>\n      <section className="et-steps"><div className="et-steps-title">Get Your Online Store<br/>in <em>3 Simple Steps</em></div><div className="et-step"><span>1</span><div><b>Create Your Free Account</b><small>Sign up in minutes.</small></div></div><i>›</i><div className="et-step"><span>2</span><div><b>Set Up Your Store</b><small>Add your business details, choose a design and add products.</small></div></div><i>›</i><div className="et-step"><span>3</span><div><b>Start Selling Online</b><small>Share your store link and start receiving enquiries or orders.</small></div></div></section>\n\n      <div className="et-benefits"><div><span>01</span><p><b>Easy to get started</b><small>Clear tools. Practical setup.</small></p></div><div><span>02</span><p><b>One connected ecosystem</b><small>Solutions that work together.</small></p></div><div><span>03</span><p><b>Local perspective</b><small>Made with South African businesses in mind.</small></p></div></div>

      <section className="et-section" id="platforms">
        <div className="et-section-head"><div><div className="et-kicker">THE EKHAYA ECOSYSTEM</div><h2>Everything you need.<br/><em>Nothing you don't.</em></h2></div><p>Start with a free online store, then explore the software, training and consultancy services that help your business keep growing.</p></div>
        <div className="et-product-grid">{products.map((product, index)=><article className={`et-product et-product-${index+1}`} key={product.number}>
          <div className="et-product-head"><span>{product.number} / {product.status}</span><span>{product.label}</span></div>
          <div className="et-product-icon">{product.icon}</div><h3>{product.name}</h3><p>{product.description}</p><a href={product.href}>{product.action} <span>↗</span></a>
        </article>)}</div>
      </section>

      <section className="et-solutions" id="solutions"><div className="et-solutions-copy"><div className="et-kicker">MORE THAN OFF-THE-SHELF SOFTWARE</div><h2>Technology, training and strategy<br/><em>for your next stage of growth.</em></h2><p>Ekhaya combines practical digital tools with hands-on business support. We help teams deliver better customer service, improve day-to-day operations and build realistic strategies for sustainable growth.</p><a href="mailto:hello@ekhayatech.co.za" className="et-inline-link">Discuss a custom solution ↗</a></div>
        <div className="et-service-list"><div><span>01</span><p><b>Customer service training</b><small>Customer communication, complaint resolution, service quality and retention.</small></p><i>↗</i></div><div><span>02</span><p><b>Business operations consulting</b><small>Process improvement, staff accountability, logistics and operational efficiency.</small></p><i>↗</i></div><div><span>03</span><p><b>Strategic growth advisory</b><small>Sales development, customer acquisition, business planning and growth roadmaps.</small></p><i>↗</i></div><div><span>04</span><p><b>Digital systems & SaaS enablement</b><small>Business software setup, workflows and staff adoption support.</small></p><i>↗</i></div></div>
      </section>

      <section className="et-about" id="about"><div className="et-kicker">A PRACTICAL TECHNOLOGY PARTNER</div><h2>Good technology should feel<br/><em>easy to use.</em></h2><p>We believe businesses need more than software. They need capable teams, strong customer relationships, effective systems and a clear strategy. Ekhaya combines practical technology with business experience and support to help organisations move forward with confidence.</p><div className="et-about-points"><span>Customer-first service</span><span>Practical business strategy</span><span>Technology that supports growth</span></div></section>

      <section className="et-cta"><div><div className="et-kicker">LET'S BUILD WHAT'S NEXT</div><h2>Serve better. Run smarter.<br/>Grow with Ekhaya.</h2><p>Tell us where your business is today and where you want it to go.</p></div><a href="mailto:hello@ekhayatech.co.za" className="et-button et-button-gold">Start a conversation <span>↗</span></a></section>
      <footer className="et-footer"><Link href="/technologies-home" className="et-brand"><span className="et-brand-symbol">E</span><span><strong>EKHAYA</strong><small>TECHNOLOGIES</small></span></Link><p>Practical digital solutions for businesses ready to move forward.</p><small>© {new Date().getFullYear()} Ekhaya Technologies · South Africa</small></footer>
    </main>
  );
}
