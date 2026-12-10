import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { saveStoreContactDetails } from "./actions";

type Contact = { email?: string; phone?: string; whatsapp?: string; address?: string; website?: string };

export default async function StoreContactSettings({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: store }, { data: member }] = await Promise.all([
    supabase.from("stores").select("id,name,owner_user_id,storefront_appearance").eq("id", storeId).maybeSingle(),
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
      <h1>Contact details</h1>
      <p className="dashboard-lead">Add the contact information customers should see on your public storefront. Only enter details you want customers to use.</p>
      <form action={saveStoreContactDetails.bind(null, storeId)} className="shipping-settings-form">
        <label>Business email<input type="email" name="email" maxLength={254} defaultValue={contact.email ?? ""} placeholder="hello@yourbusiness.co.za"/></label>
        <label>Phone number<input type="tel" name="phone" maxLength={40} defaultValue={contact.phone ?? ""} placeholder="+27..."/></label>
        <label>WhatsApp number<input type="tel" name="whatsapp" maxLength={40} defaultValue={contact.whatsapp ?? ""} placeholder="+27..."/></label>
        <label>Business address<textarea name="address" rows={3} maxLength={300} defaultValue={contact.address ?? ""} placeholder="Street, suburb, city and province"/></label>
        <label>Website<input type="url" name="website" maxLength={300} defaultValue={contact.website ?? ""} placeholder="https://yourbusiness.co.za"/></label>
        <button className="button button-primary" type="submit">Save contact details</button>
      </form>
    </section>
  </main>;
}
