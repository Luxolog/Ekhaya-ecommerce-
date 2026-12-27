import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ThemeStudio from "./theme-studio";
import shell from "./theme-studio-shell.module.css";
import { createClient } from "@/lib/supabase/server";
import type { ThemeId } from "@/lib/store-themes";
import { IMPLEMENTED_THEME_IDS } from "@/lib/implemented-storefront-themes";

type Settings = { storefront?: { themeId?: string; appearance?: { accent?: string; background?: string; text?: string; headline?: string } } };

export default async function StoreDesignPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: store } = await supabase.from("stores").select("id,name,owner_user_id,settings").eq("id", storeId).maybeSingle();
  if (!store) notFound();

  const { data: subscription } = await supabase.from("store_subscriptions").select("plan_code,status").eq("user_id", store.owner_user_id).in("status", ["active", "trialing"]).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const { data: plan } = subscription
    ? await supabase.from("plans").select("theme_access,advanced_theme_customization").eq("code", subscription.plan_code).maybeSingle()
    : { data: null };

  const settings = (store.settings && typeof store.settings === "object" && !Array.isArray(store.settings) ? store.settings : {}) as Settings;
  const storefront = settings.storefront ?? {};
  const planCode = subscription?.plan_code?.toLowerCase() ?? "";
  const allowedThemes = (planCode === "scale" ? [...IMPLEMENTED_THEME_IDS] : (plan?.theme_access ?? ["minimal", "retail"])) as ThemeId[];
  const selectedTheme = allowedThemes.includes(storefront.themeId as ThemeId) ? storefront.themeId as ThemeId : allowedThemes[0] ?? "minimal";
  const planLabel = (plan as { name?: string } | null)?.name?.toUpperCase() ?? subscription?.plan_code?.toUpperCase() ?? "FREE";

  return <main className={shell.workspace}>
    <aside className={shell.sidebar}>
      <Link className={shell.brand} href="/"><span className={shell.mark}>E</span><span>Ekhaya Digital<small>MERCHANT WORKSPACE</small></span></Link>
      <Link className={shell.store} href={`/dashboard/stores/${storeId}`}><span className={shell.storeIcon}>▣</span><span><b>{store.name}</b><small>● Store workspace</small></span><span>⌄</span></Link>
      <nav className={shell.nav} aria-label="Store dashboard">
        <Link href={`/dashboard/stores/${storeId}`}><span>⌂</span> Dashboard</Link>
        <Link href={`/dashboard/stores/${storeId}`}><span>☑</span> Setup Checklist <b className={shell.progress}>100%</b></Link>
        <Link className={shell.designActive} href={`/dashboard/stores/${storeId}/design`}><span>✦</span> Design My Store <b>›</b></Link>
        <Link href={`/dashboard/stores/${storeId}`}><span>▤</span> Products</Link>
        <Link href={`/dashboard/stores/${storeId}`}><span>🛍</span> Orders</Link>
        <Link href={`/dashboard/stores/${storeId}`}><span>♙</span> Customers</Link>
        <Link href={`/dashboard/stores/${storeId}`}><span>▧</span> Payments</Link>
        <Link href={`/dashboard/stores/${storeId}`}><span>♧</span> Delivery</Link>
        <Link href={`/dashboard/stores/${storeId}`}><span>↗</span> Discoverability <i>Elevate</i></Link>
        <Link href={`/dashboard/stores/${storeId}`}><span>▥</span> Analytics</Link>
        <Link href={`/dashboard/stores/${storeId}`}><span>⚙</span> Settings</Link>
      </nav>
      <div className={shell.help}><b>Ask Luxolo</b><p>Need help with your store? I'm here to help.</p></div>
    </aside>
    <section className={shell.main}>
      <header className={shell.topbar}><div><span className={shell.topIcon}>◇</span><span><b>Design My Store</b><small>Choose a look, add your brand and customise your homepage.</small></span></div><div className={shell.plan}><b>♛ {planLabel} Plan</b><small>{allowedThemes.length === 25 ? "All 25 designs unlocked" : `${allowedThemes.length} designs unlocked`}</small></div></header>
      <section className={shell.content}>
        <ThemeStudio storeId={storeId} initialTheme={selectedTheme} initialAppearance={storefront.appearance ?? {}} allowedThemes={allowedThemes} advancedCustomization={plan?.advanced_theme_customization ?? false} />
      </section>
    </section>
  </main>;
}
