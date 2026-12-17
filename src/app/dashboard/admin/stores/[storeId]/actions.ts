"use server";

import { createClient } from "@/lib/supabase/server";

export type StoreSupportResult = {
  error?: string;
  store?: {
    id: string;
    name: string;
    slug: string;
    status: string;
    owner_user_id: string;
    created_at: string;
  };
};

export async function openAuditedStoreSupport(
  _previous: StoreSupportResult,
  formData: FormData,
): Promise<StoreSupportResult> {
  const storeId = String(formData.get("storeId") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim();
  if (!storeId) return { error: "Missing store identifier." };
  if (reason.length < 10 || reason.length > 500) {
    return { error: "Enter a support reason between 10 and 500 characters." };
  }

  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) return { error: "Please sign in again." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("platform_role")
    .eq("id", authData.user.id)
    .maybeSingle();
  if (profile?.platform_role !== "admin") return { error: "Platform administrator access required." };

  const { data, error } = await supabase.rpc("get_platform_admin_store_support", {
    p_store_id: storeId,
    p_reason: reason,
  });
  if (error || !data) return { error: "Support access denied or store not found. No store details were returned." };

  return { store: data as StoreSupportResult["store"] };
}
