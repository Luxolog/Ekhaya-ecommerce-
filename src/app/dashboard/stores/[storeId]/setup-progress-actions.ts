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

  // Service role is not used: ownership was verified above and RLS is the final guard.
  const db = supabase as any;
  const { data: existing, error: readError } = await db.from("store_setup_progress")
    .select("steps,user_id").eq("store_id", storeId).maybeSingle();
  if (readError) return { ok: false, message: "Progress table is not ready. Apply the pending database migration first." };
  if (existing?.user_id && existing.user_id !== user.id) return { ok: false, message: "This checklist belongs to another account." };

  const steps = { ...(existing?.steps ?? {}), [step]: complete };
  const { error } = await db.from("store_setup_progress").upsert({
    store_id: storeId, user_id: user.id, steps, updated_at: new Date().toISOString(),
  }, { onConflict: "store_id" });
  if (error) return { ok: false, message: "Your progress could not be saved. Please retry." };

  revalidatePath(`/dashboard/stores/${storeId}`);
  return { ok: true, message: "Progress saved." };
}
