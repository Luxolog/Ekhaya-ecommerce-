import type { Metadata } from "next";

const HUB_ORIGIN = (process.env.NEXT_PUBLIC_APP_URL || "https://hub.ekhayatech.co.za").replace(/\/$/, "");

export function getStoreBaseUrl(slug: string) {
  return HUB_ORIGIN + "/s/" + encodeURIComponent(slug);
}

export function buildStoreMetadata(input: {
  storeName: string; storeSlug: string; description?: string | null;
  pageTitle?: string; pageDescription?: string | null; path?: string; image?: string | null;
}): Metadata {
  const title = input.pageTitle || input.storeName;
  const description = (input.pageDescription || input.description || ("Shop online at " + input.storeName + ". Discover products and services from this store.")).replace(/\s+/g, " ").trim().slice(0, 160);
  const url = getStoreBaseUrl(input.storeSlug) + (input.path || "");
  const fullTitle = title + " | " + input.storeName;
  return {
    title: fullTitle, description, alternates: { canonical: url },
    openGraph: { type: "website", title: fullTitle, description, url, siteName: input.storeName,
      ...(input.image ? { images: [{ url: input.image, alt: input.storeName }] } : {}) },
    twitter: { card: input.image ? "summary_large_image" : "summary", title: fullTitle, description,
      ...(input.image ? { images: [input.image] } : {}) },
  };
}

export function storeJsonLd(input: { name: string; description?: string | null; url: string; logo?: string | null; currency?: string }) {
  return { "@context": "https://schema.org", "@type": "OnlineStore", name: input.name,
    description: input.description || ("Online store: " + input.name), url: input.url,
    ...(input.logo ? { logo: input.logo } : {}), currenciesAccepted: input.currency || "ZAR" };
}

export function productJsonLd(input: { name: string; description?: string | null; url: string; image?: string | null; price: number; currency?: string }) {
  return { "@context": "https://schema.org", "@type": "Product", name: input.name,
    description: input.description || input.name, url: input.url,
    ...(input.image ? { image: [input.image] } : {}),
    offers: { "@type": "Offer", priceCurrency: input.currency || "ZAR", price: Number(input.price).toFixed(2),
      availability: "https://schema.org/InStock", url: input.url } };
}
