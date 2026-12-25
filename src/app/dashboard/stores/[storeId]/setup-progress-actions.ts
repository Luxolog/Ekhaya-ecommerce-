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

  const [{ data: owned }, { data: membership }] = await Promise.all([
    supabase.from("stores").select("id").eq("id", storeId).eq("owner_user_id", user.id).maybeSingle(),
    supabase.from("store_members").select("store_id").eq("store_id", storeId).eq("user_id", user.id).maybeSingle(),
  ]);
  if (!owned && !membership) return { ok: false, message: "You do not have access to this store." };

  // Table is introduced by 20261225090000_store_setup_progress.sql.
  // Use a narrow cast until the generated Supabase Database types are regenerated.
  const progressTable = supabase.from("store_setup_progress" as never) as unknown as {
    select: (...args: unknown[]) => unknown;
    upsert: (value: { store_id: string; user_id: string; steps: Record<string, boolean>; updated_at: string }, options: { onConflict: string }) => Promise<{ error: { message: string } | null }>;
  };
  const { data: existing, error: readError } = await supabase
    .from("store_setup_progress" as never)
    .select("steps")
    .eq("store_id", storeId)
    .maybeSingle() as unknown as { data: { steps?: Record<string, boolean> } | null; error: { message: string } | null };
  if (readError) return { ok: false, message: "Progress table is not ready. Apply the pending database migration first." };

  const steps = { ...(existing?.steps ?? {}), [step]: complete };
  const { error } = await progressTable.upsert({
    store_id: storeId,
    user_id: user.id,
    steps,
    updated_at: new Date().toISOString(),
  }, { onConflict: "store_id" });
  if (error) return { ok: false, message: "Your progress could not be saved. Please retry." };

  revalidatePath(`/dashboard/stores/${storeId}`);
  return { ok: true, message: "Progress saved." };
}
