"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function saveStoreContactDetails(storeId: string, formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Please sign in to manage this store.");
  const [{ data: store }, { data: member }] = await Promise.all([
    supabase.from("stores").select("id,owner_user_id,storefront_appearance").eq("id", storeId).maybeSingle(),
    supabase.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle(),
  ]);
  if (!store || (store.owner_user_id !== user.id && !["owner", "admin", "manager"].includes(member?.role ?? ""))) {
    throw new Error("You do not have permission to manage this store.");
  }
  const email = String(formData.get("email") ?? "").trim().slice(0, 254);
  const phone = String(formData.get("phone") ?? "").trim().slice(0, 40);
  const whatsapp = String(formData.get("whatsapp") ?? "").trim().slice(0, 40);
  const address = String(formData.get("address") ?? "").trim().slice(0, 300);
  const website = String(formData.get("website") ?? "").trim().slice(0, 300);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid business email.");
  if (website) {
    const url = new URL(website);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Website must start with https:// or http://.");
  }
  const appearance = store.storefront_appearance && typeof store.storefront_appearance === "object" && !Array.isArray(store.storefront_appearance)
    ? store.storefront_appearance as Record<string, unknown> : {};
  const contact = { email, phone, whatsapp, address, website };
  const { error } = await supabase.from("stores").update({ storefront_appearance: { ...appearance, contact } }).eq("id", storeId);
  if (error) throw new Error("Could not save your contact details. " + error.message);
  revalidatePath(`/dashboard/stores/${storeId}/settings/contact`);
  revalidatePath(`/dashboard/stores/${storeId}`);
  revalidatePath("/s");
}
