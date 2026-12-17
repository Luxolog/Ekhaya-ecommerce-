import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DomainSettings from "./domain-settings";

export default async function DomainSettingsPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: store }, { data: membership }] = await Promise.all([
    supabase.from("stores").select("id,name,owner_user_id").eq("id", storeId).maybeSingle(),
    supabase.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle(),
  ]);
  if (!store) notFound();
  const isPlatformAdmin = user.app_metadata?.platform_role === "admin";
  const canManageDomain = store.owner_user_id === user.id || ["owner", "admin"].includes(membership?.role ?? "") || isPlatformAdmin;
  if (!canManageDomain) notFound();
  const { data: domains } = await supabase.from("store_domains").select("id,domain,verification_token,verification_status,ssl_status,is_primary").eq("store_id", storeId).order("created_at", { ascending: false });
  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-hub-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> hub</span></span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link></header>
    <section className="dashboard-content">
      <div className="eyebrow">{store.name.toUpperCase()} / STORE SETTINGS</div>
      <h1>Connect your domain.</h1>
      <p className="dashboard-lead">Use a domain you own, such as yourbusiness.co.za. First prove ownership with a DNS record. Your existing email and MX records are not changed by this process.</p>
      <DomainSettings storeId={storeId} initialDomains={domains ?? []} />
    </section>
  </main>;
}
