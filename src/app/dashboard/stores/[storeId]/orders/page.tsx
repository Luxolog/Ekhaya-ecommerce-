import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import OrderStatusControl from "./order-status-control";

const money = (amount: number, currency: string) => {
  try { return new Intl.NumberFormat("en-ZA", { style: "currency", currency: currency || "ZAR" }).format(amount); }
  catch { return `R ${amount.toFixed(2)}`; }
};

export default async function OrdersPage({ params, searchParams }: { params: Promise<{ storeId: string }>; searchParams: Promise<{ status?: string }> }) {
  const { storeId } = await params;
  const { status: filter } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: store } = await supabase.from("stores").select("id,name").eq("id", storeId).maybeSingle();
  if (!store) notFound();

  let query = supabase.from("orders").select("id,order_number,status,payment_status,currency,grand_total,customer_email,created_at").eq("store_id", storeId).order("created_at", { ascending: false }).limit(100);
  if (filter && ["pending","payment_pending","paid","processing","fulfilled","completed","cancelled","refunded"].includes(filter)) query = query.eq("status", filter);
  const { data: orders, error } = await query;
  const orderIds = (orders ?? []).map((order) => order.id);
  const { data: items } = orderIds.length
    ? await supabase.from("order_items").select("order_id,quantity").in("order_id", orderIds)
    : { data: [] };
  const itemCounts = new Map<string, number>();
  for (const item of items ?? []) itemCounts.set(item.order_id, (itemCounts.get(item.order_id) ?? 0) + item.quantity);
  const totalOrders = orders?.length ?? 0;
  const paidOrders = (orders ?? []).filter((order) => order.payment_status === "paid").length;
  const openOrders = (orders ?? []).filter((order) => !["completed","cancelled","refunded"].includes(order.status)).length;

  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> hub</span></span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link></header>
    <section className="dashboard-content">
      <div className="eyebrow">{store.name.toUpperCase()} / SALES</div>
      <div className="catalogue-heading"><div><h1>Orders</h1><p className="dashboard-lead">Review customer purchases and keep every order moving.</p></div><Link className="button button-outline" href={`/dashboard/stores/${storeId}/invoices`}>View invoices →</Link></div>
      <div className="catalogue-stats">
        <article><span>ORDERS SHOWN</span><strong>{totalOrders}</strong></article>
        <article><span>PAID ORDERS</span><strong>{paidOrders}</strong></article>
        <article><span>OPEN ORDERS</span><strong>{openOrders}</strong></article>
      </div>
      <nav className="order-filters" aria-label="Filter orders">
        <Link className={!filter ? "order-filter-active" : ""} href={`/dashboard/stores/${storeId}/orders`}>All</Link>
        {["pending","paid","processing","fulfilled","completed","cancelled"].map((value) => <Link key={value} className={filter === value ? "order-filter-active" : ""} href={`/dashboard/stores/${storeId}/orders?status=${value}`}>{value.replace("_"," ")}</Link>)}
      </nav>
      {error ? <div className="empty-state"><h3>Orders could not be loaded.</h3><p>{error.message}</p></div> : orders?.length ? <div className="product-list">
        {orders.map((order) => <article className="order-row" key={order.id}>
          <div className="order-row-main"><Link href={`/dashboard/stores/${storeId}/orders/${order.id}`}><strong>#{order.order_number}</strong></Link><small>{order.customer_email}</small></div>
          <div className="order-row-meta"><strong>{money(Number(order.grand_total), order.currency)}</strong><small>{itemCounts.get(order.id) ?? 0} items · {new Date(order.created_at).toLocaleDateString("en-ZA")}</small></div>
          <div className="order-row-state"><span className={`status-pill status-${order.status}`}>{order.status.replace("_"," ")}</span><small>Payment: {order.payment_status}</small></div>
          <OrderStatusControl storeId={storeId} orderId={order.id} currentStatus={order.status}/>
        </article>)}
      </div> : <div className="empty-state"><div className="empty-icon">↗</div><h3>No orders yet.</h3><p>Customer orders will appear here once checkout is enabled.</p><Link className="button button-primary" href={`/dashboard/stores/${storeId}`}>Back to store overview</Link></div>}
      <p className="field-hint" style={{marginTop:18}}>Showing the latest 100 orders. Payment status is updated only by a verified payment process.</p>
    </section>
  </main>;
}
