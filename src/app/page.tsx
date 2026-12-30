"use client";

import Link from "next/link";

const divisions = [
  { name: "Ekhaya Digital", label: "DIGITAL COMMERCE & SAAS", tone: "mint", icon: "↗", description: "Affordable digital storefronts and business tools that help entrepreneurs take their business online, manage products and reach more customers.", points: ["Online stores and product catalogues", "Business tools and merchant workspace", "Digital growth and discoverability"], href: "https://digital.ekhayatech.co.za", action: "Explore Ekhaya Digital" },
  { name: "Ekhaya K53", label: "DRIVING SCHOOL TECHNOLOGY", tone: "blue", icon: "◉", description: "A digital platform built for driving schools to manage learners, deliver K53 practice and tests, and track progress.", points: ["Driving school and learner accounts", "K53 practice and online tests", "Learner progress tracking"], href: "https://ekhaya-k53-live-pilot.onrender.com", action: "Explore Ekhaya K53" },
  { name: "Ekhaya Business Consultancy", label: "BUSINESS SUPPORT & GROWTH", tone: "gold", icon: "↗", description: "Practical guidance and hands-on support for start-ups, entrepreneurs and small businesses ready to get organised and grow.", points: ["Business development and growth planning", "Marketing and customer acquisition", "Operations and process improvement"], href: "/consultancy", action: "Discover Consultancy" },
];

