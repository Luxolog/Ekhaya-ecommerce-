import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ElevateAccountForm from "./elevate-account-form";

type Platform = "not_connected" | "woocommerce" | "shopify" | "wordpress" | "custom" | "other";
export const dynamic = "force-dynamic";

const modules = [
  { id: "discover", name: "Discover", number: "01", title: "Get found by the right customers", description: "Set up your business identity and prepare practical visibility checks.", state: "Profile setup" },
  { id: "convert", name: "Convert", number: "02", title: "Turn interest into enquiries", description: "Build a clearer offer and customer journey. Lead capture tools are being developed.", state: "Coming next" },
  { id: "grow", name: "Grow", number: "03", title: "Create a steady growth rhythm", description: "Plan content and growth activities before connecting publishing channels.", state: "Coming next" },
  { id: "insights", name: "Insights", number: "04", title: "Measure what is really working", description: "Bring verified store and channel data together—never made-up performance figures.", state: "Connect data" },
];

export default async function ElevateWorkspacePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: account, error } = await supabase.from("elevate_accounts")
    .select("business_name,website_url,website_platform,onboarding_status")
    .eq("user_id", user.id).maybeSingle();

  const ready = account?.onboarding_status === "ready";
  return <main className="dashboard-shell">
    <header className="dashboard-header">
      <Link className="brand" href="/dashboard"><img className="brand-mark-image" src="/brand/ekhaya-digital-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> digital</span></span></Link>
      <div style={{display:"flex",gap:16,alignItems:"center"}}><Link className="signout-button" href="/dashboard">← Ekhaya workspace</Link><form action="/auth/signout" method="post"><button className="signout-button">Sign out ↗</button></form></div>
    </header>
    <section className="dashboard-content elevate-page">
      <div className="elevate-hero">
        <div className="eyebrow">YOUR BUSINESS · YOUR GROWTH WORKSPACE</div>
        <h1>Make your business <em>easier to find.</em></h1>
        <p className="dashboard-lead">Elevate helps you strengthen your visibility, turn interest into customers and make informed growth decisions—all inside your Ekhaya Digital account.</p>
        <div className="elevate-hero-actions"><a className="button button-primary" href="#business-profile">{account?.business_name ? "Edit business profile" : "Set up your business"} <span>→</span></a><span className="elevate-account-note">One Ekhaya Digital account · No separate login</span></div>
      </div>

      {error ? <div className="elevate-alert" role="alert"><strong>We couldn’t load your saved business profile.</strong><p>Your existing Ekhaya Digital store is unaffected. Profile saving is temporarily unavailable until the Elevate database setup or permissions are corrected. Please don’t submit repeatedly.</p><span>Reference: Elevate profile read failed</span></div> : null}

      <div className="elevate-overview">
        <div><span className="elevate-kicker">BUSINESS</span><strong>{account?.business_name || "Your business profile"}</strong><small>{account?.website_url || "A website is optional"}</small></div>
        <div><span className="elevate-kicker">PROFILE</span><strong>{error ? "Needs attention" : ready ? "Set up" : "Not completed"}</strong><small>{error ? "Storage connection issue" : ready ? "Your workspace is ready to begin" : "Start with your business details"}</small></div>
      </div>

      <div className="elevate-section-heading"><div><div className="eyebrow">THE ELEVATE JOURNEY</div><h2>Four connected ways to grow</h2></div><p>Start with Discover. The other workspaces unlock as their real tools and data connections become available.</p></div>
      <div className="elevate-module-grid">
        {modules.map((item) => <article className="elevate-module-card" key={item.id}>
          <div className="elevate-module-top"><span>{item.number}</span><span className={item.id === "discover" ? "elevate-status active" : "elevate-status"}>{item.state}</span></div>
          <h3>{item.name}</h3><strong>{item.title}</strong><p>{item.description}</p>
          <Link href={item.id === "discover" ? "/dashboard/elevate/discover" : `/dashboard/elevate/${item.id}`} className="elevate-module-link">{item.id === "discover" ? "Start Discover" : `Explore ${item.name}`} <span>→</span></Link>
        </article>)}
      </div>

      <section className="elevate-profile-section" id="business-profile">
        <div><div className="eyebrow">DISCOVER · YOUR FOUNDATION</div><h2>Tell us about your business.</h2><p className="dashboard-lead">This profile belongs to your signed-in Ekhaya Digital account. You can use Elevate with or without an online store.</p></div>
        <div className="elevate-profile-panel"><ElevateAccountForm initialName={account?.business_name ?? ""} initialUrl={account?.website_url ?? ""} initialPlatform={(account?.website_platform ?? "not_connected") as Platform}/></div>
      </section>
      <p className="elevate-trust-note">Your profile is private to your account. Elevate will only show performance results when connected data sources can verify them.</p>
    </section>
  </main>;
}
