"use server";

import { createHash, randomBytes } from "node:crypto";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

function fail(message: string): never {
  redirect("/dashboard/demo-stores?error=" + encodeURIComponent(message));
}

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
    p_description: description || undefined,
    p_support_email: supportEmail || undefined,
  });
  if (error) fail(error.message);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/demo-stores");
  const store = data as { id: string } | null;
  if (!store?.id) fail("The demo store was created but its identifier was not returned.");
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
  if (error) fail(error.message);
  revalidatePath("/dashboard/demo-stores");
  revalidatePath("/dashboard");
}

export async function createDemoUsernameAction(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const storeId = String(formData.get("store_id") ?? "");
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const temporaryPassword = String(formData.get("temporary_password") ?? "");
  if (!storeId || !/^[a-z0-9][a-z0-9._-]{2,29}$/.test(username)) {
    fail("Use a username with 3-30 letters, numbers, dots, underscores or hyphens.");
  }
  if (temporaryPassword.length < 12 || temporaryPassword.length > 128) {
    fail("Temporary passwords must be at least 12 characters.");
  }

  const { data: demos, error: accessError } = await supabase.rpc("list_demo_stores");
  if (accessError) fail("You are not authorised to create demo accounts.");
  const demo = (demos ?? []).find((item: { store_id: string; demo_user_id: string | null; demo_status: string }) =>
    item.store_id === storeId && item.demo_user_id === null && item.demo_status === "active");
  if (!demo) fail("This demo store already has an account or is unavailable.");

  const admin = createAdminClient();
  const authEmail = `demo-${crypto.randomUUID()}@demo.ekhaya.invalid`;
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: authEmail,
    password: temporaryPassword,
    email_confirm: true,
    user_metadata: { account_type: "demo_merchant" },
    app_metadata: { account_type: "demo_merchant" },
  });
  if (createError || !created.user) fail(createError?.message ?? "Could not create the demo login.");

  const { error: registerError } = await admin.rpc("register_demo_username", {
    p_store_id: storeId,
    p_user_id: created.user.id,
    p_username: username,
    p_auth_email: authEmail,
    p_created_by: user.id,
  });
  if (registerError) {
    await admin.auth.admin.deleteUser(created.user.id);
    fail(registerError.message.includes("duplicate") ? "That username is already in use." : registerError.message);
  }

  revalidatePath("/dashboard/demo-stores");
  revalidatePath("/dashboard");
  redirect("/dashboard/demo-stores?success=" + encodeURIComponent(
    `Demo login created for @${username}. Give the username and temporary password directly to the prospective merchant. They must claim the store and verify their own email before ownership transfers.`
  ));
}

export async function createDemoPreviewAction(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const storeId = String(formData.get("store_id") ?? "");
  const { data: demos, error } = await supabase.rpc("list_demo_stores");
  if (error || !(demos ?? []).some((item: { store_id: string; demo_status: string }) => item.store_id === storeId && item.demo_status === "active")) {
    fail("You are not authorised to create a preview for this store.");
  }
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const admin = createAdminClient();
  const { error: tokenError } = await admin.rpc("create_demo_preview_token", {
    p_token_hash: tokenHash,
    p_store_id: storeId,
    p_created_by: user.id,
    p_expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  });
  if (tokenError) fail(tokenError.message);
  redirect("/dashboard/stores/" + storeId + "?preview=" + encodeURIComponent(token));
}


export async function revokeDemoPreviewAction(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const storeId = String(formData.get("store_id") ?? "");
  const { data: demos, error } = await supabase.rpc("list_demo_stores");
  if (error || !(demos ?? []).some((item: { store_id: string; demo_status: string }) =>
    item.store_id === storeId && item.demo_status === "active")) {
    fail("You are not authorised to revoke previews for this demo store.");
  }

  const admin = createAdminClient();
  const { error: revokeError } = await admin.rpc("revoke_demo_preview_tokens", {
    p_store_id: storeId,
    p_revoked_by: user.id,
  });
  if (revokeError) fail(revokeError.message);
  revalidatePath("/dashboard/stores/" + storeId);
  redirect("/dashboard/stores/" + storeId + "?notice=" + encodeURIComponent("All active private preview links for this demo store have been revoked."));
}
