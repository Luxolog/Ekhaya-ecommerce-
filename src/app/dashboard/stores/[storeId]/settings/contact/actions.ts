"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function saveStoreLogo(storeId: string, formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Please sign in to manage this store.");

  const [{ data: store }, { data: member }] = await Promise.all([
    supabase.from("stores").select("id,owner_user_id,logo_url").eq("id", storeId).maybeSingle(),
    supabase.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle(),
  ]);
  if (!store || (store.owner_user_id !== user.id && !["owner", "admin", "manager"].includes(member?.role ?? ""))) {
    throw new Error("You do not have permission to manage this store.");
  }

  if (formData.get("remove_logo") === "1") {
    const { error } = await supabase.from("stores").update({ logo_url: null }).eq("id", storeId);
    if (error) throw new Error("Could not remove the store logo. " + error.message);
    revalidatePath(`/dashboard/stores/${storeId}`);
    revalidatePath(`/dashboard/stores/${storeId}/settings/contact`);
    revalidatePath(`/s`);
    redirect(`/dashboard/stores/${storeId}/settings/contact?logo=removed`);
  }

  const file = formData.get("logo");
  if (!file || typeof file === "string" || file.size === 0) {
    throw new Error("Choose a logo image before saving.");
  }
  const allowedTypes: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/avif": "avif",
  };
  const extension = allowedTypes[file.type];
  if (!extension) throw new Error("Use a JPG, PNG, WebP or AVIF logo.");
  if (file.size > 3 * 1024 * 1024) throw new Error("Your logo must be 3 MB or smaller.");

  const path = `${storeId}/brand/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage.from("store-assets").upload(path, file, {
    cacheControl: "31536000",
    upsert: false,
    contentType: file.type,
  });
  if (uploadError) throw new Error("Could not upload your logo. " + uploadError.message);

  const logoUrl = supabase.storage.from("store-assets").getPublicUrl(path).data.publicUrl;
  const { error: updateError } = await supabase.from("stores").update({ logo_url: logoUrl }).eq("id", storeId);
  if (updateError) {
    await supabase.storage.from("store-assets").remove([path]);
    throw new Error("Your logo uploaded, but the store could not be updated. " + updateError.message);
  }

  revalidatePath(`/dashboard/stores/${storeId}`);
  revalidatePath(`/dashboard/stores/${storeId}/settings/contact`);
  revalidatePath(`/s`);
  redirect(`/dashboard/stores/${storeId}/settings/contact?logo=updated`);
}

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
