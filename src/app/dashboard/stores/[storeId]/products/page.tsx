import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function ProductsPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: store } = await supabase.from("stores").select("id,name,owner_user_id,settings").eq("id", storeId).maybeSingle();
  if (!store) notFound();

  const [{ data: products }, { data: subscription }, { data: ownedStores }] = await Promise.all([
    supabase.from("products").select("id,name,slug,price,status,product_type,inventory_quantity,track_inventory,sku,created_at,metadata").eq("store_id", storeId).order("created_at", { ascending: false }),
    supabase.from("store_subscriptions").select("plan_code,status,current_period_end").eq("user_id", store.owner_user_id).in("status", ["active", "trialing"]).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("stores").select("id").eq("owner_user_id", store.owner_user_id),
  ]);

  const storeSettings = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings) ? store.settings as Record<string, unknown> : {};
  const websiteSettings = storeSettings.website && typeof storeSettings.website === "object" && !Array.isArray(storeSettings.website) ? storeSettings.website as { industry?: string; businessType?: string } : {};
  const isDrivingSchool = websiteSettings.industry === "driving_school" || websiteSettings.industry === "driving";
  const isWebsiteBusiness = websiteSettings.businessType === "website" || websiteSettings.businessType === "website_shop" || isDrivingSchool;
  const effectivePlanCode = subscription?.plan_code ?? "free";
  const { data: plan } = await supabase.from("plans").select("name,max_products,max_product_images,max_digital_products").eq("code", effectivePlanCode).maybeSingle();

  const productIds = (products ?? []).map((product) => product.id);
  const { data: images } = productIds.length
    ? await supabase.from("product_images").select("product_id,storage_path,position").in("product_id", productIds).order("position")
    : { data: [] };

  const imageByProduct = new Map<string, string>();
  for (const image of images ?? []) {
    if (!imageByProduct.has(image.product_id)) {
      imageByProduct.set(image.product_id, supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl);
    }
  }

  const ownedStoreIds = (ownedStores ?? []).map((item) => item.id);
  const [{ count: accountProductCount }, { count: accountDigitalCount }] = ownedStoreIds.length
    ? await Promise.all([
        supabase.from("products").select("*", { count: "exact", head: true }).in("store_id", ownedStoreIds),
        supabase.from("products").select("*", { count: "exact", head: true }).in("store_id", ownedStoreIds).eq("product_type", "digital"),
      ])
    : [{ count: 0 }, { count: 0 }];
  const storeProductCount = products?.length ?? 0;
  const lockedProducts = (products ?? []).filter((product) => (typeof product.metadata === "object" && product.metadata !== null && !Array.isArray(product.metadata) && product.metadata.plan_locked === true));
  const availableProductSlots = Math.max(0, (plan?.max_products ?? 5) - (accountProductCount ?? 0));
  const planName = plan?.name ?? "Free";

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> ecommerce</span></span></Link>
        <Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">{store.name.toUpperCase()} / {isDrivingSchool ? "DRIVING SCHOOL SHOP" : isWebsiteBusiness ? "WEBSITE OFFERINGS" : "CATALOGUE"}</div>
        <div className="catalogue-heading">
          <div><h1>{isDrivingSchool ? "Shop & services" : isWebsiteBusiness ? "Products & services" : "Products"}</h1><p className="dashboard-lead">{isDrivingSchool ? "Manage learner licence support, driving lessons and driving-related services." : "Manage the products and services your customers can buy."}</p></div>
          <Link className="button button-primary" href={`/dashboard/stores/${storeId}/products/new`}>Add product <span>＋</span></Link>
        </div>
        <div className="catalogue-stats">
          <article><span>THIS STORE</span><strong>{storeProductCount}</strong></article>
          <article><span>ACCOUNT PRODUCTS</span><strong>{accountProductCount ?? 0}{plan ? <small> / {plan.max_products}</small> : null}</strong></article>
          <article><span>DIGITAL PRODUCTS</span><strong>{accountDigitalCount ?? 0}{plan ? <small> / {plan.max_digital_products}</small> : null}</strong></article>
        </div>
        <div className="catalogue-plan-panel">
          <div>
            <span className="eyebrow">YOUR CURRENT PLAN</span>
            <strong>{planName}</strong>
            <p>{availableProductSlots > 0 ? `You can add ${availableProductSlots} more product${availableProductSlots === 1 ? "" : "s"} on this plan.` : "You have reached your product allowance on this plan."}</p>
          </div>
          <Link className="button button-outline" href="/#pricing">Compare plans <span>→</span></Link>
        </div>
        {lockedProducts.length > 0 ? (
          <div className="product-lock-notice" role="status">
            <div><strong>{lockedProducts.length} product{lockedProducts.length === 1 ? " is" : "s are"} protected on your current plan</strong><p>These products are safely kept in your catalogue, but cannot be edited or have their images changed until you upgrade. Your product information has not been deleted.</p></div>
            <Link className="text-link" href="/#pricing">View upgrade options →</Link>
          </div>
        ) : null}
        {products?.length ? (
          <div className="product-list">
            {products.map((product) => {
              const image = imageByProduct.get(product.id);
              const isLocked = (typeof product.metadata === "object" && product.metadata !== null && !Array.isArray(product.metadata) && product.metadata.plan_locked === true);
              const productContent = (
                <>
                  <div className="product-row-image" style={image ? { backgroundImage: `url("${image}")` } : undefined}>{image ? null : <span>◇</span>}</div>
                  <div className="product-row-main"><strong>{product.name}</strong><small>{product.sku || product.slug} · {product.product_type}</small></div>
                  <div className="product-row-stock">{product.track_inventory ? `${product.inventory_quantity} in stock` : "Inventory not tracked"}</div>
                  <div className="product-row-price">R {Number(product.price).toFixed(2)}</div>
                  {isLocked ? <span className="product-locked-pill">Upgrade to edit</span> : <span className={`status-pill status-${product.status}`}>{product.status}</span>}
                  <span className="product-row-arrow">{isLocked ? "🔒" : "→"}</span>
                </>
              );
              return isLocked ? (
                <div className="product-row product-row-locked" key={product.id} aria-label={`${product.name}, locked by current plan`}>{productContent}</div>
              ) : (
                <Link className="product-row" href={`/dashboard/stores/${storeId}/products/${product.id}/edit`} key={product.id}>{productContent}</Link>
              );
            })}
          </div>
        ) : (
          <div className="empty-state product-empty">
            <div className="empty-icon">◇</div>
            <h3>{isDrivingSchool ? "Your driving school Shop starts here." : "Your catalogue starts here."}</h3>
            <p>{isDrivingSchool ? "Add learner licence support, lesson packages and hire services for customers." : "Add your first product, set a price and upload its images."}</p>
            <Link className="button button-primary" href={`/dashboard/stores/${storeId}/products/new`}>Add your first product <span>→</span></Link>
          </div>
        )}
      </section>
    </main>
  );
}
