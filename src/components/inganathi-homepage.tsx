import Link from "next/link";
import type { PublicStore } from "@/lib/storefront";

const services = [
  { icon: "▣", title: "Learners Licence Lessons", detail: "using computer gadgets" },
  { icon: "◉", title: "Code 8 & Code 10 Driver", detail: "Training Lessons" },
  { icon: "▰", title: "Automatic Vehicle Driving Lessons", detail: "" },
  { icon: "♟", title: "Students (Special) Package,", detail: "Retail Employees Package, etc." },
  { icon: "↔", title: "Professional and Friendly Services", detail: "" },
];

export default function InganathiHomepage({ store }: { store: PublicStore }) {
  const slug = store.slug;
  const whatsapp = "https://wa.me/27713264047?text=Hi%20Inganathi%20Driving%20Academy%2C%20I%20would%20like%20to%20enquire%20about%20your%20services.";
  return (
    <main className="inganathi-home">
      <header className="inganathi-header">
        <Link href={`/s/${slug}`} className="inganathi-brand" aria-label="Inganathi Driving Academy home">
          <img src="/inganathi-logo.svg" alt="Inganathi Driving Academy logo" />
          <span>LEARNER’S LICENCE &amp; DRIVING LESSONS SUPPORT</span>
        </Link>
        <nav aria-label="Main navigation">
          <Link className="active" href={`/s/${slug}`}>Home</Link>
          <a href="#why-inganathi">Why Inganathi</a>
          <a href="#our-services">Our Services <b>⌄</b></a>
          <Link href={`/s/${slug}/collections`}>Packages</Link>
          <a href={whatsapp} target="_blank" rel="noopener noreferrer">Contact</a>
        </nav>
        <a className="inganathi-header-phone" href="tel:+27713264047">☎ <span>+27 71 326 4047</span></a>
        <a className="inganathi-header-cta" href={whatsapp} target="_blank" rel="noopener noreferrer">▦ &nbsp; Enquire Now</a>
      </header>

      <section className="inganathi-hero-grid" aria-label="Inganathi Driving Academy welcome, mission and services">
        <article className="inganathi-panel inganathi-welcome">
          <div className="inganathi-panel-kicker"><i/> WELCOME TO</div>
          <h1>INGANATHI<br/>DRIVING<br/><em>ACADEMY</em></h1>
          <p className="inganathi-support-line">LEARNER’S LICENCE &amp; DRIVING LESSONS SUPPORT</p>
          <p className="inganathi-welcome-copy">We equip our learners with the relevant knowledge, essential driving skills and road safety awareness to confidently navigate South Africa&apos;s challenging road environment.</p>
          <blockquote>We don’t just produce drivers; we develop responsible drivers who value and protect lives.</blockquote>
          <div className="inganathi-hero-actions">
            <Link className="inganathi-red-button" href={`/s/${slug}/collections`}>◉ &nbsp; Explore Packages <span>→</span></Link>
            <a className="inganathi-dark-button" href={whatsapp} target="_blank" rel="noopener noreferrer">▦ &nbsp; Enquire Now</a>
          </div>
        </article>

        <article className="inganathi-panel inganathi-mission" id="why-inganathi">
          <img className="inganathi-mission-logo" src="/inganathi-logo.svg" alt="Inganathi Driving Academy" />
          <div className="inganathi-mission-kicker"><i/> WHY INGANATHI WAS ESTABLISHED <i/></div>
          <h2>DRIVING OPENS DOORS.<br/><em>ROAD SAFETY PROTECTS LIVES.</em></h2>
          <div className="inganathi-mission-rule"/>
          <div className="inganathi-mission-copy">
            <p>In South Africa, a driver’s licence is an essential requirement for many jobs and a pathway to independence and opportunity. Yet the toll of road crashes remains painfully high—and few people can say they have never been affected, directly or indirectly, by a road tragedy.</p>
            <p>That is why Inganathi was established: to invest in road-safety education and driving preparation that empower South Africans with the knowledge, practical skills and confidence they need to make safer decisions, protect themselves and others, and move forward in life.</p>
          </div>
          <img className="inganathi-training-car" src="/images/inganathi/Code%208%20Automatic.png" alt="Inganathi branded driving academy training car" />
        </article>

        <article className="inganathi-panel inganathi-services" id="our-services">
          <div className="inganathi-services-heading"><span className="inganathi-car-icon">🚘</span><h2>OUR SERVICES</h2></div>
          <div className="inganathi-services-rule"/>
          <ul>
            {services.map((service, index) => (
              <li key={index}>
                <span className="inganathi-service-icon">{service.icon}</span>
                <span className="inganathi-service-text"><strong>{service.title}</strong>{service.detail ? <small>{service.detail}</small> : null}</span>
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={`Enquire about ${service.title}`}>›</a>
              </li>
            ))}
          </ul>
        </article>
      </section>

      <section className="inganathi-benefit-bar" aria-label="Academy benefits">
        <article><span>♢</span><div><strong>Trusted &amp; Professional</strong><small>Safe, friendly and reliable service</small></div></article>
        <article><span>♧</span><div><strong>Learner Support</strong><small>Guidance from start to licence</small></div></article>
        <article><span>🚘</span><div><strong>Driving Lessons</strong><small>Practical, hands-on training</small></div></article>
        <article><span>♟</span><div><strong>Flexible Packages</strong><small>For students, employees and individuals</small></div></article>
      </section>
      <footer className="inganathi-home-footer"><span>Inganathi Driving Academy · Learner’s Licence &amp; Driving Lessons Support</span><a href={whatsapp} target="_blank" rel="noopener noreferrer">Chat on WhatsApp ↗</a><small>Powered by Ekhaya Digital</small></footer>
    </main>
  );
}
