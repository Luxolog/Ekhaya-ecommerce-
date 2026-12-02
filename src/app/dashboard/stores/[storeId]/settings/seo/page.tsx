import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import StoreSeoSettings from "./store-seo-settings";

export default async function StoreSeoPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: store } = await supabase.from("stores").select("id,name,slug,description,status,owner_user_id,settings").eq("id", storeId).maybeSingle();
  if (!store || store.owner_user_id !== user.id) notFound();
  const [{ data: products }, { data: images }] = await Promise.all([
    supabase.from("products").select("id,name,slug,description,status,metadata").eq("store_id", storeId).order("name"),
    supabase.from("product_images").select("product_id,alt_text").eq("store_id", storeId),
  ]);
  const settings = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings) ? store.settings as Record<string, unknown> : {};
  const seo = settings.seo && typeof settings.seo === "object" && !Array.isArray(settings.seo) ? settings.seo as Record<string, unknown> : {};
  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href="/"><img className="brand-mark-image" src="/brand/ekhaya-hub-mark.svg" alt="" /><span>ekhaya<span className="brand-light"> hub</span></span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link></header>
    <section className="dashboard-content">
      <div className="eyebrow">{store.name.toUpperCase()} / GROWTH</div><h1>Search engine optimisation.</h1>
      <p className="dashboard-lead">Control how your store appears in Google results and when customers share it. These settings do not guarantee search rankings.</p>
      <StoreSeoSettings storeId={storeId} storeName={store.name} slug={store.slug} description={store.description ?? ""} initialSeo={{ title: typeof seo.title === "string" ? seo.title : "", description: typeof seo.description === "string" ? seo.description : "", noindex: seo.noindex === true, socialImageUrl: typeof seo.socialImageUrl === "string" ? seo.socialImageUrl : "" }} products={(products ?? []).map(p => ({ id:p.id,name:p.name,slug:p.slug,description:p.description ?? "",metadata:p.metadata }))} images={images ?? []} />
    </section>
  </main>;
}
