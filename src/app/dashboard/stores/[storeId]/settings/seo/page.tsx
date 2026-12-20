import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { saveStoreSeo } from "./actions";

export default async function StoreSeoSettings({ params, searchParams }: { params: Promise<{ storeId: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { storeId } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: store }, { data: member }] = await Promise.all([
    supabase.from("stores").select("id,name,slug,owner_user_id,settings").eq("id", storeId).maybeSingle(),
    supabase.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle(),
  ]);
  if (!store || (store.owner_user_id !== user.id && !["owner", "admin", "manager"].includes(member?.role ?? ""))) notFound();
  const settings = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings) ? store.settings as Record<string, unknown> : {};
  const seo = settings.seo && typeof settings.seo === "object" && !Array.isArray(settings.seo) ? settings.seo as Record<string, unknown> : {};
  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href={`/dashboard/stores/${storeId}`}>Ekhaya<span className="brand-light"> Hub</span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store dashboard</Link></header>
    <section className="dashboard-content">
      <div className="eyebrow">{store.name.toUpperCase()} / STORE SETTINGS</div>
      <h1>SEO settings</h1>
      <p className="dashboard-lead">Control how your store appears in search results and when customers share its link.</p>
      {query.saved === "1" && <p className="success-panel" role="status">Your SEO settings have been saved.</p>}
      {query.error && <p className="form-error" role="alert">{query.error === "image" ? "Social sharing image must use a secure https:// URL." : "We could not save your SEO settings. Please try again."}</p>}
      <form action={saveStoreSeo.bind(null, storeId)} className="shipping-settings-form">
        <section className="product-form-section"><h2>Search engine listing</h2>
          <label className="shipping-field">SEO page title<input name="seo_title" maxLength={70} defaultValue={String(seo.title ?? store.name)} placeholder="Your store name and main product" /><small>Recommended: up to 60–70 characters.</small></label>
          <label className="shipping-field">Meta description<textarea name="seo_description" rows={4} maxLength={160} defaultValue={String(seo.description ?? "")} placeholder="Describe your store clearly for people searching online."/><small>Recommended: up to 160 characters.</small></label>
          <label className="shipping-field">Keywords<input name="seo_keywords" maxLength={500} defaultValue={String(seo.keywords ?? "")} placeholder="cleaning products, detergents, household supplies"/><small>Separate keywords with commas. Search engines may choose whether to use them.</small></label>
        </section>
        <section className="product-form-section"><h2>Social sharing</h2>
          <label className="shipping-field">Social sharing image URL<input name="seo_image" type="url" defaultValue={String(seo.social_image_url ?? "")} placeholder="https://yourdomain.co.za/social-image.jpg"/><small>Use a public HTTPS image URL. This image is used when your store link is shared, where supported.</small></label>
        </section>
        <section className="product-form-section"><h2>Search visibility</h2>
          <label className="shipping-toggle"><input type="checkbox" name="seo_noindex" defaultChecked={seo.noindex === true}/><span><strong>Ask search engines not to index this store</strong><small>Enable this only while your store is private or not ready to appear in search results.</small></span></label>
        </section>
        <div className="store-publish-row"><button className="button button-primary" type="submit">Save SEO settings</button><Link className="button button-secondary" href={`/s/${store.slug}`} target="_blank">Preview store ↗</Link></div>
      </form>
    </section>
  </main>;
}
