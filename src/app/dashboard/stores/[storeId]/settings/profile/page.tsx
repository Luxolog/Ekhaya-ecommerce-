import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { saveStoreProfile } from "./actions";

export default async function StoreProfilePage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: store } = await supabase
    .from("stores")
    .select("id,name,description,logo_url,support_email,support_phone,owner_user_id")
    .eq("id", storeId)
    .maybeSingle();

  if (!store || store.owner_user_id !== user.id) notFound();

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> hub</span></span></Link>
        <Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link>
      </header>
      <section className="dashboard-content narrow-content">
        <div className="eyebrow">{store.name.toUpperCase()} / STORE SETTINGS</div>
        <h1>Store profile.</h1>
        <p className="dashboard-lead">Keep your business name and contact details up to date. These details help customers identify and contact your store.</p>
        <form action={saveStoreProfile.bind(null, storeId)} className="shipping-settings-form">
          <label>Business / store name<input name="name" required minLength={2} maxLength={80} defaultValue={store.name}/></label>
          <label>Store description<textarea name="description" rows={4} maxLength={500} defaultValue={store.description ?? ""} placeholder="Describe what your business offers."/></label>
          <label>Logo image URL<input name="logo_url" type="url" defaultValue={store.logo_url ?? ""} placeholder="https://..."/><small className="field-hint">Use a secure HTTPS image URL. Upload management can be added to the media library workflow.</small></label>
          <label>Customer support email<input name="support_email" type="email" defaultValue={store.support_email ?? ""} placeholder="hello@yourbusiness.co.za"/></label>
          <label>Customer support phone<input name="support_phone" type="tel" maxLength={30} defaultValue={store.support_phone ?? ""} placeholder="+27..."/></label>
          <button className="button button-primary" type="submit">Save store profile</button>
        </form>
      </section>
    </main>
  );
}
