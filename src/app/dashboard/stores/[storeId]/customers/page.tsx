import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function StoreCustomersPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: store }, { data: member }] = await Promise.all([
    supabase.from("stores").select("id,name,owner_user_id").eq("id", storeId).maybeSingle(),
    supabase.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle(),
  ]);
  if (!store || (store.owner_user_id !== user.id && !["owner", "admin", "manager"].includes(member?.role ?? ""))) notFound();
  const { data: customers, error } = await supabase.from("customers").select("id,email,first_name,last_name,phone,marketing_consent,created_at").eq("store_id", storeId).order("created_at", { ascending: false }).limit(250);
  if (error) throw new Error("Unable to load store customers.");
  const rows = customers ?? [];
  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href={`/dashboard/stores/${storeId}`}>Ekhaya<span className="brand-light"> Hub</span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store dashboard</Link></header>
    <section className="dashboard-content">
      <div className="eyebrow">{store.name.toUpperCase()} / CUSTOMER RELATIONSHIPS</div><h1>Customers</h1><p className="dashboard-lead">Customers who have been saved to your store through the checkout process.</p>
      <div className="dashboard-summary"><article><span>ALL CUSTOMERS</span><strong>{rows.length}</strong><small>Latest 250 records</small></article><article><span>MARKETING CONSENT</span><strong>{rows.filter((c) => c.marketing_consent).length}</strong><small>Customers who opted in</small></article><article><span>CONTACT DETAILS</span><strong>{rows.filter((c) => c.email || c.phone).length}</strong><small>With an email or phone</small></article></div>
      {rows.length ? <div className="orders-list">{rows.map((customer) => <article className="merchant-order-card" key={customer.id}><div className="merchant-order-top"><div><h2>{[customer.first_name, customer.last_name].filter(Boolean).join(" ") || customer.email || "Customer"}</h2><small>{customer.email || "No email"}{customer.phone ? ` · ${customer.phone}` : ""}</small></div><div className="order-list-actions"><span className={customer.marketing_consent ? "status-pill status-active" : "status-pill status-draft"}>{customer.marketing_consent ? "Marketing opted in" : "No marketing consent"}</span><small>Added {new Date(customer.created_at).toLocaleDateString("en-ZA")}</small></div></div></article>)}</div> : <div className="empty-state"><h3>No customers recorded yet.</h3><p>Customer records appear after customers place orders through your store checkout.</p></div>}
      <p className="pricing-footnote">Marketing consent is shown separately. Do not add customers to promotional mailing lists unless they have opted in.</p>
    </section>
  </main>;
}
