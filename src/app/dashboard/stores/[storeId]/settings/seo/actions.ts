"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function saveStoreSeo(storeId: string, formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: store }, { data: member }] = await Promise.all([
    supabase.from("stores").select("id,slug,owner_user_id,settings").eq("id", storeId).maybeSingle(),
    supabase.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle(),
  ]);
  if (!store || (store.owner_user_id !== user.id && !["owner", "admin", "manager"].includes(member?.role ?? ""))) {
    redirect("/dashboard");
  }

  const title = String(formData.get("seo_title") ?? "").trim().slice(0, 70);
  const description = String(formData.get("seo_description") ?? "").trim().slice(0, 160);
  const keywords = String(formData.get("seo_keywords") ?? "").trim().slice(0, 500);
  const image = String(formData.get("seo_image") ?? "").trim().slice(0, 1000);
  const noIndex = formData.get("seo_noindex") === "on";
  if (image && !/^https:\/\//i.test(image)) {
    redirect(`/dashboard/stores/${storeId}/settings/seo?error=image`);
  }

  const currentSettings = store.settings && typeof store.settings === "object" && !Array.isArray(store.settings)
    ? store.settings as Record<string, unknown>
    : {};
  const currentSeo = currentSettings.seo && typeof currentSettings.seo === "object" && !Array.isArray(currentSettings.seo)
    ? currentSettings.seo as Record<string, unknown>
    : {};
  const nextSettings = {
    ...currentSettings,
    seo: {
      ...currentSeo,
      title,
      description,
      keywords,
      social_image_url: image,
      noindex: noIndex,
      updated_at: new Date().toISOString(),
    },
  };
  const { error } = await supabase.from("stores").update({ settings: nextSettings }).eq("id", storeId);
  if (error) redirect(`/dashboard/stores/${storeId}/settings/seo?error=save`);
  revalidatePath(`/s/${store.slug}`);
  revalidatePath(`/dashboard/stores/${storeId}/settings/seo`);
  redirect(`/dashboard/stores/${storeId}/settings/seo?saved=1`);
}
