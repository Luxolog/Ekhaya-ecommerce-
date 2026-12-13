"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function updateAccount(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("new_password") ?? "");
  const passwordConfirm = String(formData.get("confirm_password") ?? "");
  if (fullName.length > 120 || phone.length > 40) throw new Error("Name or phone number is too long.");
  if (username && !/^[a-z0-9][a-z0-9._-]{2,29}$/.test(username)) {
    throw new Error("Username must be 3–30 characters and use lowercase letters, numbers, dots, underscores or hyphens.");
  }
  if (password || passwordConfirm) {
    if (password.length < 10 || password.length > 128) throw new Error("Your new password must be at least 10 characters.");
    if (password !== passwordConfirm) throw new Error("The new passwords do not match.");
  }

  const admin = createAdminClient();
  const { error: profileError } = await admin.from("profiles")
    .update({ full_name: fullName || null, phone: phone || null, username: username || null })
    .eq("id", user.id);
  if (profileError) {
    if (profileError.code === "23505") throw new Error("That username is already in use. Choose another one.");
    throw new Error("Unable to update your account details.");
  }

  if (password) {
    const { error: passwordError } = await supabase.auth.updateUser({ password });
    if (passwordError) throw new Error("Your username was saved, but the password could not be changed. Please try again.");
  }
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/account");
  redirect("/dashboard/account?updated=1");
}
