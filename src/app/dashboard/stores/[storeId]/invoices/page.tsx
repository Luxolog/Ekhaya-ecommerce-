import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const money = (amount: number, currency: string) => {
  try { return new Intl.NumberFormat("en-ZA", { style: "currency", currency: currency || "ZAR" }).format(amount); }
  catch { return `R ${amount.toFixed(2)}`; }
};

export default async function InvoicesPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: store } = await supabase.from("stores").select("id,name").eq("id",storeId).maybeSingle();
  if (!store) notFound();
  const { data: invoices, error } = await (supabase as any).from("invoices").select("id,order_id,invoice_number,status,currency,grand_total,issued_at").eq("store_id",storeId).order("issued_at",{ascending:false}).limit(100);
  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> hub</span></span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link></header>
    <section className="dashboard-content">
      <div className="eyebrow">{store.name.toUpperCase()} / FINANCE</div><div className="catalogue-heading"><div><h1>Invoices</h1><p className="dashboard-lead">A record of invoices issued for successfully paid orders.</p></div><Link className="button button-outline" href={`/dashboard/stores/${storeId}/orders`}>View orders →</Link></div>
      {error ? <div className="empty-state"><h3>Invoices could not be loaded.</h3><p>{error.message}</p></div> : invoices?.length ? <div className="product-list">{invoices.map((invoice:any)=><Link className="invoice-row" key={invoice.id} href={`/dashboard/stores/${storeId}/invoices/${invoice.id}`}><div><strong>Invoice #{invoice.invoice_number}</strong><small>Order reference #{invoice.order_id.slice(0,8).toUpperCase()} · {new Date(invoice.issued_at).toLocaleDateString("en-ZA")}</small></div><strong>{money(Number(invoice.grand_total),invoice.currency)}</strong><span className={`status-pill status-${invoice.status}`}>{invoice.status}</span><span>View →</span></Link>)}</div> : <div className="empty-state"><div className="empty-icon">▤</div><h3>No invoices issued yet.</h3><p>Invoices are generated when a verified payment is recorded for an order.</p><Link className="button button-primary" href={`/dashboard/stores/${storeId}/orders`}>View orders →</Link></div>}
    </section>
  </main>;
}
