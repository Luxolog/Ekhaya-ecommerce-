import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function CategoriesPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: store } = await supabase.from("stores").select("id,name").eq("id", storeId).maybeSingle();
  if (!store) notFound();
  const { data: products, error } = await supabase.from("products").select("id,name,category,status").eq("store_id", storeId).order("category", { ascending: true }).limit(1000);
  if (error) throw new Error("Unable to load product categories.");

  const grouped = new Map<string, { total: number; published: number }>();
  for (const product of products ?? []) {
    const name = product.category?.trim() || "Uncategorised";
    const item = grouped.get(name) ?? { total: 0, published: 0 };
    item.total += 1;
    if (product.status === "published") item.published += 1;
    grouped.set(name, item);
  }
  const categories = [...grouped.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  return (
    <main className="dashboard-shell">
      <header className="dashboard-header"><Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> ecommerce</span></span></Link><Link className="signout-button" href={"/dashboard/stores/" + storeId}>← Store overview</Link></header>
      <section className="dashboard-content">
        <div className="eyebrow">{store.name.toUpperCase()} / CATALOGUE</div>
        <h1>Product categories</h1>
        <p className="dashboard-lead">Categories are taken from the category assigned to each product. Edit a product to change its category.</p>
        <div className="dashboard-summary"><article><span>CATEGORIES</span><strong>{categories.filter(([name]) => name !== "Uncategorised").length}</strong><small>Used in this catalogue</small></article><article><span>PRODUCTS</span><strong>{(products ?? []).length}</strong><small>Across all categories</small></article><article><span>UNCATEGORISED</span><strong>{grouped.get("Uncategorised")?.total ?? 0}</strong><small>Products needing a category</small></article></div>
        {categories.length ? <div className="store-list">{categories.map(([name, stats]) => <article className="store-row" key={name}><div style={{ minWidth: 0, flex: 1 }}><strong>{name}</strong><small>{stats.published} published · {stats.total - stats.published} draft or hidden</small></div><span>{stats.total} product{stats.total === 1 ? "" : "s"}</span><Link className="text-link" href={"/dashboard/stores/" + storeId + "/products"}>View products →</Link></article>)}</div> : <div className="empty-state"><h3>No product categories yet.</h3><p>Assign a category while creating or editing a product.</p><Link className="text-link" href={"/dashboard/stores/" + storeId + "/products/new"}>Add a product →</Link></div>}
      </section>
    </main>
  );
}
