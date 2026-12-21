import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ElevateAccountForm from "./elevate-account-form";

type Platform = "not_connected" | "woocommerce" | "shopify" | "wordpress" | "custom" | "other";

export const dynamic = "force-dynamic";

export default async function ElevateWorkspacePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const db = supabase as any;
  const { data: account, error } = await db.from("elevate_accounts")
    .select("business_name,website_url,website_platform,onboarding_status")
    .eq("user_id", user.id)
    .maybeSingle();

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><span className="brand-mark">E</span><span>Ekhaya<span className="brand-light"> Elevate</span></span></Link>
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <Link className="signout-button" href="/dashboard">← Ekhaya workspace</Link>
          <form action="/auth/signout" method="post"><button className="signout-button">Sign out ↗</button></form>
        </div>
      </header>
      <section className="dashboard-content narrow-content">
        <div className="eyebrow">INDEPENDENT ELEVATE WORKSPACE</div>
        <h1>Grow your visibility.</h1>
        <p className="dashboard-lead">Elevate is available as a standalone product. You can set up your business here without creating an Ekhaya Digital store. Your Ekhaya identity is the same for both journeys.</p>
        <div className="dashboard-summary">
          <article><span>WORKSPACE</span><strong>Elevate</strong><small>Independent business profile</small></article>
          <article><span>WEBSITE</span><strong>{account?.website_url ? "Added" : "Optional"}</strong><small>{account?.website_url ? "Connection not yet verified" : "Start without a website"}</small></article>
          <article><span>ONBOARDING</span><strong>{account?.onboarding_status === "ready" ? "Profile ready" : account?.onboarding_status === "connection_pending" ? "Connection pending" : "Setup"}</strong><small>Website integrations require separate authorization and sync checks</small></article>
        </div>
        {error && <div className="empty-state"><strong>Elevate account setup needs the database migration.</strong><p>The independent account schema has not been applied in this environment yet. Please apply the reviewed migration before saving this profile.</p></div>}
        <div className="dashboard-section-title"><div><div className="eyebrow">BUSINESS PROFILE</div><h2>Set up your Elevate workspace</h2></div></div>
        <ElevateAccountForm initialName={account?.business_name ?? ""} initialUrl={account?.website_url ?? ""} initialPlatform={(account?.website_platform ?? "not_connected") as Platform} />
        <div className="empty-state" style={{ marginTop: 28 }}>
          <strong>Next: connect your website and activate your Elevate plan</strong>
          <p>This onboarding currently captures your business profile and preferred website platform. OAuth/API connections, data synchronization, paid module checkout and the full Discover, Convert, Grow and Insights feature set still need implementation and end-to-end verification.</p>
          <Link className="text-link" href="/dashboard">Return to your Ekhaya workspace →</Link>
        </div>
      </section>
    </main>
  );
}
