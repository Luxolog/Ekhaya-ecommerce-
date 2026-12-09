import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatStorePrice } from "@/lib/storefront";

type CustomerOrder = { customer_id: string | null; grand_total: number | string; payment_status: string };

export default async function CustomersPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: store } = await supabase.from("stores").select("id,name,currency").eq("id", storeId).maybeSingle();
  if (!store) notFound();

  const [{ data: customers, error }, { data: orders, error: ordersError }] = await Promise.all([
    supabase.from("customers").select("id,email,first_name,last_name,phone,marketing_consent,created_at").eq("store_id", storeId).order("created_at", { ascending: false }).limit(500),
    supabase.from("orders").select("customer_id,grand_total,payment_status").eq("store_id", storeId).limit(1000),
  ]);
  if (error || ordersError) throw new Error("Unable to load customer records.");

  const orderStats = new Map<string, { count: number; paid: number }>();
  for (const order of (orders ?? []) as CustomerOrder[]) {
    if (!order.customer_id) continue;
    const current = orderStats.get(order.customer_id) ?? { count: 0, paid: 0 };
    current.count += 1;
    if (order.payment_status === "paid") current.paid += Number(order.grand_total);
    orderStats.set(order.customer_id, current);
  }

  const rows = customers ?? [];
  return (
    <main className="dashboard-shell">
      <header className="dashboard-header"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> ecommerce</span></span></Link><Link className="signout-button" href={"/dashboard/stores/" + storeId}>← Store overview</Link></header>
      <section className="dashboard-content">
        <div className="eyebrow">{store.name.toUpperCase()} / RELATIONSHIPS</div>
        <h1>Customers</h1>
        <p className="dashboard-lead">A store-level directory of customers who have enquired or purchased from this storefront.</p>
        <div className="dashboard-summary"><article><span>CUSTOMERS</span><strong>{rows.length}</strong><small>Latest 500 records</small></article><article><span>ORDERS</span><strong>{(orders ?? []).length}</strong><small>Linked to this store</small></article><article><span>MARKETING CONSENT</span><strong>{rows.filter((customer) => customer.marketing_consent).length}</strong><small>Consent recorded in the customer record</small></article></div>
        {rows.length ? <div className="store-list">{rows.map((customer) => {
          const stats = orderStats.get(customer.id) ?? { count: 0, paid: 0 };
          const displayName = [customer.first_name, customer.last_name].filter(Boolean).join(" ") || "Customer";
          return <article className="store-row" key={customer.id}>
            <div style={{ minWidth: 0, flex: 1 }}><strong>{displayName}</strong><small>{customer.email}{customer.phone ? " · " + customer.phone : ""}</small></div>
            <span>{stats.count} order{stats.count === 1 ? "" : "s"}</span>
            <strong>{formatStorePrice(stats.paid, store.currency)}</strong>
            <span className={customer.marketing_consent ? "status-pill status-active" : "status-pill"}>{customer.marketing_consent ? "Opted in" : "No consent"}</span>
          </article>;
        })}</div> : <div className="empty-state"><h3>No customers yet.</h3><p>Customers will appear here after they submit a product enquiry or complete an order.</p></div>}
        <p className="pricing-footnote">Only use customer details for the purpose they were collected. Marketing messages require recorded consent.</p>
      </section>
    </main>
  );
}
