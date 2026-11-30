import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PrintInvoiceButton from "./print-invoice-button";

const money = (amount: number, currency: string) => {
  try { return new Intl.NumberFormat("en-ZA", { style: "currency", currency: currency || "ZAR" }).format(amount); }
  catch { return `R ${amount.toFixed(2)}`; }
};
type Snapshot = Record<string, any>;

export default async function InvoiceDetailPage({ params }: { params: Promise<{ storeId: string; invoiceId: string }> }) {
  const { storeId, invoiceId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: invoice } = await (supabase as any).from("invoices").select("*").eq("id",invoiceId).eq("store_id",storeId).maybeSingle();
  if (!invoice) notFound();
  const seller = (invoice.seller_snapshot ?? {}) as Snapshot;
  const customer = (invoice.customer_snapshot ?? {}) as Snapshot;
  const lines = Array.isArray(invoice.line_items_snapshot) ? invoice.line_items_snapshot as Snapshot[] : [];
  const addressText = (value: unknown) => typeof value === "string" ? value : value && typeof value === "object" ? Object.entries(value as Snapshot).filter(([,v])=>v).map(([k,v])=>`${k}: ${String(v)}`).join(", ") : "";
  return <main className="dashboard-shell invoice-page">
    <header className="dashboard-header no-print"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> hub</span></span></Link><Link className="signout-button" href={`/dashboard/stores/${storeId}/invoices`}>← Invoices</Link></header>
    <section className="dashboard-content"><div className="invoice-toolbar no-print"><div><div className="eyebrow">INVOICE PREVIEW</div><p className="dashboard-lead">Use Print to save a PDF copy.</p></div><PrintInvoiceButton/></div>
      <article className="invoice-paper">
        <div className="invoice-paper-heading"><div><div className="eyebrow">TAX INVOICE</div><h1>{seller.business_name || "Business name"}</h1><p>{seller.support_email || ""}{seller.support_phone ? ` · ${seller.support_phone}` : ""}</p></div><div className="invoice-number"><span>INVOICE</span><strong>#{invoice.invoice_number}</strong><small>{new Date(invoice.issued_at).toLocaleDateString("en-ZA")}</small></div></div>
        <div className="invoice-parties"><div><span>BILL TO</span><strong>{[customer.first_name,customer.last_name].filter(Boolean).join(" ") || "Customer"}</strong><p>{customer.email || ""}</p><p>{customer.phone || ""}</p><p>{addressText(customer.billing_address)}</p></div><div><span>SHIP TO</span><p>{addressText(customer.shipping_address)}</p></div></div>
        <table className="invoice-lines"><thead><tr><th>Description</th><th>Qty</th><th>Unit price</th><th>Total</th></tr></thead><tbody>{lines.map((line,index)=><tr key={index}><td>{line.product_name}</td><td>{line.quantity}</td><td>{money(Number(line.unit_price),invoice.currency)}</td><td>{money(Number(line.line_total),invoice.currency)}</td></tr>)}</tbody></table>
        <div className="invoice-totals"><div><span>Subtotal</span><strong>{money(Number(invoice.subtotal),invoice.currency)}</strong></div>{Number(invoice.discount_total)>0?<div><span>Discount</span><strong>−{money(Number(invoice.discount_total),invoice.currency)}</strong></div>:null}{Number(invoice.shipping_total)>0?<div><span>Shipping</span><strong>{money(Number(invoice.shipping_total),invoice.currency)}</strong></div>:null}{Number(invoice.tax_total)>0?<div><span>Tax</span><strong>{money(Number(invoice.tax_total),invoice.currency)}</strong></div>:null}<div className="invoice-total-grand"><span>Total paid</span><strong>{money(Number(invoice.grand_total),invoice.currency)}</strong></div></div>
        <footer className="invoice-paper-footer">Thank you for your business.</footer>
      </article>
    </section>
  </main>;
}
