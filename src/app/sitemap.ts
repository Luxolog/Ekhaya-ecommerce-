import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
import { getStoreBaseUrl } from "@/lib/store-seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient();
  const { data: stores } = await supabase.from("storefront_stores").select("id,slug");
  const entries: MetadataRoute.Sitemap = [];
  for (const store of stores ?? []) {
    const base = getStoreBaseUrl(store.slug);
    entries.push({ url: base, changeFrequency: "daily", priority: 0.9 });
    entries.push({ url: base + "/collections", changeFrequency: "weekly", priority: 0.6 });
    const { data: products } = await supabase.from("storefront_products").select("slug").eq("store_id", store.id);
    for (const product of products ?? []) {
      entries.push({ url: base + "/products/" + product.slug, changeFrequency: "weekly", priority: 0.7 });
    }
  }
  return entries;
}
