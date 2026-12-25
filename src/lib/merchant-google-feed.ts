import { createClient } from "@/lib/supabase/server";

export type MerchantFeedProduct = {
  id: string; name: string; slug: string; description: string | null; price: number;
  currency: string; status: string; sku: string | null; inventory_quantity: number | null;
  track_inventory: boolean; product_type: string; updated_at: string;
};

export function escapeXml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
  })[character] ?? character);
}

export async function getMerchantGoogleFeed(storeId: string) {
  const supabase = await createClient();
  const { data: store, error: storeError } = await supabase.from("storefront_stores").select("id,name,slug,status,description").eq("id", storeId).maybeSingle();
  if (storeError || !store || store.status !== "published") return { error: "Store not found or not published.", xml: null };

  const { data: products, error } = await supabase.from("storefront_products")
    .select("id,name,slug,description,price,currency,status,sku,inventory_quantity,track_inventory,product_type,updated_at")
    .eq("store_id", store.id).eq("status", "published").order("name");
  if (error) return { error: "Product feed data could not be loaded.", xml: null };

  const { data: images } = await supabase.from("storefront_product_images")
    .select("product_id,storage_path,position").eq("store_id", store.id).order("position");
  const imageByProduct = new Map<string, string>();
  for (const image of images ?? []) {
    if (image.product_id && image.storage_path && !imageByProduct.has(image.product_id)) {
      imageByProduct.set(image.product_id, supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl);
    }
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (!baseUrl) return { error: "NEXT_PUBLIC_SITE_URL must be set to the public storefront base URL before enabling feeds.", xml: null };

  const feedItems = (products ?? []).map((product) => {
    const productUrl = `${baseUrl}/s/${store.slug}/products/${product.slug}`;
    const imageUrl = imageByProduct.get(product.id);
    const availability = product.track_inventory && (product.inventory_quantity ?? 0) <= 0 ? "out_of_stock" : "in_stock";
    const issues = [
      !product.description?.trim() && "missing description",
      !imageUrl && "missing product image",
      !product.sku?.trim() && "missing SKU/unique identifier",
      !(Number(product.price) > 0) && "invalid price",
      !product.name?.trim() && "missing title",
    ].filter(Boolean);
    return { product, productUrl, imageUrl, availability, issues };
  });

  const itemXml = feedItems.map(({ product, productUrl, imageUrl, availability, issues }) => {
    const productPrice = `${Number(product.price).toFixed(2)} ${product.currency || "ZAR"}`;
    const issueNote = issues.length ? `<!-- Feed readiness: ${escapeXml(issues.join(", "))} -->` : "";
    return `<item>
      <g:id>${escapeXml(product.id)}</g:id>
      <g:title>${escapeXml(product.name)}</g:title>
      <g:description>${escapeXml(product.description || product.name)}</g:description>
      <g:link>${escapeXml(productUrl)}</g:link>
      ${imageUrl ? `<g:image_link>${escapeXml(imageUrl)}</g:image_link>` : ""}
      <g:availability>${availability}</g:availability>
      <g:price>${escapeXml(productPrice)}</g:price>
      <g:condition>new</g:condition>
      <g:brand>${escapeXml(store.name)}</g:brand>
      ${product.sku ? `<g:mpn>${escapeXml(product.sku)}</g:mpn>` : ""}
      <g:identifier_exists>${product.sku ? "yes" : "no"}</g:identifier_exists>
      <g:product_type>${escapeXml(product.product_type || "Products")}</g:product_type>
      ${issueNote}
    </item>`;
  }).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${escapeXml(store.name)}</title>
    <link>${escapeXml(`${baseUrl}/s/${store.slug}`)}</link>
    <description>${escapeXml(store.description || store.name)}</description>
    ${itemXml}
  </channel>
</rss>`;
  return { xml, error: null, productCount: feedItems.length, readyCount: feedItems.filter((item) => item.issues.length === 0).length, issueCount: feedItems.filter((item) => item.issues.length > 0).length };
}
