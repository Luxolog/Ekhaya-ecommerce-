import Link from "next/link";
import "./technologies-home.css";

export default function EkhayaTechnologiesCorporateHome() {
  return <main className="et-home">
    <header className="et-header">
      <Link href="/technologies-home" className="et-brand" aria-label="Ekhaya Technologies home"><span className="et-brand-symbol">E</span><span><strong>EKHAYA</strong><small>TECHNOLOGIES</small></span></Link>
      <nav className="et-nav" aria-label="Main navigation"><a href="#home">Home</a><a href="#saas">SaaS</a><a href="#k53">Ekhaya K53</a><a href="#consultancy">Consultancy</a></nav>
      <a className="et-header-cta" href="https://ekhaya-digital-staging.onrender.com/">Start Free ↗</a>
    </header>
    <section className="et-hero et-hero-free" id="home">
      <div className="et-hero-copy">
        <div className="et-kicker"><span/> DIGITAL SOLUTIONS & PRACTICAL BUSINESS SUPPORT</div>
        <h1>Build. Run. Grow.<br/><em>Your business, better.</em></h1>
        <p>Ekhaya Technologies brings together business software, driving-school learning tools and consultancy to help people build stronger businesses.</p>
        <div className="et-free-benefits"><span>✓ Start your online store for free</span><span>✓ Tools built for real business needs</span><span>✓ Training and strategic support</span></div>
        <div className="et-actions"><a className="et-button et-button-gold" href="https://ekhaya-digital-staging.onrender.com/">Get Started for Free <span>→</span></a><a className="et-button et-button-outline" href="#consultancy">Explore Consultancy</a></div>
        <div className="et-note">SaaS <i/> K53 Learning <i/> Consultancy</div>
      </div>
      <div className="et-hero-art et-store-hero" aria-label="Ekhaya business software on desktop and mobile">
        <div className="et-art-glow"/><div className="et-dashboard">
          <div className="et-dashboard-top"><span className="et-dots">● ● ●</span><b>EKHAYA BUSINESS</b><span>YOUR WORKSPACE</span></div>
          <div className="et-store-showcase"><small>YOUR BUSINESS AT A GLANCE</small><h3>Good things<br/>are growing.</h3><p>Tools and support to help your business move forward.</p><span className="et-mini-button">Explore Ekhaya ↗</span></div>
          <div className="et-store-product-row"><span>SAAS</span><span>K53 LEARNING</span><span>CONSULTANCY</span></div>
        </div>
        <div className="et-phone"><div className="et-phone-top"/><b>EKHAYA</b><span>Your business,<br/>online.</span><i>Explore →</i></div>
        <div className="et-float et-float-one"><span>✓</span><div><small>EKHAYA TECHNOLOGIES</small><b>Room to grow</b></div></div>
      </div>
    </section>
    <section className="et-steps" aria-label="Start with Ekhaya in three steps"><div className="et-steps-title">Your next step<br/><em>made simple.</em></div><div className="et-step"><span>1</span><div><b>Choose a solution</b><small>Find the platform or service that fits your needs.</small></div></div><i>›</i><div className="et-step"><span>2</span><div><b>Get started</b><small>Create an account or speak to our team.</small></div></div><i>›</i><div className="et-step"><span>3</span><div><b>Build and grow</b><small>Use practical tools and support to move forward.</small></div></div></section>

    <section className="et-section et-platforms" id="saas"><div className="et-section-head"><div><div className="et-kicker">01 / SAAS & BUSINESS SOFTWARE</div><h2>Run your business<br/><em>with confidence.</em></h2></div><p>Start online for free, then access digital tools to manage, promote and grow your business as your needs evolve.</p></div>
      <div className="et-product-grid">
        <article className="et-product et-product-1"><div className="et-product-head"><span>FREE TO START</span><span>ONLINE STORE</span></div><div className="et-product-icon">D</div><h3>Ekhaya Digital</h3><p>Create your own online store in simple steps. Start free with up to 5 products and grow by upgrading when you're ready.</p><a href="https://ekhaya-digital-staging.onrender.com/">Create a free store <span>↗</span></a></article>
        <article className="et-product et-product-2"><div className="et-product-head"><span>BUSINESS GROWTH</span><span>MARKETING</span></div><div className="et-product-icon">E</div><h3>Elevate</h3><p>Marketing guidance, business visibility and practical growth support to help you reach more customers.</p><a href="#consultancy">Explore growth support <span>↗</span></a></article>
        <article className="et-product et-product-3"><div className="et-product-head"><span>IN DEVELOPMENT</span><span>SALES & STOCK</span></div><div className="et-product-icon">P</div><h3>Ekhaya POS</h3><p>Tools designed to support point of sale, stock management and day-to-day business operations.</p><a href="mailto:hello@ekhayatech.co.za?subject=Ekhaya%20POS">Enquire about POS <span>↗</span></a></article>
        <article className="et-product et-product-4"><div className="et-product-head"><span>PRICE INTELLIGENCE</span><span>SELLER TOOLS</span></div><div className="et-product-icon">₱</div><h3>Ekhaya Price Checker</h3><p>Compare marketplace prices and estimate selling fees to make more informed pricing decisions.</p><a href="mailto:hello@ekhayatech.co.za?subject=Price%20Checker">Explore Price Checker <span>↗</span></a></article>
      </div>
    </section>

    <section className="et-solutions et-k53-section" id="k53"><div className="et-solutions-copy"><div className="et-kicker">02 / EKHAYA K53</div><h2>Learn the rules.<br/><em>Get ready for the road.</em></h2><p>A digital K53 learning and assessment platform designed to help driving schools organise learner practice, tests and progress in one place.</p><a href="https://ekhaya-k53-live-pilot.onrender.com/" className="et-inline-link">Explore Ekhaya K53 ↗</a></div>
      <div className="et-service-list"><div><span>01</span><p><b>Driving school workspace</b><small>Organise schools, learners and learning activity in a connected platform.</small></p><i>↗</i></div><div><span>02</span><p><b>Practice tests & question bank</b><small>Structured K53 questions and assessments to support learner preparation.</small></p><i>↗</i></div><div><span>03</span><p><b>Learner progress</b><small>Help schools keep track of learner activity and test performance.</small></p><i>↗</i></div></div>
    </section>

    <section className="et-training et-consultancy-section" id="consultancy"><div className="et-kicker">03 / CONSULTANCY & TRAINING</div><h2>Better service.<br/><em>Smarter operations. Stronger growth.</em></h2><p>Practical support for small businesses, built on hands-on experience across customer support, sales, account management, logistics, team supervision and business operations.</p>
      <div className="et-consultancy-grid"><article><span>01</span><h3>Customer service training</h3><p>Communication, complaint handling, service quality, customer experience and retention.</p></article><article><span>02</span><h3>Strategic business growth</h3><p>Business planning, sales development, customer acquisition and practical growth roadmaps.</p></article><article><span>03</span><h3>Operations & process improvement</h3><p>Improve workflows, team accountability, logistics, efficiency and everyday business performance.</p></article><article><span>04</span><h3>Digital enablement</h3><p>Choose and adopt digital tools, improve business workflows and help your team work smarter.</p></article></div>
      <a href="mailto:hello@ekhayatech.co.za?subject=Ekhaya%20Consultancy%20Enquiry" className="et-button et-button-gold">Talk to a Consultant ↗</a>
    </section>
    <section className="et-cta"><div><div className="et-kicker">YOUR BUSINESS DESERVES ROOM TO GROW</div><h2>Start for free.<br/>Grow with Ekhaya.</h2><p>Choose a digital platform or get practical support for your business.</p></div><div className="et-actions"><a href="https://ekhaya-digital-staging.onrender.com/" className="et-button et-button-gold">Create Your Free Store ↗</a><a href="mailto:hello@ekhayatech.co.za" className="et-button et-button-outline">Talk to our team</a></div></section>
    <footer className="et-footer"><Link href="/technologies-home" className="et-brand"><span className="et-brand-symbol">E</span><span><strong>EKHAYA</strong><small>TECHNOLOGIES</small></span></Link><p>SaaS, K53 learning and consultancy for growing businesses.</p><small>© {new Date().getFullYear()} Ekhaya Technologies · South Africa</small></footer>
  </main>;
}