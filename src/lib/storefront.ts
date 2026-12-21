import type { CSSProperties } from "react";
import type { Json, Tables } from "@/types/database";
import { getStoreTheme, type ThemeId } from "@/lib/store-themes";
export type PublicStore = Tables<"storefront_stores">;
export type PublicProduct = Tables<"storefront_products">;
export type PublicImage = Tables<"storefront_product_images">;
export type PublicCollection = Tables<"storefront_collections">;
export type StorefrontSection = { id: "hero" | "collections" | "products"; visible: boolean; title: string };
export type StorefrontAppearance = { accent?: string; background?: string; text?: string; headline?: string; heroDescription?: string; heroCta?: string; heroEyebrow?: string; heroArt?: "show" | "hide"; sections?: StorefrontSection[] };
export function getStorefrontAppearance(store: PublicStore): StorefrontAppearance { const raw = store.storefront_appearance as StorefrontAppearance | Json; return raw && typeof raw === "object" && !Array.isArray(raw) ? raw as StorefrontAppearance : {}; }
const isHex = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
export function getStorefrontStyle(store: PublicStore): CSSProperties { const theme = getStoreTheme(store.storefront_theme_id); const appearance = getStorefrontAppearance(store); return { "--sf-bg": isHex(appearance.background) ? appearance.background : theme.preview.background, "--sf-surface": theme.preview.surface, "--sf-ink": isHex(appearance.text) ? appearance.text : theme.preview.ink, "--sf-accent": isHex(appearance.accent) ? appearance.accent : theme.preview.accent } as CSSProperties; }
export function getStorefrontHeadline(store: PublicStore) { const appearance = getStorefrontAppearance(store); return typeof appearance.headline === "string" && appearance.headline.trim() ? appearance.headline.trim() : getStoreTheme(store.storefront_theme_id).heroHeadline ?? `Welcome to ${store.name}`; }
export function getStorefrontHeroDescription(store: PublicStore) { const appearance = getStorefrontAppearance(store); return typeof appearance.heroDescription === "string" && appearance.heroDescription.trim() ? appearance.heroDescription.trim() : store.description || getStoreTheme(store.storefront_theme_id).heroDescription || "Discover the latest products from our store."; }
export function getStorefrontHeroEyebrow(store: PublicStore) { const appearance = getStorefrontAppearance(store); return typeof appearance.heroEyebrow === "string" && appearance.heroEyebrow.trim() ? appearance.heroEyebrow.trim() : getStoreTheme(store.storefront_theme_id).heroEyebrow ?? "THE OFFICIAL ONLINE STORE"; }
export function shouldShowStorefrontHeroArt(store: PublicStore) { return getStorefrontAppearance(store).heroArt !== "hide"; }
export function getStorefrontHeroCta(store: PublicStore) { const appearance = getStorefrontAppearance(store); return typeof appearance.heroCta === "string" && appearance.heroCta.trim() ? appearance.heroCta.trim() : getStoreTheme(store.storefront_theme_id).heroCta || "Explore the collection"; }
export function formatStorePrice(price: number, currency: string) { try { return new Intl.NumberFormat("en-ZA", { style: "currency", currency: currency || "ZAR" }).format(price); } catch { return `R ${Number(price).toFixed(2)}`; } }
export function getThemeName(id: string) { return getStoreTheme(id as ThemeId).name; }
