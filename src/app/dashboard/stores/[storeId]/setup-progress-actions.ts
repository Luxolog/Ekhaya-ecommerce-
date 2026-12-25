"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_SETUP_STEPS = ["profile", "branding", "products", "design", "checkout", "shipping", "seo", "domain"] as const;
type SetupStep = (typeof ALLOWED_SETUP_STEPS)[number];

export async function saveStoreSetupStep(storeId: string, step: SetupStep, complete: boolean) {
  if (!storeId || !ALLOWED_SETUP_STEPS.includes(step)) return { ok: false, message: "Invalid setup step." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Please sign in again to save your progress." };

  const { data: owned } = await supabase.from("stores").select("id").eq("id", storeId).eq("owner_user_id", user.id).maybeSingle();
  if (!owned) return { ok: false, message: "Only the store owner can update the setup checklist." };

  // Persist setup checklist in the existing tenant-owned stores.settings JSONB column.
  // This avoids requiring a new paid database branch or an unapplied schema migration.
  const { data: store, error: storeReadError } = await supabase.from("stores")
    .select("settings").eq("id", storeId).eq("owner_user_id", user.id).maybeSingle();
  if (storeReadError || !store) return { ok: false, message: "Store settings could not be loaded. Please retry." };

  const currentSettings = (store.settings && typeof store.settings === "object" && !Array.isArray(store.settings))
    ? store.settings as Record<string, unknown>
    : {};
  const currentProgress = currentSettings.merchant_setup_progress;
  const steps = {
    ...(currentProgress && typeof currentProgress === "object" && !Array.isArray(currentProgress)
      ? currentProgress as Record<string, boolean>
      : {}),
    [step]: complete,
  };
  const { error: saveError } = await supabase.from("stores").update({
    settings: { ...currentSettings, merchant_setup_progress: steps },
  }).eq("id", storeId).eq("owner_user_id", user.id);
  if (saveError) return { ok: false, message: "Your progress could not be saved. Please retry." };

  revalidatePath(`/dashboard/stores/${storeId}`);
  return { ok: true, message: "Progress saved." };
}
