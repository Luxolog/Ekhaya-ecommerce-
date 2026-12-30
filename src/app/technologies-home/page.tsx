import Link from "next/link";
import "./technologies-home.css";

export default function EkhayaTechnologiesCorporateHome() {
  return <main className="et-home et-refresh">
    <header className="et-header">
      <Link href="/technologies-home" className="et-brand" aria-label="Ekhaya Technologies home"><span className="et-brand-symbol">⌂</span><span><strong>EKHAYA</strong><small>TECHNOLOGIES</small></span></Link>
      <div className="et-brand-descriptor">Business Technology<br/>Solutions &amp; Consultancy</div>
      <nav className="et-nav" aria-label="Main navigation"><a href="#home">Home</a><a href="#saas">SaaS⌄</a><a href="#k53">Ekhaya K53⌄</a><a href="#consultancy">Consultancy⌄</a><a href="#about">About</a><a href="#contact">Contact</a></nav>
      <a className="et-header-cta" href="https://ekhaya-digital-staging.onrender.com/">Get Started <span>→</span></a>
    </header>

    <section className="et-refresh-hero" id="home">
      <div className="et-refresh-hero-copy">
        <div className="et-refresh-kicker">TECHNOLOGY <i/> DRIVING SCHOOLS <i/> BUSINESS GROWTH</div>
        <h1>Start, Run and Grow<br/>Your Business with<br/><em>Ekhaya Technologies.</em></h1>
        <p>Digital platforms, a complete K53 driving-school solution and expert consultancy to help individuals and businesses operate, grow and succeed.</p>
        <div className="et-refresh-actions"><a className="et-refresh-primary" href="https://ekhaya-digital-staging.onrender.com/">Get Started Today <span>→</span></a><a className="et-refresh-secondary" href="#consultancy">▦ &nbsp; Book a Consultation</a></div>
        <div className="et-refresh-proof"><span>✓ Practical solutions</span><span>✓ Built for business</span><span>✓ Support to help you grow</span></div>
      </div>
      <div className="et-refresh-visual" aria-label="Ekhaya Technologies workspace showing SaaS, K53 and Consultancy">
        <div className="et-refresh-laptop">
          <div className="et-refresh-screen-top"><span>⌂ EKHAYA <small>TECHNOLOGIES</small></span><span>YOUR BUSINESS WORKSPACE</span><b>•••</b></div>
          <div className="et-refresh-screen">
            <small>WELCOME TO EKHAYA TECHNOLOGIES</small><h2>Your business,<br/>training and growth<br/>in one place.</h2>
            <div className="et-refresh-mini-cards"><div className="mini-saas"><b>▣</b><strong>SaaS</strong><small>Business Software</small><span>→</span></div><div className="mini-k53"><b>♧</b><strong>Ekhaya K53</strong><small>Driving Schools</small><span>→</span></div><div className="mini-consult"><b>♙</b><strong>Consultancy</strong><small>Business Growth</small><span>→</span></div></div>
          </div>
        </div>
        <div className="et-refresh-laptop-base"/>
        <div className="et-refresh-mug"><span>⌂</span><b>EKHAYA</b><small>TECHNOLOGIES</small></div>
        <div className="et-refresh-float"><span>✓</span><div><small>EKHAYA TECHNOLOGIES</small><b>Room to grow</b></div></div>
      </div>
    </section>

    <section className="et-refresh-solutions" aria-labelledby="solutions-title"><div className="et-refresh-section-title"><span/><h2 id="solutions-title">Our Solutions</h2><span/></div><p className="et-refresh-subtitle">Three core solutions to help you build, operate and grow your business.</p>
      <div className="et-refresh-pillar-grid">
        <article className="et-refresh-pillar et-pillar-saas" id="saas"><div className="et-refresh-pillar-heading"><span className="et-pillar-icon">▣</span><h3>SaaS &amp; Business Software</h3></div><p>Digital tools to start, run and grow your business online.</p><ul><li>Ekhaya Digital – start your online store for FREE</li><li>Ekhaya POS – sales, stock and reports</li><li>Ekhaya Price Checker – compare marketplace prices</li><li>Ekhaya Elevate – marketing and business growth</li></ul><a href="https://ekhaya-digital-staging.onrender.com/" className="et-pillar-cta">Explore SaaS Solutions <span>→</span></a><div className="et-pillar-art et-shop-art"><span>🛍</span><small>YOUR STORE<br/>ONLINE</small></div></article>
        <article className="et-refresh-pillar et-pillar-k53" id="k53"><div className="et-refresh-pillar-heading"><span className="et-pillar-icon">♧</span><h3>Ekhaya K53</h3></div><p>A complete driving school platform.</p><ul><li>Manage your driving school online</li><li>Register and manage learners</li><li>K53 question banks and practice tests</li><li>Track learner progress and results</li></ul><a href="https://ekhaya-k53-live-pilot.onrender.com/" className="et-pillar-cta">Explore Ekhaya K53 <span>→</span></a><div className="et-pillar-art et-car-art"><span>🚘</span><small>LEARN.<br/>PRACTISE.<br/>PROGRESS.</small></div></article>
        <article className="et-refresh-pillar et-pillar-consult" id="consultancy"><div className="et-refresh-pillar-heading"><span className="et-pillar-icon">♙</span><h3>Consultancy</h3></div><p>Expert training and business growth support.</p><ul><li>Customer service training</li><li>Business operations consulting</li><li>Sales and customer acquisition</li><li>Process improvement and cost control</li><li>Digital transformation and SaaS adoption</li></ul><a href="mailto:hello@ekhayatech.co.za?subject=Consultancy%20Enquiry" className="et-pillar-cta">Book a Consultancy <span>→</span></a><div className="et-pillar-art et-growth-art"><span>↗</span><small>PLAN.<br/>IMPROVE.<br/>GROW.</small></div></article>
      </div>
    </section>

    <section className="et-refresh-free" id="free-store"><div><span className="et-refresh-kicker">YOUR BUSINESS DESERVES A HOME</span><h2>Start your online store<br/><em>for free. In simple steps.</em></h2><p>Get your products online, create your own business space and start reaching customers. No technical experience needed to begin.</p><div className="et-refresh-actions"><a className="et-refresh-primary" href="https://ekhaya-digital-staging.onrender.com/">Create Your Free Store →</a><a className="et-refresh-secondary" href="https://ekhaya-digital-staging.onrender.com/">See How It Works</a></div></div><div className="et-refresh-three-steps"><div><span>1</span><b>Create your account</b><small>Sign up in a few simple steps.</small></div><div><span>2</span><b>Add your products</b><small>Upload products and your business details.</small></div><div><span>3</span><b>Publish your store</b><small>Share your store and start selling online.</small></div></div></section>

    <section className="et-refresh-about" id="about"><span className="et-refresh-kicker">BUSINESS EXPERIENCE. DIGITAL SOLUTIONS.</span><h2>We understand business<br/><em>because we’ve worked in it.</em></h2><p>Ekhaya Technologies combines practical experience in customer service, sales, account management, logistics and operations with digital tools that help businesses work smarter and grow sustainably.</p><a href="mailto:hello@ekhayatech.co.za?subject=Talk%20to%20Ekhaya%20Technologies" className="et-refresh-secondary">Talk to our team ↗</a></section>

    <footer className="et-refresh-footer" id="contact"><Link href="/technologies-home" className="et-brand"><span className="et-brand-symbol">⌂</span><span><strong>EKHAYA</strong><small>TECHNOLOGIES</small></span></Link><p>Business technology solutions &amp; consultancy.</p><div><a href="#saas">SaaS</a><a href="#k53">Ekhaya K53</a><a href="#consultancy">Consultancy</a><a href="mailto:hello@ekhayatech.co.za">Contact</a></div><small>© {new Date().getFullYear()} Ekhaya Technologies · South Africa</small></footer>
  </main>;
}