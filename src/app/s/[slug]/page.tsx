import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorefrontShell } from "@/components/storefront";
import ThemeHomepageRenderer from "@/components/theme-homepage-renderer";
import RebuiltThemePreview from "@/components/storefront-theme-engine-preview";
import type { PublicImage, PublicProduct } from "@/lib/storefront";
import InganathiExactHomepage from "@/components/inganathi-exact-homepage";
import { getStoreSeoMetadata, storeOrganizationJsonLd } from "@/lib/store-seo";
import { getStoreTheme } from "@/lib/store-themes";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const [{ data: store }, { data: storeConfig }] = await Promise.all([
    supabase.from("stores").select("name,slug,description,logo_url,status,storefront_theme_id").eq("slug", slug).maybeSingle(),
    supabase.from("stores").select("settings").eq("slug", slug).maybeSingle(),
  ]);
  if (!store) return { title: "Store not found", robots: { index: false, follow: false } };
  const settings = storeConfig?.settings && typeof storeConfig.settings === "object" && !Array.isArray(storeConfig.settings) ? storeConfig.settings as Record<string, unknown> : {};
  const storefront = settings.storefront && typeof settings.storefront === "object" && !Array.isArray(settings.storefront) ? settings.storefront as Record<string, unknown> : {};
  const design = storefront.appearance && typeof storefront.appearance === "object" && !Array.isArray(storefront.appearance) ? storefront.appearance as Record<string, unknown> : {};
  const title = typeof design.browserTitle === "string" && design.browserTitle.trim() ? design.browserTitle.trim() : store.name ?? store.slug ?? "Store";
  const faviconUrl = typeof design.faviconUrl === "string" ? design.faviconUrl : undefined;
  const metadata = getStoreSeoMetadata({ ...store, name: title });
  return { ...metadata, title, icons: faviconUrl ? { icon: faviconUrl, shortcut: faviconUrl, apple: faviconUrl } : undefined };
}

export default async function PublicStorePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ themeEnginePreview?: string }> }) {
  const { slug } = await params;
  const previewMode = (await searchParams).themeEnginePreview === "1";
  const supabase = await createClient();
  const { data: publication } = await supabase.from("stores").select("id,status").eq("slug", slug).maybeSingle();
  if (!publication || publication.status !== "published") notFound();
  const [{ data: store }, { data: storeConfig }] = await Promise.all([
    supabase.from("storefront_stores").select("*").eq("id", publication.id).maybeSingle(),
    supabase.from("stores").select("settings").eq("id", publication.id).maybeSingle(),
  ]);
  if (!store) notFound();

  const theme = getStoreTheme(store.storefront_theme_id);
  const settings = storeConfig?.settings && typeof storeConfig.settings === "object" && !Array.isArray(storeConfig.settings) ? storeConfig.settings as Record<string, unknown> : {};
  const design = settings.storefront && typeof settings.storefront === "object" && !Array.isArray(settings.storefront) ? settings.storefront as Record<string, unknown> : {};
  if (theme.id === "driving" && !previewMode) return <InganathiExactHomepage store={store} />;

  const [{ data: products }, { data: collections }, { data: images }] = await Promise.all([
    supabase.from("products").select("*").eq("store_id", store.id ?? "").eq("status", "published").order("name").limit(12),
    supabase.from("storefront_collections").select("*").eq("store_id", store.id ?? "").order("position"),
    supabase.from("storefront_product_images").select("*").eq("store_id", store.id ?? "").order("position"),
  ]);
  const heroImageUrl = typeof design.heroImageUrl === "string" ? design.heroImageUrl : (images ?? []).find((image) => image.storage_path)?.storage_path ? supabase.storage.from("store-assets").getPublicUrl((images ?? []).find((image) => image.storage_path)!.storage_path!).data.publicUrl : undefined;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  const canonicalUrl = siteUrl ? `${siteUrl}/s/${store.slug}` : "";
  const organizationJsonLd = canonicalUrl ? storeOrganizationJsonLd({ ...store, name: store.name ?? store.slug ?? "Store", slug: store.slug ?? slug }, canonicalUrl) : null;

  const sectionLabels = theme.id === "insurance"
    ? { browse: "COVER OPTIONS", collections: "Explore cover options", featured: "PROTECTION OPTIONS", products: "Explore available cover" }
    : theme.id === "household"
      ? { browse: "SHOP BY CATEGORY", collections: "Explore home collections", featured: "EVERYDAY FAVOURITES", products: "Household essentials" }
      : { browse: "BROWSE BY CATEGORY", collections: "Explore collections", featured: "CURATED FOR YOU", products: "Featured products" };

  const imageByProduct = new Map<string,string>();
  for (const image of (images ?? []) as PublicImage[]) {
    if (image.product_id && image.storage_path && !imageByProduct.has(image.product_id)) imageByProduct.set(image.product_id, supabase.storage.from("store-assets").getPublicUrl(image.storage_path).data.publicUrl);
  }

  if (previewMode) return <StorefrontShell store={store}><RebuiltThemePreview store={store} products={(products ?? []) as unknown as PublicProduct[]} collections={(collections ?? []) as any[]} imageByProduct={imageByProduct} heroImageUrl={heroImageUrl} design={design as Record<string, unknown>} /></StorefrontShell>;

  return (
    <StorefrontShell store={store}>
      {organizationJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c") }} />}
      <ThemeHomepageRenderer store={store} products={(products ?? []) as unknown as PublicProduct[]} collections={(collections ?? []) as any[]} imageByProduct={imageByProduct} heroImageUrl={heroImageUrl} design={design as Record<string,unknown>} />
    </StorefrontShell>
  );
}
