import Link from "next/link";
import "./technologies-home.css";

const products = [
  { number: "01", icon: "D", name: "Ekhaya Digital", label: "WEBSITE, E-COMMERCE & GROWTH", description: "Build your online presence, run your store and use Ekhaya Elevate marketing, content and business-growth features already integrated into the Digital platform.", href: "https://digital.ekhayatech.co.za/", action: "Explore Ekhaya Digital", status: "LIVE PLATFORM" },
  { number: "02", icon: "E", name: "Ekhaya Elevate", label: "MARKETING & BUSINESS GROWTH", description: "A distinct marketing and growth solution with campaign planning, content support, business insights and practical growth guidance. Its features are also available inside Ekhaya Digital.", href: "/elevate", action: "Explore Ekhaya Elevate", status: "PRODUCT" },
  { number: "03", icon: "P", name: "Ekhaya POS", label: "POINT OF SALE & STOCK", description: "A point-of-sale and business operations system is in development. We are preparing it before opening it to customers.", href: "mailto:hello@ekhayatech.co.za?subject=Ekhaya%20POS%20updates", action: "Coming soon", status: "IN DEVELOPMENT" },
  { number: "04", icon: "₱", name: "Ekhaya Price Checker", label: "MARKETPLACE PRICE INTELLIGENCE", description: "Help sellers compare marketplace prices, estimate selling fees and make more informed pricing decisions.", href: "mailto:hello@ekhayatech.co.za?subject=Ekhaya%20Price%20Checker", action: "Learn about Price Checker", status: "PRODUCT" },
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
          <a href="#home">Home</a><a href="#platforms">Platforms</a><a href="#solutions">Solutions</a><a href="#about">About</a>
        </nav>
        <a className="et-header-cta" href="mailto:hello@ekhayatech.co.za">Partner with us <span>↗</span></a>
      </header>

      <section className="et-hero" id="home">
        <div className="et-hero-copy">
          <div className="et-kicker"><span/> DIGITAL SOLUTIONS FOR GROWING BUSINESSES</div>
          <h1>Build. Run. Grow.<br/><em>Your business, better.</em></h1>
          <p>Simple, practical digital solutions to help your business get online, manage operations and reach more customers.</p>
          <div className="et-actions"><a className="et-button et-button-dark" href="#platforms">Explore our platforms <span>→</span></a><a className="et-button et-button-outline" href="mailto:hello@ekhayatech.co.za">Talk to our team</a></div>
          <div className="et-note">Designed for business <i/> Rooted in South Africa <i/> Ready to grow</div>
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

      <div className="et-benefits"><div><span>01</span><p><b>Easy to get started</b><small>Clear tools. Practical setup.</small></p></div><div><span>02</span><p><b>One connected ecosystem</b><small>Solutions that work together.</small></p></div><div><span>03</span><p><b>Local perspective</b><small>Made with South African businesses in mind.</small></p></div></div>

      <section className="et-section" id="platforms">
        <div className="et-section-head"><div><div className="et-kicker">THE EKHAYA ECOSYSTEM</div><h2>Everything you need.<br/><em>Nothing you don't.</em></h2></div><p>Distinct digital products under one technology brand. Ekhaya Digital already includes Ekhaya Elevate growth features, while Elevate also has its own product identity.</p></div>
        <div className="et-product-grid">{products.map((product, index)=><article className={`et-product et-product-${index+1}`} key={product.number}>
          <div className="et-product-head"><span>{product.number} / {product.status}</span><span>{product.label}</span></div>
          <div className="et-product-icon">{product.icon}</div><h3>{product.name}</h3><p>{product.description}</p><a href={product.href}>{product.action} <span>↗</span></a>
        </article>)}</div>
      </section>

      <section className="et-solutions" id="solutions"><div className="et-solutions-copy"><div className="et-kicker">MORE THAN OFF-THE-SHELF SOFTWARE</div><h2>Technology that fits<br/><em>the way you work.</em></h2><p>When your business needs something more specific, we help shape digital systems around your workflows and goals.</p><a href="mailto:hello@ekhayatech.co.za" className="et-inline-link">Discuss a custom solution ↗</a></div>
        <div className="et-service-list"><div><span>01</span><p><b>Custom applications</b><small>Web and mobile applications shaped around your organisation.</small></p><i>↗</i></div><div><span>02</span><p><b>Business systems</b><small>Connected workflows that reduce repetitive work.</small></p><i>↗</i></div><div><span>03</span><p><b>E-commerce solutions</b><small>Online stores and digital selling infrastructure.</small></p><i>↗</i></div></div>
      </section>

      <section className="et-about" id="about"><div className="et-kicker">A PRACTICAL TECHNOLOGY PARTNER</div><h2>Good technology should feel<br/><em>easy to use.</em></h2><p>We believe business technology should be accessible, dependable and focused on the work that matters. Ekhaya brings useful digital tools together so businesses can move forward with confidence.</p><div className="et-about-points"><span>Thoughtful by design</span><span>Built around real needs</span><span>Support as you grow</span></div></section>

      <section className="et-cta"><div><div className="et-kicker">LET'S BUILD WHAT'S NEXT</div><h2>Your next step starts<br/>with a better system.</h2><p>Tell us what your business needs. Let's find a practical way forward.</p></div><a href="mailto:hello@ekhayatech.co.za" className="et-button et-button-gold">Start a conversation <span>↗</span></a></section>
      <footer className="et-footer"><Link href="/technologies-home" className="et-brand"><span className="et-brand-symbol">E</span><span><strong>EKHAYA</strong><small>TECHNOLOGIES</small></span></Link><p>Practical digital solutions for businesses ready to move forward.</p><small>© {new Date().getFullYear()} Ekhaya Technologies · South Africa</small></footer>
    </main>
  );
}
