"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function createDemoStoreAction(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();
  const description = String(formData.get("description") ?? "").trim();
  const supportEmail = String(formData.get("support_email") ?? "").trim();

  const { data, error } = await supabase.rpc("create_demo_store", {
    p_name: name,
    p_slug: slug,
    p_description: description || null,
    p_support_email: supportEmail || null,
  });
  if (error) redirect("/dashboard/demo-stores?error=" + encodeURIComponent(error.message));
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/demo-stores");
  const store = Array.isArray(data) ? data[0] : data;
  redirect("/dashboard/stores/" + store.id);
}

export async function setDemoStoreStatusAction(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const storeId = String(formData.get("store_id") ?? "");
  const status = String(formData.get("status") ?? "");
  const { error } = await supabase.rpc("set_demo_store_status", {
    p_store_id: storeId,
    p_status: status,
  });
  if (error) redirect("/dashboard/demo-stores?error=" + encodeURIComponent(error.message));
  revalidatePath("/dashboard/demo-stores");
  revalidatePath("/dashboard");
}
