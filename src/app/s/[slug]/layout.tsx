import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const [{ data: store }, { data: config }] = await Promise.all([
    supabase.from("stores").select("name,slug").eq("slug", slug).maybeSingle(),
    supabase.from("stores").select("settings").eq("slug", slug).maybeSingle(),
  ]);

  if (!store) return { title: "Store not found", robots: { index: false, follow: false } };

  const settings = config?.settings && typeof config.settings === "object" && !Array.isArray(config.settings)
    ? config.settings as Record<string, unknown>
    : {};
  const storefront = settings.storefront && typeof settings.storefront === "object" && !Array.isArray(settings.storefront)
    ? settings.storefront as Record<string, unknown>
    : {};
  const appearance = storefront.appearance && typeof storefront.appearance === "object" && !Array.isArray(storefront.appearance)
    ? storefront.appearance as Record<string, unknown>
    : {};

  const browserTitle = typeof appearance.browserTitle === "string" && appearance.browserTitle.trim()
    ? appearance.browserTitle.trim()
    : store.name ?? store.slug ?? "Store";
  const faviconUrl = typeof appearance.faviconUrl === "string" && appearance.faviconUrl.trim()
    ? appearance.faviconUrl.trim()
    : undefined;

  return {
    title: browserTitle,
    icons: faviconUrl ? { icon: faviconUrl, shortcut: faviconUrl, apple: faviconUrl } : undefined,
  };
}

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return children;
}
