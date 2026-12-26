import type { Metadata } from "next";

export type StoreSeoInput = {
  name: string;
  slug: string;
  description?: string | null;
  logo_url?: string | null;
  storefront_theme_id?: string | null;
  status?: string | null;
};

export function getStoreSeoMetadata(store: StoreSeoInput, path = ""): Metadata {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  const canonical = siteUrl ? `${siteUrl}/s/${store.slug}${path}` : undefined;
  const description = (store.description?.trim() || `Shop ${store.name} on Ekhaya Digital.`).slice(0, 160);
  const indexable = store.status === "published" && Boolean(siteUrl);
  return {
    title: store.name,
    description,
    alternates: canonical ? { canonical } : undefined,
    robots: { index: indexable, follow: indexable },
    openGraph: {
      type: "website",
      title: store.name,
      description,
      url: canonical,
      siteName: "Ekhaya Digital",
      images: store.logo_url ? [{ url: store.logo_url }] : undefined,
    },
    twitter: { card: store.logo_url ? "summary_large_image" : "summary", title: store.name, description, images: store.logo_url ? [store.logo_url] : undefined },
  };
}

export function storeOrganizationJsonLd(store: StoreSeoInput, canonicalUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: store.name,
    url: canonicalUrl,
    description: store.description || undefined,
    logo: store.logo_url || undefined,
  };
}
