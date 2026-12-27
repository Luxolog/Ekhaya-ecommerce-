import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ThemeStudio from "./theme-studio";
import { createClient } from "@/lib/supabase/server";
import { STORE_THEMES, type ThemeId } from "@/lib/store-themes";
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
  // Scale merchants are entitled to the complete 25-theme library. Keep database entitlements for other plans.
  const allowedThemes = (planCode === "scale" ? [...IMPLEMENTED_THEME_IDS] : (plan?.theme_access ?? ["minimal", "retail"])) as ThemeId[];
  const selectedTheme = allowedThemes.includes(storefront.themeId as ThemeId) ? storefront.themeId as ThemeId : allowedThemes[0] ?? "minimal";

  const planLabel = (plan as { name?: string } | null)?.name?.toUpperCase() ?? subscription?.plan_code?.toUpperCase() ?? "FREE";
  return (
    <main className="theme-studio-workspace">
      <aside className="theme-studio-sidebar">
        <Link className="theme-sidebar-brand" href="/"><span className="theme-sidebar-mark">E</span><span>Ekhaya Digital<small>MERCHANT WORKSPACE</small></span></Link>
        <Link className="theme-sidebar-store" href={`/dashboard/stores/${storeId}`}><span className="theme-sidebar-store-icon">▣</span><span><b>{store.name}</b><small>● Store workspace</small></span><span>⌄</span></Link>
        <nav className="theme-sidebar-nav" aria-label="Store dashboard">
          <Link href={`/dashboard/stores/${storeId}`}><span>⌂</span> Dashboard</Link>
          <Link href={`/dashboard/stores/${storeId}`}><span>☑</span> Setup Checklist <b className="theme-sidebar-progress">100%</b></Link>
          <div className="theme-sidebar-section"><span>⚙</span> Store Design <b>⌃</b></div>
          <Link className="theme-sidebar-subactive" href={`/dashboard/stores/${storeId}/design`}>Theme Studio</Link>
          <Link className="theme-sidebar-sub" href={`/dashboard/stores/${storeId}/design`}>Brand & Identity</Link>
          <Link className="theme-sidebar-sub" href={`/dashboard/stores/${storeId}/design`}>Header & Navigation</Link>
          <Link className="theme-sidebar-sub" href={`/dashboard/stores/${storeId}/design`}>Pages</Link>
          <Link className="theme-sidebar-sub" href={`/dashboard/stores/${storeId}/design`}>Menus</Link>
          <Link className="theme-sidebar-sub" href={`/dashboard/stores/${storeId}/design`}>Banners</Link>
          <Link href={`/dashboard/stores/${storeId}`}><span>▤</span> Products</Link>
          <Link href={`/dashboard/stores/${storeId}`}><span>🛍</span> Orders</Link>
          <Link href={`/dashboard/stores/${storeId}`}><span>♙</span> Customers</Link>
          <Link href={`/dashboard/stores/${storeId}`}><span>▧</span> Payments</Link>
          <Link href={`/dashboard/stores/${storeId}`}><span>♧</span> Delivery</Link>
          <Link href={`/dashboard/stores/${storeId}`}><span>↗</span> Discoverability <i>Elevate</i></Link>
          <Link href={`/dashboard/stores/${storeId}`}><span>▥</span> Analytics</Link>
          <Link href={`/dashboard/stores/${storeId}`}><span>⚙</span> Settings</Link>
        </nav>
        <div className="theme-sidebar-help"><b>Ask Luxolo</b><p>Need help with your store? I'm here to help.</p></div>
      </aside>
      <section className="theme-studio-main">
        <header className="theme-studio-topbar"><div><span className="theme-topbar-icon">◇</span><span><b>Theme Studio (25 Themes)</b><small>Choose a unique storefront experience for your brand. Each theme has its own layout, navigation and customer journey.</small></span></div><div className="theme-topbar-plan"><b>♛ {planLabel} Plan</b><small>{allowedThemes.length === 25 ? "All 25 themes unlocked" : `${allowedThemes.length} themes unlocked`}</small></div></header>
        <section className="theme-studio-content">
          <div className="theme-plan-note"><strong>{planLabel} PLAN</strong><span>{STORE_THEMES.filter((theme) => allowedThemes.includes(theme.id)).length} themes available on your plan</span></div>
          <ThemeStudio storeId={storeId} initialTheme={selectedTheme} initialAppearance={storefront.appearance ?? {}} allowedThemes={allowedThemes} advancedCustomization={plan?.advanced_theme_customization ?? false} />
        </section>
      </section>
    </main>
  );
}
