import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: store } = await supabase.from("stores").select("settings").eq("slug", slug).maybeSingle();
  const settings = store?.settings && typeof store.settings === "object" && !Array.isArray(store.settings) ? store.settings as Record<string, unknown> : {};
  const storefront = settings.storefront && typeof settings.storefront === "object" && !Array.isArray(settings.storefront) ? settings.storefront as Record<string, unknown> : {};
  const path = typeof storefront.faviconPath === "string" ? storefront.faviconPath : null;
  const iconUrl = path ? supabase.storage.from("store-assets").getPublicUrl(path).data.publicUrl : "/icon.svg";
  return { icons: { icon: iconUrl, shortcut: iconUrl, apple: iconUrl } };
}

export default function MerchantStoreLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
