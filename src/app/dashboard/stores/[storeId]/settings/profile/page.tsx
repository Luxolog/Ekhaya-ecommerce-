import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { saveStoreProfile } from "./actions";

export default async function StoreProfilePage({ params, searchParams }: { params: Promise<{ storeId: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { storeId } = await params;
  const { saved } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Read the core store record separately so a not-yet-applied additive profile
  // migration cannot turn a real store into a misleading 404.
  const [{ data: store, error: storeError }, { data: member }] = await Promise.all([
    supabase.from("stores").select("id,name,slug,owner_user_id,logo_url").eq("id", storeId).maybeSingle(),
    supabase.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle()
  ]);
  if (storeError || !store || (store.owner_user_id !== user.id && !["owner", "admin", "manager"].includes(member?.role ?? ""))) notFound();

  const { data: profile, error: profileError } = await supabase.from("stores")
    .select("public_contact_email,public_contact_phone,public_whatsapp,public_business_address,collection_address,collection_instructions")
    .eq("id", storeId).maybeSingle();
  const migrationPending = Boolean(profileError);

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/">ekhaya<span className="brand-light"> hub</span></Link>
        <Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link>
      </header>
      <section className="dashboard-content narrow-content">
        <div className="eyebrow">{store.name.toUpperCase()} / STOREFRONT</div>
        <h1>Store profile & contact</h1>
        <p className="dashboard-lead">Add your business identity and the details customers need to contact you or collect their orders.</p>
        {saved === "1" ? <div className="hub-notice" role="status"><strong>Store profile saved</strong><p>Your logo and customer contact details have been updated.</p></div> : null}
        {migrationPending && (
          <div className="form-error" role="alert">
            Store profile setup is temporarily unavailable because the database update has not yet been applied. Your store and products are safe. Please try again after the database update is approved and completed.
          </div>
        )}
        {store.logo_url && <p><img src={store.logo_url} alt="Current store logo" style={{ maxWidth: 160, maxHeight: 100, objectFit: "contain" }} /></p>}
        <form action={saveStoreProfile.bind(null, storeId)} encType="multipart/form-data" className="shipping-settings-form">
          <input type="hidden" name="slug" value={store.slug} />
          <label id="store-logo">Store logo<input type="file" name="logo" accept="image/png,image/jpeg,image/webp,image/avif" /><small>JPG, PNG, WebP or AVIF. Maximum 5 MB.</small></label>
          <section className="product-form-section" id="business-details">
            <h2>Business details & customer contact</h2>
            <label>Contact email<input name="email" type="email" defaultValue={profile?.public_contact_email ?? ""} placeholder="orders@yourbusiness.co.za" /></label>
            <label>Phone number<input name="phone" type="tel" defaultValue={profile?.public_contact_phone ?? ""} /></label>
            <label>WhatsApp number<input name="whatsapp" type="tel" defaultValue={profile?.public_whatsapp ?? ""} /></label>
            <label>Business address<textarea name="address" rows={3} defaultValue={profile?.public_business_address ?? ""} /></label>
          </section>
          <section className="product-form-section">
            <h2>Collection details</h2>
            <label>Collection address<input name="collection_address" required maxLength={500} defaultValue={profile?.collection_address ?? ""} placeholder="Full collection address" /></label>
            <label>Collection instructions<textarea name="collection_instructions" rows={3} maxLength={1000} defaultValue={profile?.collection_instructions ?? ""} placeholder="Collection hours, booking instructions or who to ask for." /></label>
          </section>
          <p className="pricing-footnote">Your automatic Ekhaya Hub store link remains active unless you connect and activate your own custom domain.</p>
          <button className="button button-primary" type="submit" disabled={migrationPending}>Save store profile</button>
        </form>
      </section>
    </main>
  );
}
