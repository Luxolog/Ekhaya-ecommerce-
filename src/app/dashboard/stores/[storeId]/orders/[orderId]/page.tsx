import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import OrderStatusControl from "../order-status-control";

const money = (amount: number, currency: string) => {
  try { return new Intl.NumberFormat("en-ZA", { style: "currency", currency: currency || "ZAR" }).format(amount); }
  catch { return `R ${amount.toFixed(2)}`; }
};

export default async function OrderDetailPage({ params }: { params: Promise<{ storeId: string; orderId: string }> }) {
  const { storeId, orderId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: store }, { data: order }] = await Promise.all([
    supabase.from("stores").select("id,name,support_email,support_phone").eq("id", storeId).maybeSingle(),
    supabase.from("orders").select("*").eq("id", orderId).eq("store_id", storeId).maybeSingle(),
  ]);
  if (!store || !order) notFound();
  const { data: items } = await supabase.from("order_items").select("*").eq("order_id", orderId);
  const { data: history } = await (supabase as any).from("order_status_history").select("previous_status,new_status,note,created_at").eq("order_id", orderId).eq("store_id", storeId).order("created_at", { ascending: false });
  const { data: invoice } = await (supabase as any).from("invoices").select("id,invoice_number,status,issued_at").eq("order_id", orderId).maybeSingle();

  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> hub</span></span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}/orders`}>← All orders</Link></header>
    <section className="dashboard-content">
      <div className="eyebrow">{store.name.toUpperCase()} / ORDER DETAILS</div>
      <div className="catalogue-heading"><div><h1>Order #{order.order_number}</h1><p className="dashboard-lead">Placed {new Date(order.created_at).toLocaleString("en-ZA")}</p></div><span className={`status-pill status-${order.status}`}>{order.status}</span></div>
      <div className="order-detail-grid">
        <section className="order-detail-card"><div className="eyebrow">ORDER ITEMS</div>
          {(items ?? []).map((item) => <div className="order-detail-item" key={item.id}><div><strong>{item.product_name}</strong><small>{item.sku || "No SKU"} · Qty {item.quantity}</small></div><strong>{money(Number(item.line_total),order.currency)}</strong></div>)}
          <div className="order-total-line"><span>Subtotal</span><strong>{money(Number(order.subtotal),order.currency)}</strong></div>
          {Number(order.discount_total) ? <div className="order-total-line"><span>Discount</span><strong>−{money(Number(order.discount_total),order.currency)}</strong></div> : null}
          {Number(order.shipping_total) ? <div className="order-total-line"><span>Shipping</span><strong>{money(Number(order.shipping_total),order.currency)}</strong></div> : null}
          {Number(order.tax_total) ? <div className="order-total-line"><span>Tax</span><strong>{money(Number(order.tax_total),order.currency)}</strong></div> : null}
          <div className="order-total-line order-grand-total"><span>Total</span><strong>{money(Number(order.grand_total),order.currency)}</strong></div>
        </section>
        <aside className="order-detail-card"><div className="eyebrow">CUSTOMER</div><h2>{order.customer_email}</h2><p className="dashboard-lead">Payment: <strong>{order.payment_status}</strong></p>
          {order.customer_note ? <p>{order.customer_note}</p> : null}
          {order.shipping_address ? <><div className="eyebrow" style={{marginTop:24}}>SHIPPING ADDRESS</div><pre className="address-snapshot">{JSON.stringify(order.shipping_address,null,2)}</pre></> : null}
          {order.billing_address ? <><div className="eyebrow" style={{marginTop:24}}>BILLING ADDRESS</div><pre className="address-snapshot">{JSON.stringify(order.billing_address,null,2)}</pre></> : null}
        </aside>
      </div>
      <section className="order-detail-card" style={{marginTop:18}}><div className="eyebrow">FULFILMENT</div><p className="dashboard-lead">Update the order as your team prepares and fulfils it.</p><OrderStatusControl storeId={storeId} orderId={orderId} currentStatus={order.status}/></section>
      <section className="order-detail-card" style={{marginTop:18}}><div className="eyebrow">INVOICE</div>{invoice ? <p>Invoice #{invoice.invoice_number} · {invoice.status} · <Link className="text-link" href={`/dashboard/stores/${storeId}/invoices/${invoice.id}`}>View invoice →</Link></p> : <p className="dashboard-lead">An invoice is created automatically when verified payment is recorded. This order does not have an invoice yet.</p>}</section>
      <section className="order-detail-card" style={{marginTop:18}}><div className="eyebrow">ORDER HISTORY</div>{history?.length ? history.map((entry: any,index: number)=><div className="order-history-row" key={index}><strong>{entry.new_status.replace("_"," ")}</strong><small>{new Date(entry.created_at).toLocaleString("en-ZA")}{entry.previous_status ? ` · from ${entry.previous_status}` : ""}</small>{entry.note ? <p>{entry.note}</p> : null}</div>) : <p className="dashboard-lead">No status history is available yet.</p>}</section>
    </section>
  </main>;
}
