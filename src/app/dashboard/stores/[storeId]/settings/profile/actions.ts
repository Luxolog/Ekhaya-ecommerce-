"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function saveStoreProfile(storeId: string, formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Please sign in to update your store.");

  const { data: store } = await supabase
    .from("stores")
    .select("id,owner_user_id")
    .eq("id", storeId)
    .maybeSingle();

  if (!store || store.owner_user_id !== user.id) {
    throw new Error("Only the store owner can update these business details.");
  }

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const supportEmail = String(formData.get("support_email") ?? "").trim();
  const supportPhone = String(formData.get("support_phone") ?? "").trim();
  const logoUrl = String(formData.get("logo_url") ?? "").trim();

  if (name.length < 2 || name.length > 80) throw new Error("Store name must be between 2 and 80 characters.");
  if (description.length > 500) throw new Error("Store description must be 500 characters or fewer.");
  if (supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) throw new Error("Enter a valid support email address.");
  if (supportPhone.length > 30) throw new Error("Phone number is too long.");
  if (logoUrl) {
    try {
      const url = new URL(logoUrl);
      if (url.protocol !== "https:") throw new Error();
    } catch {
      throw new Error("Logo URL must be a valid HTTPS image URL.");
    }
  }

  const { error } = await supabase.from("stores").update({
    name,
    description: description || null,
    support_email: supportEmail || null,
    support_phone: supportPhone || null,
    logo_url: logoUrl || null,
  }).eq("id", storeId).eq("owner_user_id", user.id);

  if (error) throw new Error("Could not save your store profile. Please try again.");
  revalidatePath(`/dashboard/stores/${storeId}`);
  revalidatePath(`/dashboard/stores/${storeId}/settings/profile`);
  revalidatePath(`/s`);
}
