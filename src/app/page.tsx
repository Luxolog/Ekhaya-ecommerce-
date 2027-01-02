import Link from "next/link";
import { headers } from "next/headers";
import PublicStorePage from "./s/[slug]/page";
import { createClient } from "@/lib/supabase/server";

export const revalidate = 300;

type Plan = { code:string; name:string; monthly_price_zar:number|string; max_stores:number; max_products:number; custom_domain:boolean; advanced_analytics:boolean; professional_email:boolean };
const fallback:Plan[]=[
 {code:"free",name:"Free",monthly_price_zar:0,max_stores:1,max_products:5,custom_domain:false,advanced_analytics:false,professional_email:false},
 {code:"growth",name:"Growth",monthly_price_zar:89,max_stores:1,max_products:30,custom_domain:true,advanced_analytics:false,professional_email:false},
 {code:"business",name:"Business",monthly_price_zar:149,max_stores:1,max_products:100,custom_domain:true,advanced_analytics:true,professional_email:false},
 {code:"scale",name:"Scale",monthly_price_zar:199,max_stores:3,max_products:500,custom_domain:true,advanced_analytics:true,professional_email:false}
];
const descriptions:Record<string,string>={free:"A simple starting point for your first online store.",growth:"More room to build your catalogue and brand.",business:"More products and insight as your business grows.",scale:"More room for multiple stores and larger catalogues."};
const money=(v:number|string)=>new Intl.NumberFormat("en-ZA",{style:"currency",currency:"ZAR",maximumFractionDigits:0}).format(Number(v)||0);

