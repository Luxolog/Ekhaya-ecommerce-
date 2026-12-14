import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import WebsiteEditor from "./website-editor";

export default async function WebsiteBuilderPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: store } = await supabase.from("stores")
    .select("id,name,owner_user_id,site_type,website_content").eq("id", storeId).maybeSingle();
  if (!store || store.owner_user_id !== user.id) notFound();
  if (store.site_type === "store") notFound();
  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> hub</span></span></Link>
        <Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Website overview</Link>
      </header>
      <section className="dashboard-content narrow-content">
        <div className="eyebrow">WEBSITE BUILDER / {store.site_type === "service" ? "SERVICE BUSINESS" : "BUSINESS WEBSITE"}</div>
        <h1>Build your website.</h1>
        <p className="dashboard-lead">Create a professional online presence for {store.name}. No product catalogue, stock, delivery or checkout setup is required.</p>
        <WebsiteEditor storeId={storeId} initial={(store.website_content ?? {}) as Record<string, string>} />
      </section>
    </main>
  );
}