export default function EkhayaTechnologiesHomePage() {
  return <main className="ekh-home">
    <header className="ekh-nav">
      <Link href="/" className="ekh-brand" aria-label="Ekhaya Technologies homepage"><span className="ekh-symbol">E</span><span>EKHAYA <b>TECHNOLOGIES</b></span></Link>
      <nav><a href="#divisions">Our solutions</a><a href="#why-ekhaya">Why Ekhaya</a><a href="#about">About us</a></nav>
      <a className="ekh-nav-cta" href="#contact">Let’s talk <span>↗</span></a>
    </header>

    <section className="ekh-hero">
      <div className="ekh-hero-copy">
        <div className="ekh-eyebrow"><span/> SOUTH AFRICAN BUSINESS SOLUTIONS</div>
        <h1>Helping businesses<br/>build, <em>grow</em> and move<br/>forward.</h1>
        <p>Ekhaya Technologies brings together digital tools, specialised learning technology and practical business support to help entrepreneurs and organisations do business better.</p>
        <div className="ekh-actions"><a className="ekh-btn primary" href="#divisions">Explore our solutions <span>→</span></a><a className="ekh-text-link" href="#contact">Talk to our team ↗</a></div>
        <div className="ekh-hero-note"><span className="ekh-note-line"/> Practical support. Useful technology. Real business needs.</div>
      </div>
      <div className="ekh-hero-art" aria-label="Abstract illustration of connected business solutions">
        <div className="ekh-art-grid"/>
        <div className="ekh-orbit orbit-a"/><div className="ekh-orbit orbit-b"/>
        <div className="ekh-art-core"><span>EKHAYA</span><strong>Business<br/>made better.</strong><small>TECHNOLOGY · GROWTH · SUPPORT</small></div>
        <div className="ekh-art-chip chip-digital"><i>↗</i><span><small>DIVISION 01</small><b>Ekhaya Digital</b></span></div>
        <div className="ekh-art-chip chip-k53"><i>◉</i><span><small>DIVISION 02</small><b>Ekhaya K53</b></span></div>
        <div className="ekh-art-chip chip-consult"><i>✦</i><span><small>DIVISION 03</small><b>Business Consultancy</b></span></div>
        <div className="ekh-art-glow"/>
      </div>
    </section>

    <section className="ekh-divisions" id="divisions">
      <div className="ekh-section-intro"><div><div className="ekh-eyebrow dark">ONE COMPANY. THREE SOLUTIONS.</div><h2>Find the support<br/>your business <em>needs.</em></h2></div><p>Whether you need digital tools, a specialised platform or practical business guidance, Ekhaya brings solutions together under one roof.</p></div>
      <div className="ekh-division-grid">{divisions.map((d,i)=><article className={`ekh-division-card ${d.tone}`} key={d.name}>
        <div className="ekh-card-top"><span className="ekh-card-icon">{d.icon}</span><span className="ekh-card-number">0{i+1} / 03</span></div>
        <div className="ekh-card-label">{d.label}</div><h3>{d.name}</h3><p>{d.description}</p>
        <ul>{d.points.map(p=><li key={p}><span>✓</span>{p}</li>)}</ul>
        <a className="ekh-card-link" href={d.href}>{d.action} <span>→</span></a>
      </article>)}</div>
    </section>

    <section className="ekh-why" id="why-ekhaya"><div className="ekh-why-inner">
      <div className="ekh-why-heading"><div className="ekh-eyebrow">BUILT AROUND YOUR BUSINESS</div><h2>Why Choose Ekhaya<br/><em>Business Consultancy?</em></h2><p>We bring a practical, experience-led approach to helping businesses move forward.</p></div>
      <ul className="ekh-why-list"><li><span>✓</span>Real business experience (15+ years)</li><li><span>✓</span>Practical, results-driven support</li><li><span>✓</span>Solutions for small and growing businesses</li><li><span>✓</span>A focus on growth and sustainability</li><li><span>✓</span>Ongoing guidance, not just advice</li></ul>
    </div></section>

    <section className="ekh-about" id="about"><div className="ekh-about-mark">E<span>.</span></div><div><div className="ekh-eyebrow dark">A PRACTICAL PARTNER FOR PROGRESS</div><h2>We make business<br/>solutions <em>accessible.</em></h2><p>We believe small businesses deserve the right support and technology to compete, grow and create opportunities. Ekhaya Technologies combines hands-on business understanding with digital innovation to help turn challenges into practical next steps.</p><a href="#contact" className="ekh-text-link">Let’s discuss your business ↗</a></div></section>

    <section className="ekh-contact" id="contact"><div><div className="ekh-eyebrow">YOUR NEXT STEP STARTS HERE</div><h2>Have a business challenge?<br/><em>Let’s work on it together.</em></h2><p>Tell us what you’re building, what you need help with, or where you want your business to go.</p></div><a className="ekh-btn light" href="mailto:gozongo@live.com?subject=Ekhaya%20Technologies%20Business%20Enquiry">Start a conversation <span>↗</span></a></section>

    <footer className="ekh-footer"><Link href="/" className="ekh-brand"><span className="ekh-symbol">E</span><span>EKHAYA <b>TECHNOLOGIES</b></span></Link><span>Building Businesses. Enabling Growth.</span><span>© {new Date().getFullYear()} Ekhaya Technologies</span></footer>

    <style jsx>{`
      .ekh-home{--navy:#101d32;--deep:#091323;--gold:#f0c66a;--ink:#17243a;--muted:#647184;background:#fff;color:var(--ink);font-family:Arial,Helvetica,sans-serif}
      .ekh-nav{height:82px;display:flex;align-items:center;justify-content:space-between;padding:0 7%;border-bottom:1px solid #e9edf1;background:#fff}
      .ekh-brand{display:flex;align-items:center;gap:11px;text-decoration:none;color:var(--navy);font-size:15px;font-weight:800;letter-spacing:1.5px}.ekh-brand b{font-weight:500;color:#66748a}
      .ekh-symbol{width:35px;height:35px;border-radius:9px;background:var(--navy);color:var(--gold);display:grid;place-items:center;font-size:21px;font-family:Georgia,serif}
      .ekh-nav nav{display:flex;gap:32px}.ekh-nav nav a,.ekh-text-link{font-size:13px;color:#46546a;text-decoration:none;font-weight:600}.ekh-nav-cta{padding:12px 18px;border-radius:6px;background:var(--navy);color:white;text-decoration:none;font-size:13px}.ekh-nav-cta span{color:var(--gold);margin-left:10px}
      .ekh-hero{background:var(--deep);color:white;min-height:590px;padding:78px 7% 65px;display:grid;grid-template-columns:1fr 1fr;gap:35px;align-items:center;overflow:hidden}
      .ekh-eyebrow{font-size:10px;letter-spacing:2.2px;font-weight:700;color:#d9b25c;display:flex;align-items:center;gap:10px}.ekh-eyebrow>span{width:7px;height:7px;background:var(--gold);border-radius:50%}.ekh-eyebrow.dark{color:#8e6c25}
      .ekh-hero h1{font-size:clamp(38px,4.6vw,64px);line-height:1.08;letter-spacing:-2px;margin:26px 0 20px;font-weight:800}.ekh-hero h1 em,.ekh-section-intro h2 em,.ekh-about h2 em,.ekh-contact h2 em,.ekh-why h2 em{font-family:Georgia,serif;font-weight:400;color:var(--gold)}
      .ekh-hero-copy>p{max-width:540px;color:#c2ccda;font-size:16px;line-height:1.8}.ekh-actions{display:flex;align-items:center;gap:25px;margin-top:29px}.ekh-btn{display:inline-flex;align-items:center;gap:26px;padding:16px 20px;border-radius:5px;text-decoration:none;font-size:13px;font-weight:700}.ekh-btn.primary{background:var(--gold);color:#182238}.ekh-btn span{font-size:18px}.ekh-text-link{color:#d4dbe5}.ekh-hero-note{display:flex;align-items:center;gap:12px;color:#9eacbf;font-size:11px;margin-top:34px}.ekh-note-line{height:1px;width:25px;background:var(--gold)}
      .ekh-hero-art{position:relative;min-height:430px;display:grid;place-items:center}.ekh-art-grid{position:absolute;inset:10%;background-image:linear-gradient(#ffffff08 1px,transparent 1px),linear-gradient(90deg,#ffffff08 1px,transparent 1px);background-size:32px 32px;mask-image:radial-gradient(ellipse,black,transparent 70%)}.ekh-orbit{position:absolute;border:1px solid #ffffff16;border-radius:50%;width:350px;height:350px}.orbit-b{width:470px;height:470px;border-color:#d9b25c20}.ekh-art-core{z-index:2;width:255px;height:255px;border:1px solid #d8b45e66;border-radius:50%;background:radial-gradient(circle at 40% 30%,#1e3553,#0b1728 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 0 65px #d9b25c12}.ekh-art-core span{font-size:10px;letter-spacing:3px;color:var(--gold)}.ekh-art-core strong{font-size:29px;line-height:1.1;text-align:center;margin:15px 0}.ekh-art-core small{font-size:8px;letter-spacing:1.5px;color:#9aa8bc}.ekh-art-chip{position:absolute;z-index:3;display:flex;align-items:center;gap:12px;padding:13px 16px;border:1px solid #ffffff1c;background:#14243a;border-radius:8px;box-shadow:0 12px 35px #0004}.ekh-art-chip i{font-style:normal;color:var(--gold);font-size:22px}.ekh-art-chip span{display:flex;flex-direction:column;gap:4px}.ekh-art-chip small{font-size:8px;letter-spacing:1px;color:#8e9eb3}.ekh-art-chip b{font-size:12px;color:#fff}.chip-digital{top:50px;left:0}.chip-k53{right:0;top:175px}.chip-consult{bottom:50px;left:25px}.ekh-art-glow{position:absolute;width:280px;height:280px;background:#e5b64a12;filter:blur(55px);border-radius:50%}
      .ekh-divisions{padding:95px 7% 105px;background:#f7f8fa}.ekh-section-intro{display:flex;justify-content:space-between;align-items:end;gap:30px;margin-bottom:45px}.ekh-section-intro h2,.ekh-about h2{font-size:43px;line-height:1.12;letter-spacing:-1.3px;margin:18px 0}.ekh-section-intro h2 em,.ekh-about h2 em{color:#bd943e}.ekh-section-intro>p{max-width:420px;color:#6b7788;font-size:14px;line-height:1.8;margin-bottom:5px}
      .ekh-division-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}.ekh-division-card{background:white;border:1px solid #e4e8ed;border-radius:10px;padding:27px 25px 24px;display:flex;flex-direction:column;min-height:440px;box-shadow:0 8px 25px #13243a06}.ekh-card-top{display:flex;justify-content:space-between;align-items:center}.ekh-card-icon{width:42px;height:42px;border-radius:10px;background:#f3f4f6;display:grid;place-items:center;font-size:22px;color:var(--navy)}.ekh-card-number{font-size:9px;letter-spacing:1px;color:#9aa3b1}.ekh-card-label{font-size:9px;letter-spacing:1.5px;font-weight:700;color:#7d8796;margin-top:27px}.ekh-division-card h3{font-size:24px;line-height:1.2;margin:10px 0 13px;letter-spacing:-.5px}.ekh-division-card>p{font-size:13px;line-height:1.7;color:#697689;min-height:85px}.ekh-division-card ul{list-style:none;padding:0;margin:14px 0 25px}.ekh-division-card li{display:flex;gap:9px;font-size:11px;color:#526075;margin:10px 0}.ekh-division-card li span{color:#bd943e;font-weight:bold}.ekh-card-link{margin-top:auto;padding-top:18px;border-top:1px solid #e8ebef;display:flex;justify-content:space-between;color:#18263b;text-decoration:none;font-size:12px;font-weight:700}.ekh-card-link span{color:#b68b2c;font-size:17px}.ekh-division-card.mint{border-top:3px solid #6db6a2}.ekh-division-card.blue{border-top:3px solid #7395d0}.ekh-division-card.gold{border-top:3px solid #d5ae52}
      .ekh-why{background:linear-gradient(115deg,#091323,#172943);color:white;padding:80px 7%}.ekh-why-inner{display:grid;grid-template-columns:1fr 1fr;gap:65px;align-items:center;max-width:1200px;margin:auto}.ekh-why h2{font-size:42px;line-height:1.15;margin:20px 0}.ekh-why-heading>p{font-size:14px;line-height:1.8;color:#aebacc;max-width:440px}.ekh-why-list{list-style:none;padding:0;margin:0}.ekh-why-list li{display:flex;align-items:center;gap:17px;font-size:16px;margin:18px 0;color:#e2e7ee}.ekh-why-list li span{flex:0 0 31px;width:31px;height:31px;border-radius:50%;display:grid;place-items:center;background:var(--gold);color:#17243a;font-weight:bold}
      .ekh-about{padding:95px 10%;display:grid;grid-template-columns:220px 1fr;gap:60px;align-items:center}.ekh-about-mark{width:180px;height:180px;border-radius:38px;background:#101d32;color:white;font-family:Georgia,serif;font-size:115px;display:grid;place-items:center;box-shadow:15px 15px 0 #e6c36f}.ekh-about-mark span{color:var(--gold)}.ekh-about h2{font-size:39px}.ekh-about p{max-width:700px;font-size:14px;line-height:1.9;color:#657286}.ekh-about .ekh-text-link{display:inline-block;margin-top:14px;color:#9a762b}
      .ekh-contact{background:#101d32;color:white;padding:62px 7%;display:flex;align-items:center;justify-content:space-between;gap:35px}.ekh-contact h2{font-size:37px;line-height:1.18;margin:18px 0}.ekh-contact p{color:#b4c0d0;font-size:13px;line-height:1.8;max-width:540px}.ekh-btn.light{background:#f0c66a;color:#152238;white-space:nowrap}
      .ekh-footer{padding:27px 7%;display:flex;align-items:center;justify-content:space-between;gap:18px;color:#748092;font-size:10px}.ekh-footer .ekh-brand{font-size:12px}.ekh-footer .ekh-symbol{width:28px;height:28px;font-size:17px}
      @media(max-width:900px){.ekh-nav{padding:0 5%}.ekh-nav nav{gap:15px}.ekh-hero{padding:60px 5%;grid-template-columns:1fr}.ekh-hero-art{min-height:390px;max-width:560px;width:100%;margin:auto}.ekh-divisions{padding:70px 5%}.ekh-division-grid{grid-template-columns:1fr}.ekh-division-card{min-height:auto}.ekh-division-card>p{min-height:0}.ekh-why{padding:65px 5%}.ekh-why-inner{grid-template-columns:1fr;gap:30px}.ekh-about{padding:70px 7%;grid-template-columns:130px 1fr;gap:35px}.ekh-about-mark{width:115px;height:115px;font-size:75px;border-radius:25px}.ekh-contact{padding:55px 5%}}
      @media(max-width:600px){.ekh-nav{height:auto;padding:18px 5%;flex-wrap:wrap;gap:15px}.ekh-nav nav{order:3;width:100%;justify-content:space-between}.ekh-nav nav a{font-size:11px}.ekh-nav-cta{padding:10px 12px}.ekh-hero h1{font-size:42px}.ekh-hero-copy>p{font-size:14px}.ekh-actions{align-items:flex-start;flex-direction:column;gap:17px}.ekh-hero-art{min-height:320px;transform:scale(.88);margin:-15px auto}.ekh-art-core{width:210px;height:210px}.ekh-art-core strong{font-size:25px}.ekh-orbit{width:270px;height:270px}.orbit-b{width:350px;height:350px}.chip-digital{left:-10px;top:20px}.chip-k53{right:-10px;top:130px}.chip-consult{left:0;bottom:20px}.ekh-art-chip{padding:10px}.ekh-art-chip b{font-size:10px}.ekh-section-intro{display:block}.ekh-section-intro h2,.ekh-why h2{font-size:35px}.ekh-section-intro>p{margin-top:22px}.ekh-division-card{padding:23px}.ekh-why-list li{font-size:13px}.ekh-about{grid-template-columns:1fr;padding:65px 6%}.ekh-about-mark{width:75px;height:75px;font-size:50px;border-radius:17px}.ekh-about h2{font-size:34px}.ekh-contact{flex-direction:column;align-items:flex-start}.ekh-contact h2{font-size:31px}.ekh-footer{flex-direction:column;align-items:flex-start}.ekh-footer .ekh-brand{margin-bottom:8px}}
    `}</style>
  </main>;
}
