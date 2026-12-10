import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
import { getStoreBaseUrl, type PublicStoreSeo } from "@/lib/store-seo";

const PAGE_SIZE = 500;

async function readAll<T>(queryFactory: (from: number, to: number) => PromiseLike<{data:T[]|null;error:{message:string}|null}>) {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const result = await queryFactory(from, from + PAGE_SIZE - 1);
    if (result.error) throw new Error("Could not build the public storefront sitemap.");
    const page = result.data ?? [];
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient();
  const stores = await readAll(() => supabase.from("storefront_stores").select("id,slug,seo").order("id").range(0, PAGE_SIZE - 1));
  const entries: MetadataRoute.Sitemap = [];

  for (const rawStore of stores) {
    const store = rawStore as {id:string;slug:string;seo?:PublicStoreSeo};
    if (store.seo?.noindex === true) continue;
    const base = getStoreBaseUrl(store.slug);
    entries.push({url:base,changeFrequency:"daily",priority:0.9});

    const [collections,products] = await Promise.all([
      readAll(() => supabase.from("storefront_collections").select("slug").eq("store_id",store.id).order("slug").range(0,PAGE_SIZE-1)),
      readAll(() => supabase.from("storefront_products").select("slug").eq("store_id",store.id).order("slug").range(0,PAGE_SIZE-1)),
    ]);

    if (collections.length) {
      entries.push({url:base+"/collections",changeFrequency:"weekly",priority:0.6});
      for (const collection of collections) entries.push({url:base+"/collections/"+collection.slug,changeFrequency:"weekly",priority:0.65});
    }
    for (const product of products) entries.push({url:base+"/products/"+product.slug,changeFrequency:"weekly",priority:0.7});
  }

  return entries;
}
