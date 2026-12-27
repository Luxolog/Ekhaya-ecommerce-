"use client";

import type { PublicProduct, PublicStore } from "@/lib/storefront";
import type { CSSProperties } from "react";
import { getThemeDefinition } from "@/lib/storefront-theme-engine/registry";

type Collection = { id: string; slug?: string | null; name?: string | null; description?: string | null };
type Props = { store: PublicStore; products: PublicProduct[]; collections: Collection[]; imageByProduct: Map<string, string>; heroImageUrl?: string; design: Record<string, unknown> };

const layoutByTheme: Record<string, string> = {
  fragrance: "staging-fragrance-editorial",
  driving: "staging-driving-academy",
  retail: "staging-retail-department",
};

function formatPrice(value: unknown) {
  const amount = Number(value);
  return Number.isFinite(amount) ? new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(amount) : "";
}

export default function RebuiltThemePreview({ store, products, collections, imageByProduct, heroImageUrl }: Props) {
  const themeId = store.storefront_theme_id === "driving" || store.storefront_theme_id?.includes("driv")
    ? layoutByTheme.driving
    : store.storefront_theme_id?.includes("scent") || store.storefront_theme_id?.includes("fragrance") || store.storefront_theme_id?.includes("beauty")
      ? layoutByTheme.fragrance
      : layoutByTheme.retail;
  const theme = getThemeDefinition(themeId)!;
  const style = {
    "--theme-bg": theme.palette.background,
    "--theme-surface": theme.palette.surface,
    "--theme-ink": theme.palette.text,
    "--theme-muted": theme.palette.muted,
    "--theme-accent": theme.palette.accent,
    "--theme-accent-text": theme.palette.accentText,
  } as CSSProperties;

  return <main style={style} className="min-h-screen bg-[var(--theme-bg)] text-[var(--theme-ink)]">
    <div className="bg-[var(--theme-accent)] px-5 py-2 text-center text-sm text-[var(--theme-accent-text)]">Staging theme-engine preview · no live storefront settings changed</div>
    <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-6 py-6">
      <a href="#" className="text-2xl font-semibold tracking-tight">{store.name}</a>
      <nav className="flex flex-wrap gap-5 text-sm">{theme.navigation.map(item => <a key={item} href="#browse" className="hover:underline">{item}</a>)}</nav>
    </header>
    <section className="mx-auto grid max-w-7xl items-center gap-8 px-6 py-12 md:grid-cols-2 md:py-20">
      <div><p className="mb-4 text-xs font-bold tracking-[.2em] text-[var(--theme-accent)]">{theme.name.toUpperCase()} · {theme.vertical.toUpperCase()}</p>
        <h1 className="max-w-2xl text-4xl font-bold leading-tight md:text-6xl">{store.name ?? "Discover something special"}</h1>
        <p className="mt-5 max-w-xl text-lg text-[var(--theme-muted)]">{store.description ?? "Explore our collection and find what you are looking for."}</p>
        <a href="#browse" className="mt-8 inline-flex rounded-full bg-[var(--theme-accent)] px-6 py-3 font-semibold text-[var(--theme-accent-text)]">Explore collection</a>
      </div>
      <div className="overflow-hidden rounded-3xl bg-[var(--theme-surface)] shadow-sm">{heroImageUrl ? <img src={heroImageUrl} alt="" className="h-80 w-full object-cover md:h-[26rem]" /> : <div className="flex h-80 items-center justify-center p-10 text-center text-3xl font-semibold md:h-[26rem]">{theme.vertical === "driving-school" ? "Your road to confidence" : theme.vertical === "fragrance" ? "A signature, beautifully found" : "Discover everyday favourites"}</div>}</div>
    </section>
    <section id="browse" className="mx-auto max-w-7xl px-6 py-12">
      <div className="mb-8"><p className="text-xs font-bold tracking-[.2em] text-[var(--theme-accent)]">DISCOVER</p><h2 className="mt-2 text-3xl font-bold">{theme.vertical === "driving-school" ? "Courses & learning paths" : "Explore collections"}</h2></div>
      {collections.length > 0 && <div className="mb-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{collections.slice(0, 8).map(c => <a key={c.id} href="#products" className="rounded-2xl bg-[var(--theme-surface)] p-6 shadow-sm"><h3 className="font-semibold">{c.name ?? "Collection"}</h3><p className="mt-2 text-sm text-[var(--theme-muted)]">{c.description ?? "Explore this collection"}</p></a>)}</div>}
      <div id="products" className="mb-6 flex items-end justify-between"><h2 className="text-3xl font-bold">{theme.vertical === "driving-school" ? "Available courses & services" : "Featured products"}</h2><span className="text-sm text-[var(--theme-muted)]">{products.length} items</span></div>
      {products.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{products.map(p => { const image = imageByProduct.get(p.id ?? ""); return <article key={p.id} className="overflow-hidden rounded-2xl bg-[var(--theme-surface)] shadow-sm">{image ? <img src={image} alt={p.name ?? "Product"} className="h-56 w-full object-cover" /> : <div className="h-56 bg-black/5" />}<div className="p-5"><h3 className="font-semibold">{p.name}</h3>{p.description && <p className="mt-2 line-clamp-3 text-sm text-[var(--theme-muted)]">{p.description}</p>}<p className="mt-4 font-bold">{formatPrice(p.price)}</p></div></article>})}</div> : <p className="rounded-2xl bg-[var(--theme-surface)] p-8 text-[var(--theme-muted)]">No published products are available to preview yet.</p>}
    </section>
    <footer className="mt-12 border-t border-black/10 px-6 py-8 text-center text-sm text-[var(--theme-muted)]">{store.name} · Rebuilt theme engine preview</footer>
  </main>;
}
