import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ThemeStudio from "./theme-studio";
import { createClient } from "@/lib/supabase/server";
import type { ThemeId } from "@/lib/store-themes";
import { IMPLEMENTED_THEME_IDS } from "@/lib/implemented-storefront-themes";

type Settings = { storefront?: { themeId?: string; appearance?: { accent?: string; background?: string; text?: string; headline?: string } } };

export default async function StoreDesignPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: store }, { data: member }] = await Promise.all([
    supabase.from("stores").select("id,name,owner_user_id,settings").eq("id", storeId).maybeSingle(),
    supabase.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle(),
  ]);
  if (!store || (store.owner_user_id !== user.id && !["owner", "admin", "manager"].includes(member?.role ?? ""))) notFound();

  const { data: subscription } = await supabase.from("store_subscriptions").select("plan_code,status").eq("user_id", store.owner_user_id).in("status", ["active", "trialing"]).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const { data: plan } = subscription
    ? await supabase.from("plans").select("theme_access,advanced_theme_customization,name").eq("code", subscription.plan_code).maybeSingle()
    : { data: null };

  const settings = (store.settings && typeof store.settings === "object" && !Array.isArray(store.settings) ? store.settings : {}) as Settings;
  const storefront = settings.storefront ?? {};
  const planCode = subscription?.plan_code?.toLowerCase() ?? "";
  const allowedThemes = (planCode === "scale" ? [...IMPLEMENTED_THEME_IDS] : (plan?.theme_access ?? ["minimal", "retail"])) as ThemeId[];
  const selectedTheme = allowedThemes.includes(storefront.themeId as ThemeId) ? storefront.themeId as ThemeId : allowedThemes[0] ?? "minimal";
  const planLabel = (plan as { name?: string } | null)?.name?.toUpperCase() ?? subscription?.plan_code?.toUpperCase() ?? "FREE";

  return <main className="dashboard-shell">
    <header className="dashboard-header">
      <Link className="brand" href="/">ekhaya<span className="brand-light"> digital</span></Link>
      <Link className="signout-button" href={`/dashboard/stores/${storeId}`}>← Store overview</Link>
    </header>
    <section className="dashboard-content">
      <div className="eyebrow">{store.name.toUpperCase()} / STORE DESIGN</div>
      <h1>Design my store</h1>
      <p className="dashboard-lead">Choose a storefront style, add your brand and customise your welcome message—all in one place.</p>\n      <p><Link href={`/dashboard/stores/${storeId}/navigation`}>Edit storefront navigation menus →</Link></p>
      <div className="field-hint" style={{ margin: "14px 0 22px" }}>{planLabel} plan · {allowedThemes.length} designs available</div>
      <ThemeStudio storeId={storeId} initialTheme={selectedTheme} initialAppearance={storefront.appearance ?? {}} allowedThemes={allowedThemes} advancedCustomization={plan?.advanced_theme_customization ?? false} />
    </section>
  </main>;
}
