import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type StoreSupport = {
  id: string;
  name: string;
  slug: string;
  status: string;
  owner_user_id: string;
  created_at: string;
};

export default async function PlatformAdminStoreSupportPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ error?: string; viewed?: string }>;
}) {
  const { storeId } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("platform_role")
    .eq("id", authData.user.id)
    .maybeSingle();
  if (profile?.platform_role !== "admin") redirect("/dashboard");

  async function openSupportOverview(formData: FormData) {
    "use server";
    const reason = String(formData.get("reason") ?? "").trim();
    const client = await createClient();
    const { data: current } = await client.auth.getUser();
    if (!current.user) redirect("/login");
    const { data: currentProfile } = await client
      .from("profiles")
      .select("platform_role")
      .eq("id", current.user.id)
      .maybeSingle();
    if (currentProfile?.platform_role !== "admin") redirect("/dashboard");
    const { error: supportError } = await client.rpc("get_platform_admin_store_support", {
      p_store_id: storeId,
      p_reason: reason,
    });
    if (supportError) redirect(`/dashboard/admin/stores/${storeId}?error=` + encodeURIComponent(supportError.message));
    revalidatePath("/dashboard/admin");
    redirect(`/dashboard/admin/stores/${storeId}?viewed=1`);
  }

  const { data: viewedStore, error: storeError } = await supabase.rpc(
    "get_platform_admin_store_support",
    { p_store_id: storeId, p_reason: "Platform owner opened support overview page; explicit reason required before details" }
  );
  // Do not read support data automatically: the audit RPC requires an explicit reason.
  if (storeError || !viewedStore) {
    return (
      <main className="dashboard-shell">
        <header className="dashboard-header"><Link href="/dashboard/admin">← Platform overview</Link></header>
        <section className="dashboard-content">
          <div className="eyebrow">AUDITED STORE SUPPORT</div>
          <h1>Support access request</h1>
          <p className="dashboard-lead">Enter a specific reason before accessing this store's limited support overview. Every access is logged.</p>
          {error && <p role="alert" className="field-hint">{error}</p>}
          <form action={openSupportOverview} className="store-settings-grid">
            <label htmlFor="reason">Support reason</label>
            <textarea id="reason" name="reason" minLength={10} maxLength={500} required rows={4} placeholder="For example: merchant reported that their store dashboard is not loading; checking store status to diagnose." />
            <button className="button button-primary" type="submit">Log reason and open store overview →</button>
          </form>
        </section>
      </main>
    );
  }

  const store = viewedStore as StoreSupport;
  return (
    <main className="dashboard-shell">
      <header className="dashboard-header"><Link href="/dashboard/admin">← Platform overview</Link></header>
      <section className="dashboard-content">
        <div className="eyebrow">AUDITED STORE SUPPORT · READ ONLY</div>
        <h1>{store.name}</h1>
        <p className="dashboard-lead">Limited operational details only. This view does not grant access to orders, customer records, payment credentials, SMTP secrets or merchant private settings.</p>
        <div className="dashboard-summary">
          <article><span>STORE ID</span><strong>{store.id}</strong></article>
          <article><span>OWNER ID</span><strong>{store.owner_user_id}</strong></article>
          <article><span>STATUS</span><strong>{store.status}</strong></article>
        </div>
        <p>Store path: <code>/s/{store.slug}</code></p>
        <p>Created: {new Date(store.created_at).toLocaleString("en-ZA")}</p>
        <p className="field-hint">This support overview is read-only. Privileged access is logged in the platform support audit table.</p>
      </section>
    </main>
  );
}
