import { createClient } from "@/lib/supabase/server";

type FeedProduct = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  sku: string | null;
  barcode: string | null;
  inventory_quantity: number;
  track_inventory: boolean;
  allow_backorder: boolean;
  product_type: string;
  status: string;
};

export function escapeXml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
  })[character] ?? character);
}

export async function getMerchantGoogleFeed(storeId: string) {
  const supabase = await createClient();
  // Publication and currency live on the canonical stores table; storefront_stores is a read view.
  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id,name,slug,status,description,currency")
    .eq("id", storeId)
    .maybeSingle();
  if (storeError || !store || store.status !== "published") {
    return { error: "Store not found or not published.", xml: null };
  }

  // Inventory, SKU, barcode and product publication are on products, not the storefront view.
  const { data: products, error } = await supabase
    .from("products")
    .select("id,name,slug,description,price,sku,barcode,inventory_quantity,track_inventory,allow_backorder,product_type,status")
    .eq("store_id", store.id)
    .eq("status", "published")
    .order("name");
  if (error) return { error: "Product feed data could not be loaded.", xml: null };

  const { data: images } = await supabase
    .from("storefront_product_images")
    .select("product_id,storage_path,position")
    .eq("store_id", store.id)
    .order("position");
  const imageByProduct = new Map<string, string>();
  for (const image of images ?? []) {
    if (image.product_id && image.storage_path && !imageByProduct.has(image.product_id)) {
      imageByProduct.set(image.product_id, supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl);
    }
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (!baseUrl) return { error: "NEXT_PUBLIC_SITE_URL must be set to the public storefront base URL before enabling feeds.", xml: null };

  const feedItems = ((products ?? []) as FeedProduct[]).map((product) => {
    const productUrl = `${baseUrl}/s/${store.slug}/products/${product.slug}`;
    const imageUrl = imageByProduct.get(product.id);
    const availability = product.track_inventory && product.inventory_quantity <= 0 && !product.allow_backorder
      ? "out_of_stock"
      : "in_stock";
    const gtin = product.barcode;
    const mpn = product.sku;
    const identifier = gtin ?? mpn;
    const issues = [
      !product.description?.trim() && "missing description",
      !imageUrl && "missing product image",
      !identifier?.trim() && "missing GTIN, barcode or SKU",
      !(Number(product.price) > 0) && "invalid price",
      !product.name?.trim() && "missing title",
    ].filter(Boolean);
    return { product, productUrl, imageUrl, availability, gtin, mpn, identifier, issues };
  });

  const itemXml = feedItems.map(({ product, productUrl, imageUrl, availability, gtin, mpn, identifier, issues }) => {
    const productPrice = `${Number(product.price).toFixed(2)} ${store.currency || "ZAR"}`;
    const issueNote = ""; // Feed diagnostics are exposed as headers, not invalid HTML comments inside RSS item XML.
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
      ${gtin ? `<g:gtin>${escapeXml(gtin)}</g:gtin>` : ""}
      ${mpn ? `<g:mpn>${escapeXml(mpn)}</g:mpn>` : ""}
      <g:identifier_exists>${identifier ? "yes" : "no"}</g:identifier_exists>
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
  return {
    xml,
    error: null,
    productCount: feedItems.length,
    readyCount: feedItems.filter((item) => item.issues.length === 0).length,
    issueCount: feedItems.filter((item) => item.issues.length > 0).length,
  };
}
