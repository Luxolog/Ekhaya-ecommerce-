import type { Metadata } from "next";

export type PublicStoreSeo = {
  title?: string | null;
  description?: string | null;
  noindex?: boolean | null;
  socialImageUrl?: string | null;
};

const HUB_ORIGIN = (process.env.NEXT_PUBLIC_APP_URL || "https://hub.ekhayatech.co.za").replace(/\/$/, "");

export function getStoreBaseUrl(slug: string) {
  return HUB_ORIGIN + "/s/" + encodeURIComponent(slug);
}

function safePublicImage(value?: string | null) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function buildStoreMetadata(input: {
  storeName: string;
  storeSlug: string;
  description?: string | null;
  seo?: PublicStoreSeo | null;
  pageTitle?: string | null;
  pageDescription?: string | null;
  path?: string;
  image?: string | null;
}): Metadata {
  const title = input.pageTitle?.trim() || input.seo?.title?.trim() || input.storeName;
  const description = (input.pageDescription?.trim() || input.seo?.description?.trim() ||
    input.description?.trim() || ("Shop online at " + input.storeName + ". Discover products and services from this store."))
    .replace(/\s+/g, " ").trim().slice(0, 160);
  const url = getStoreBaseUrl(input.storeSlug) + (input.path || "");
  const fullTitle = title === input.storeName ? title : title + " | " + input.storeName;
  const image = safePublicImage(input.image) || safePublicImage(input.seo?.socialImageUrl);
  const noindex = input.seo?.noindex === true;

  return {
    title: fullTitle,
    description,
    alternates: { canonical: url },
    robots: { index: !noindex, follow: !noindex, googleBot: { index: !noindex, follow: !noindex } },
    openGraph: {
      type: "website",
      title: fullTitle,
      description,
      url,
      siteName: input.storeName,
      ...(image ? { images: [{ url: image, alt: input.storeName }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: fullTitle,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export function storeJsonLd(input: {
  name: string;
  description?: string | null;
  url: string;
  logo?: string | null;
  currency?: string;
}) {
  const logo = safePublicImage(input.logo);
  return {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    name: input.name,
    description: input.description || ("Online store: " + input.name),
    url: input.url,
    ...(logo ? { logo } : {}),
    currenciesAccepted: input.currency || "ZAR",
  };
}

export function productJsonLd(input: {
  name: string;
  description?: string | null;
  url: string;
  image?: string | null;
  price: number;
  currency?: string;
}) {
  const image = safePublicImage(input.image);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    description: input.description || input.name,
    url: input.url,
    ...(image ? { image: [image] } : {}),
    offers: {
      "@type": "Offer",
      priceCurrency: input.currency || "ZAR",
      price: Number(input.price).toFixed(2),
      url: input.url,
    },
  };
}