export default async function DigitalEntryPage(){
 const requestHeaders = await headers();
 const rawHost = requestHeaders.get("x-forwarded-host") || requestHeaders.get("host") || "";
 const hostHeader = rawHost.split(",")[0].trim().toLowerCase().split(":")[0].replace(/\\.$/, "");
 if (hostHeader === "inganathi.co.za" || hostHeader === "www.inganathi.co.za" || hostHeader === "inganathi-new-ui-staging.onrender.com") {
  return <PublicStorePage params={Promise.resolve({ slug: "inganathi-driving-academy" })} />;
 }

 let plans=fallback;
 try{
  const supabase=await createClient();
  const {data,error}=await supabase.from("plans").select("code,name,monthly_price_zar,max_stores,max_products,custom_domain,advanced_analytics,professional_email").eq("is_active",true).order("monthly_price_zar",{ascending:true});
  if(!error&&data?.length)plans=data as Plan[];
 }catch{/* Keep the public page available if the plan lookup is temporarily unavailable. */}
 return <main>
  <header className="site-header">
   <Link className="brand" href="/" aria-label="Ekhaya Digital home"><img className="brand-mark-image" src="/brand/ekhaya-digital-mark.svg" alt=""/><span>ekhaya<span className="brand-light"> digital</span></span></Link>
   <nav className="nav-links" aria-label="Main navigation"><a href="#features">Features</a><a href="#how-it-works">How it works</a><a href="#pricing">Pricing</a></nav>
   <div style={{display:"flex",gap:14,alignItems:"center"}}><Link className="text-link" href="/login">Sign in</Link><Link className="button button-dark header-cta" href="/signup">Create your store <span>→</span></Link></div>
  </header>
  <section className="hero">
   <div><div className="eyebrow"><span className="eyebrow-dot"/> YOUR BUSINESS DESERVES A HOME</div><h1>Your business.<br/><em>Your own online store.</em></h1>
    <p className="hero-description">Create a home for your products online. Ekhaya Digital helps you set up your store, organise your catalogue and manage customer orders in one place.</p>
    <div className="hero-actions"><Link className="button button-primary" href="/signup">Start with a free store <span>→</span></Link><Link className="text-link" href="#pricing">Explore plans <span>↓</span></Link></div>
    <div className="hero-note"><span className="note-line"/> Start free. Choose a plan when you need more.</div>
   </div>
   <div className="hero-visual" aria-label="Illustration of an online store"><div className="visual-orbit"/><div className="visual-orbit orbit-two"/>
    <div className="store-window"><div className="window-top"><span className="window-dots"><i/><i/><i/></span><span>YOUR ONLINE STORE</span><span>EKHAYA DIGITAL</span></div>
     <div className="store-banner"><span className="store-kicker">A STORE THAT IS YOURS</span><strong>Made to<br/>make it yours.</strong><span className="store-shop">EXPLORE THE COLLECTION ↗</span></div>
     <div className="store-products"><div className="product-tile"><span>FEATURED PRODUCT</span><div className="product-shape shape-one"/><b>Your product</b><small>R 249.00</small></div><div className="product-tile"><span>NEW ARRIVAL</span><div className="product-shape shape-two"/><b>Your next best seller</b><small>R 189.00</small></div></div>
    </div><div className="floating-card sales-card"><span className="float-icon">✓</span><div><small>STORE STATUS</small><strong>Ready to grow</strong></div></div><div className="floating-card domain-card"><span className="domain-icon">↗</span><div><small>YOUR BRAND</small><strong>Your own online space</strong></div></div><div className="hero-stamp"><span>BUILT FOR</span><strong>Local<br/>business</strong></div>
   </div>
  </section>
  <div className="trust-strip"><div><i/><b>YOUR OWN STOREFRONT</b></div><div><i/><b>PRODUCT MANAGEMENT</b></div><div><i/><b>ORDER MANAGEMENT</b></div><div><i/><b>ROOM TO GROW</b></div></div>
  <section className="section" id="features"><div className="section-heading"><div><div className="eyebrow">A HOME FOR YOUR BUSINESS</div><h2>Everything in one<br/><em>simple workspace.</em></h2></div><p>Spend less time figuring out your online presence and more time serving your customers.</p></div>
   <div className="feature-grid">{[
    ["01","Your online storefront","Give your business a public store page where customers can discover your products."],
    ["02","Products and collections","Organise your catalogue with product details, images and collections."],
    ["03","Orders in one place","Keep track of customer orders and update their status from your workspace."],
    ["04","Your brand, your look","Choose a storefront theme and make your online space feel like your business."],
    ["05","Payments and delivery","Configure supported payment and delivery options for your store."],
    ["06","Grow at your pace","Start on Free and move to a plan with more capacity when you need it."]
   ].map(([n,title,description])=><article className="feature-card" key={n}><span className="feature-number">{n} / 06</span><span className="feature-arrow">↗</span><h3>{title}</h3><p>{description}</p></article>)}</div>
  </section>
  <section className="how-section" id="how-it-works"><div className="how-intro"><div className="eyebrow">GET STARTED IN A FEW STEPS</div><h2>From idea to<br/><em>online store.</em></h2><p>You do not need to build a website from scratch. Set up your store and manage the essentials from your Ekhaya Digital workspace.</p><Link className="button button-primary" href="/signup">Create your free store <span>→</span></Link></div>
   <div className="steps">{[["01","Create your account","Register with your email and verify your account."],["02","Set up your store","Add your business details, store name and branding."],["03","Add your products","Upload product details, images and collections."],["04","Publish when ready","Choose your plan and publish your online storefront."]].map(([n,title,description])=><article className="step" key={n}><span>{n}</span><div><h3>{title}</h3><p>{description}</p></div></article>)}</div>
  </section>
  <section className="section pricing-section" id="pricing"><div className="pricing-heading"><div className="eyebrow">CLEAR, SIMPLE PRICING</div><h2>A plan for <em>every next step.</em></h2><p>Start free. Upgrade when your business needs more room.</p></div>
   <div className="pricing-grid">{plans.map(plan=>{const popular=plan.code==="growth";const features=[`${plan.max_stores} store${plan.max_stores===1?"":"s"}`,`Up to ${plan.max_products.toLocaleString("en-ZA")} products`,"Storefront themes and product collections","Order management",...(plan.custom_domain?["Connect your own domain"]:["Ekhaya store address"]),...(plan.advanced_analytics?["Advanced store analytics"]:[]),...(plan.professional_email?["Professional email option"]:[])];return <article className={`price-card ${popular?"price-featured":""}`} key={plan.code}>{popular&&<span className="popular-label">POPULAR</span>}<div className="plan-name">{plan.name}</div><p className="plan-description">{descriptions[plan.code]??"The right tools for your business."}</p><div className="price">{money(plan.monthly_price_zar)}<span>{Number(plan.monthly_price_zar)===0?"forever":"/ month"}</span></div><Link className={`button ${popular?"button-primary":"button-outline"}`} href={`/signup?plan=${encodeURIComponent(plan.code)}`}>Choose {plan.name} <span>→</span></Link><div className="plan-divider"/><div className="includes-label">WHAT'S INCLUDED</div><ul>{features.map(feature=><li key={feature}><span>✓</span>{feature}</li>)}</ul></article>})}</div>
   <p style={{textAlign:"center",color:"#718078",fontSize:10,marginTop:22}}>Plan limits and features are based on the current Ekhaya Digital plan configuration.</p>
  </section>
  <section className="closing-cta"><div><div className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</div><h2>Give your business<br/><em>a home online.</em></h2></div><Link className="button button-light" href="/signup">Start with a free store <span>→</span></Link></section>
  <footer className="site-footer"><span>© {new Date().getFullYear()} Ekhaya Digital · Ekhaya Technologies</span><Link href="/privacy/">Privacy notice</Link><Link href="/login">Merchant sign in</Link></footer>
 </main>;
}
