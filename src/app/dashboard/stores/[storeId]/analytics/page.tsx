import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatStorePrice } from "@/lib/storefront";

type PaidOrder = { id: string; placed_at: string; grand_total: number | string; payment_status: string };
type ItemRow = { order_id: string; product_name: string; quantity: number; line_total: number | string };

export default async function AnalyticsPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: store } = await supabase.from("stores").select("id,name,currency").eq("id", storeId).maybeSingle();
  if (!store) notFound();
  const { data: orders, error } = await supabase.from("orders").select("id,placed_at,grand_total,payment_status").eq("store_id", storeId).order("placed_at", { ascending: false }).limit(1000);
  if (error) throw new Error("Unable to load store analytics.");

  const allOrders = (orders ?? []) as PaidOrder[];
  const paidOrders = allOrders.filter((order) => order.payment_status === "paid");
  const paidRevenue = paidOrders.reduce((sum, order) => sum + Number(order.grand_total), 0);
  const averageOrder = paidOrders.length ? paidRevenue / paidOrders.length : 0;
  const orderIds = paidOrders.map((order) => order.id);
  const { data: items, error: itemsError } = orderIds.length
    ? await supabase.from("order_items").select("order_id,product_name,quantity,line_total").in("order_id", orderIds)
    : { data: [], error: null };
  if (itemsError) throw new Error("Unable to load product sales analytics.");

  const productSales = new Map<string, { quantity: number; revenue: number }>();
  for (const item of (items ?? []) as ItemRow[]) {
    const current = productSales.get(item.product_name) ?? { quantity: 0, revenue: 0 };
    current.quantity += Number(item.quantity);
    current.revenue += Number(item.line_total);
    productSales.set(item.product_name, current);
  }
  const topProducts = [...productSales.entries()].sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 5);
  const now = Date.now();
  const last30Days = paidOrders.filter((order) => now - new Date(order.placed_at).getTime() <= 30 * 24 * 60 * 60 * 1000).reduce((sum, order) => sum + Number(order.grand_total), 0);

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> ecommerce</span></span></Link><Link className="signout-button" href={"/dashboard/stores/" + storeId}>← Store overview</Link></header>
      <section className="dashboard-content">
        <div className="eyebrow">{store.name.toUpperCase()} / PERFORMANCE</div>
        <h1>Store analytics</h1>
        <p className="dashboard-lead">Sales figures use provider-confirmed paid orders only. Unpaid and pending orders are excluded from revenue.</p>
        <div className="dashboard-summary"><article><span>PAID REVENUE</span><strong>{formatStorePrice(paidRevenue, store.currency)}</strong><small>All recorded paid orders</small></article><article><span>PAID ORDERS</span><strong>{paidOrders.length}</strong><small>Of {allOrders.length} total orders</small></article><article><span>AVERAGE ORDER</span><strong>{formatStorePrice(averageOrder, store.currency)}</strong><small>Paid revenue ÷ paid orders</small></article><article><span>LAST 30 DAYS</span><strong>{formatStorePrice(last30Days, store.currency)}</strong><small>Paid orders placed in the last 30 days</small></article></div>
        <section className="store-settings-grid"><article><div className="eyebrow">PRODUCT PERFORMANCE</div><h2>Top products</h2>{topProducts.length ? <div className="store-list">{topProducts.map(([name, stats]) => <div className="store-row" key={name}><div style={{ minWidth: 0, flex: 1 }}><strong>{name}</strong><small>{stats.quantity} units sold</small></div><strong>{formatStorePrice(stats.revenue, store.currency)}</strong></div>)}</div> : <p>No paid product sales yet.</p>}</article></section>
        <p className="pricing-footnote">This view is based on the latest 1,000 orders available to the store. It is an operational summary, not an accounting statement.</p>
      </section>
    </main>
  );
}
