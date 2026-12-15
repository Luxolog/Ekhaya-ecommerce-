import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
import { getStoreBaseUrl } from "@/lib/store-seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient();
  const { data: stores, error: storesError } = await supabase
    .from("storefront_stores")
    .select("id,slug");

  if (storesError || !stores?.length) return [];

  const entries: MetadataRoute.Sitemap = [];

  for (const store of stores) {
    const base = getStoreBaseUrl(store.slug);
    entries.push({ url: base, changeFrequency: "daily", priority: 0.9 });

    const [{ data: collections }, { data: products }] = await Promise.all([
      supabase.from("storefront_collections").select("slug").eq("store_id", store.id),
      supabase.from("storefront_products").select("slug").eq("store_id", store.id),
    ]);

    if (collections?.length) {
      entries.push({ url: base + "/collections", changeFrequency: "weekly", priority: 0.6 });
      for (const collection of collections) {
        entries.push({
          url: base + "/collections/" + collection.slug,
          changeFrequency: "weekly",
          priority: 0.65,
        });
      }
    }

    for (const product of products ?? []) {
      entries.push({
        url: base + "/products/" + product.slug,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  }

  return entries;
}
