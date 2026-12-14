import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DomainSettings from "./domain-settings";

export default async function DomainSettingsPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: store } = await supabase.from("stores").select("id,name,owner_user_id").eq("id", storeId).maybeSingle();
  if (!store || store.owner_user_id !== user.id) notFound();
  const [{ data: subscription }, { data: domains }] = await Promise.all([
    supabase.from("store_subscriptions").select("plan_code").eq("user_id", user.id).in("status", ["active", "trialing", "past_due"]).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("store_domains").select("id,domain,verification_token,verification_status,ssl_status,is_primary").eq("store_id", storeId).order("created_at", { ascending: false })
  ]);
  const planCode = subscription?.plan_code ?? "free";
  const { data: plan } = await supabase.from("plans").select("custom_domain").eq("code", planCode).maybeSingle();
  const canUseCustomDomain = plan?.custom_domain === true;
  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-hub-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> hub</span></span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link></header>
    <section className="dashboard-content">
      <div className="eyebrow">{store.name.toUpperCase()} / STORE SETTINGS</div>
      <h1>Connect your domain.</h1>
      {canUseCustomDomain
        ? <p className="dashboard-lead">Use a domain you own, such as yourbusiness.co.za. First prove ownership with a DNS record. Your existing email and MX records are not changed by this process.</p>
        : <div className="checkout-payment-note"><strong>Custom domains are available on Business and Scale.</strong><p>Your {planCode === "free" ? "Free" : "Growth"} plan uses your Ekhaya Hub subdomain. Upgrade to Business or Scale to connect a domain you own.</p><Link className="button button-primary" href="/dashboard/billing">View upgrade plans</Link></div>}
      <DomainSettings storeId={storeId} initialDomains={domains ?? []} canUseCustomDomain={canUseCustomDomain} />
    </section>
  </main>;
}
