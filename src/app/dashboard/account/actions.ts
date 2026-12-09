"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function updateAccount(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  if (fullName.length > 120 || phone.length > 40) throw new Error("Name or phone number is too long.");

  const { error } = await supabase.from("profiles").update({ full_name: fullName || null, phone: phone || null }).eq("id", user.id);
  if (error) throw new Error("Unable to update account details.");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/account");
  redirect("/dashboard/account?updated=1");
}
