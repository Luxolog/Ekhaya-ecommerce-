import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatStorePrice } from "@/lib/storefront";

export default async function InventoryPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: store } = await supabase.from("stores").select("id,name,currency").eq("id", storeId).maybeSingle();
  if (!store) notFound();
  const { data: products, error } = await supabase.from("products").select("id,name,sku,price,status,track_inventory,inventory_quantity,allow_backorder").eq("store_id", storeId).order("name", { ascending: true }).limit(1000);
  if (error) throw new Error("Unable to load inventory.");

  const rows = products ?? [];
  const tracked = rows.filter((product) => product.track_inventory);
  const outOfStock = tracked.filter((product) => product.inventory_quantity <= 0 && !product.allow_backorder);
  const lowStock = tracked.filter((product) => product.inventory_quantity > 0 && product.inventory_quantity <= 5);
  return (
    <main className="dashboard-shell">
      <header className="dashboard-header"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> ecommerce</span></span></Link><Link className="signout-button" href={"/dashboard/stores/" + storeId}>← Store overview</Link></header>
      <section className="dashboard-content">
        <div className="eyebrow">{store.name.toUpperCase()} / OPERATIONS</div>
        <h1>Inventory</h1>
        <p className="dashboard-lead">Monitor stock quantities and update inventory from each product&apos;s edit screen.</p>
        <div className="dashboard-summary"><article><span>PRODUCTS</span><strong>{rows.length}</strong><small>In this catalogue</small></article><article><span>TRACKED</span><strong>{tracked.length}</strong><small>Products with stock tracking</small></article><article><span>LOW STOCK</span><strong>{lowStock.length}</strong><small>Five units or fewer</small></article><article><span>OUT OF STOCK</span><strong>{outOfStock.length}</strong><small>Unavailable unless backorders are allowed</small></article></div>
        {rows.length ? <div className="product-list">{rows.map((product) => <Link className="product-row" href={"/dashboard/stores/" + storeId + "/products/" + product.id + "/edit"} key={product.id}>
          <div className="product-row-main"><strong>{product.name}</strong><small>{product.sku || "No SKU"} · {product.status}</small></div>
          <div className="product-row-stock">{product.track_inventory ? product.inventory_quantity + " in stock" : "Not tracked"}</div>
          <div className="product-row-price">{formatStorePrice(Number(product.price), store.currency)}</div>
          <span className={product.track_inventory && product.inventory_quantity <= 0 && !product.allow_backorder ? "status-pill status-error" : product.track_inventory && product.inventory_quantity <= 5 ? "status-pill status-pending" : "status-pill status-active"}>{!product.track_inventory ? "Untracked" : product.inventory_quantity <= 0 && !product.allow_backorder ? "Out of stock" : product.inventory_quantity <= 5 ? "Low stock" : "In stock"}</span>
          <span>Update →</span>
        </Link>)}</div> : <div className="empty-state"><h3>No products to track.</h3><p>Add products to start managing stock levels.</p><Link className="text-link" href={"/dashboard/stores/" + storeId + "/products/new"}>Add a product →</Link></div>}
        <p className="pricing-footnote">Low stock is an advisory indicator only. Stock is reserved and settled by the checkout lifecycle; do not manually adjust quantities to resolve a pending payment.</p>
      </section>
    </main>
  );
}
