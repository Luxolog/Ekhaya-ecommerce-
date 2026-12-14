import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { saveStoreContactDetails, saveStoreLogo } from "./actions";

type Contact = { email?: string; phone?: string; whatsapp?: string; address?: string; website?: string };

export default async function StoreContactSettings({ params, searchParams }: { params: Promise<{ storeId: string }>; searchParams: Promise<{ logo?: string }> }) {
  const { storeId } = await params;
  const { logo } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: store }, { data: member }] = await Promise.all([
    supabase.from("stores").select("id,name,owner_user_id,logo_url,storefront_appearance").eq("id", storeId).maybeSingle(),
    supabase.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle(),
  ]);
  if (!store || (store.owner_user_id !== user.id && !["owner", "admin", "manager"].includes(member?.role ?? ""))) notFound();
  const appearance = store.storefront_appearance && typeof store.storefront_appearance === "object" && !Array.isArray(store.storefront_appearance)
    ? store.storefront_appearance as Record<string, unknown> : {};
  const contact = appearance.contact && typeof appearance.contact === "object" && !Array.isArray(appearance.contact)
    ? appearance.contact as Contact : {};
  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href="/">ekhaya<span className="brand-light"> hub</span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link></header>
    <section className="dashboard-content narrow-content">
      <div className="eyebrow">{store.name.toUpperCase()} / STOREFRONT SETTINGS</div>
      <h1>Brand & contact details</h1>
      <p className="dashboard-lead">Make your online store recognisable and give customers clear ways to reach your business.</p>
      {logo === "updated" ? <p className="domain-message" role="status">Your store logo has been updated.</p> : null}
      {logo === "removed" ? <p className="domain-message" role="status">Your store logo has been removed.</p> : null}
      <section className="product-form-section">
        <div className="product-section-heading"><span>01</span><div><h2>Your business logo</h2><p>This appears in the header of your public online store. Logo upload is included on the Free plan.</p></div></div>
        {store.logo_url ? <div style={{display:"flex",alignItems:"center",gap:18,margin:"18px 0",padding:16,border:"1px solid var(--line)",borderRadius:8,background:"white"}}>
          <img src={store.logo_url} alt={`${store.name} logo`} style={{width:88,height:88,objectFit:"contain",borderRadius:6}} />
          <div><strong>Current store logo</strong><p className="field-hint">Upload a new image to replace it.</p></div>
        </div> : <p className="field-hint">No logo uploaded yet. Your store name will be shown in its place.</p>}
        <form action={saveStoreLogo.bind(null, storeId)} className="shipping-settings-form">
          <label>Upload logo<input type="file" name="logo" accept="image/jpeg,image/png,image/webp,image/avif" required /></label>
          <small className="field-hint">JPG, PNG, WebP or AVIF · Maximum 3 MB. A square or horizontal logo works best.</small>
          <button className="button button-primary" type="submit">Upload and save logo →</button>
        </form>
        {store.logo_url ? <form action={saveStoreLogo.bind(null, storeId)} style={{marginTop:12}}><button className="button button-outline" type="submit" name="remove_logo" value="1">Remove logo</button></form> : null}
      </section>
      <section className="product-form-section">
        <div className="product-section-heading"><span>02</span><div><h2>Customer contact details</h2><p>Only enter business details you want customers to see on your public storefront.</p></div></div>
        <form action={saveStoreContactDetails.bind(null, storeId)} className="shipping-settings-form">
          <label>Business email<input type="email" name="email" maxLength={254} defaultValue={contact.email ?? ""} placeholder="hello@yourbusiness.co.za"/></label>
          <label>Phone number<input type="tel" name="phone" maxLength={40} defaultValue={contact.phone ?? ""} placeholder="+27..."/></label>
          <label>WhatsApp number<input type="tel" name="whatsapp" maxLength={40} defaultValue={contact.whatsapp ?? ""} placeholder="+27..."/></label>
          <label>Business address<textarea name="address" rows={3} maxLength={300} defaultValue={contact.address ?? ""} placeholder="Street, suburb, city and province"/></label>
          <label>Website<input type="url" name="website" maxLength={300} defaultValue={contact.website ?? ""} placeholder="https://yourbusiness.co.za"/></label>
          <button className="button button-primary" type="submit">Save contact details →</button>
        </form>
      </section>
    </section>
  </main>;
}
