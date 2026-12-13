"use server";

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
    p_description: description || null,
    p_support_email: supportEmail || null,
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

export async function inviteDemoMerchantAction(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const storeId = String(formData.get("store_id") ?? "");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const fullName = String(formData.get("full_name") ?? "").trim();

  if (!storeId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fail("Enter a valid merchant email address.");
  }

  // This RPC is restricted to the platform owner's allow-listed account.
  const { data: demos, error: accessError } = await supabase.rpc("list_demo_stores");
  if (accessError) fail("You are not authorised to invite demo-store merchants.");
  const demo = (demos ?? []).find((item: { store_id: string }) => item.store_id === storeId);
  if (!demo) fail("Demo store not found or access denied.");

  const admin = createAdminClient();
  const { data: invitation, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName },
  });
  if (inviteError || !invitation.user) {
    fail(inviteError?.message ?? "Could not create the merchant invitation.");
  }

  const merchantId = invitation.user.id;
  const { error: ownerError } = await admin
    .from("stores")
    .update({ owner_user_id: merchantId })
    .eq("id", storeId);
  if (ownerError) fail("Invitation sent, but store ownership could not be assigned. Contact platform support before sending another invite.");

  const { error: membershipError } = await admin
    .from("store_members")
    .upsert({ store_id: storeId, user_id: user.id, role: "admin", invited_by: user.id }, { onConflict: "store_id,user_id" });
  if (membershipError) fail("Merchant invited and ownership assigned, but owner administration access needs repair.");

  const { error: registryError } = await admin
    .from("demo_store_registry")
    .update({ demo_user_id: merchantId, updated_at: new Date().toISOString() })
    .eq("store_id", storeId);
  if (registryError) fail("Merchant invited and ownership assigned, but the demo registry could not be updated.");

  const { data: existingPlan } = await admin
    .from("store_subscriptions")
    .select("id")
    .eq("user_id", merchantId)
    .in("status", ["active", "trialing"])
    .limit(1)
    .maybeSingle();
  if (!existingPlan) {
    const { error: planError } = await admin.from("store_subscriptions").insert({
      user_id: merchantId,
      plan_code: "free",
      status: "active",
      billing_provider: "manual",
    });
    if (planError) fail("Merchant invited and assigned, but the free plan could not be activated.");
  }

  revalidatePath("/dashboard/demo-stores");
  revalidatePath("/dashboard");
  redirect("/dashboard/demo-stores?success=" + encodeURIComponent("Invitation sent. The merchant owns the store after accepting the email invitation."));
}
