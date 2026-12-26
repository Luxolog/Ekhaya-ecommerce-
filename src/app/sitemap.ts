import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (!baseUrl) return [];
  const supabase = await createClient();
  // The canonical stores table owns publication state and last-updated timestamps.
  const { data: stores } = await supabase
    .from("stores")
    .select("slug,updated_at,status")
    .eq("status", "published");
  return (stores ?? []).map((store) => ({
    url: `${baseUrl}/s/${store.slug}`,
    lastModified: store.updated_at ? new Date(store.updated_at) : new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));
}
