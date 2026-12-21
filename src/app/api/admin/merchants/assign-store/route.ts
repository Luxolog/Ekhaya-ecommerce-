import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isPlatformAdmin(email: string | undefined) {
  const configured = (process.env.EKHAYA_PLATFORM_ADMIN_EMAILS ?? "")
    .split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
  return Boolean(email && configured.includes(email.trim().toLowerCase()));
}

/**
 * Platform-owner-only workflow for custom-built stores:
 * send the merchant a Supabase password setup invitation and grant owner access
 * to the selected existing store. Never accepts a client-supplied role or password.
 */
export async function POST(request: Request) {
  const auth = await createClient();
  const { data: authData, error: authError } = await auth.auth.getUser();
  if (authError || !authData.user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (!isPlatformAdmin(authData.user.email)) return NextResponse.json({ error: "Platform owner access required." }, { status: 403 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const storeId = typeof input.storeId === "string" ? input.storeId.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const merchantName = typeof input.merchantName === "string" ? input.merchantName.trim().slice(0, 120) : "";
  if (!uuid.test(storeId)) return NextResponse.json({ error: "Choose a valid existing store." }, { status: 400 });
  if (!emailPattern.test(email) || email.length > 254) return NextResponse.json({ error: "Enter a valid merchant email." }, { status: 400 });
  if (!merchantName) return NextResponse.json({ error: "Merchant name is required." }, { status: 400 });

  const admin = createAdminClient();
  const { data: store, error: storeError } = await admin.from("stores")
    .select("id,name,slug,owner_user_id,status").eq("id", storeId).maybeSingle();
  if (storeError) return NextResponse.json({ error: "Could not load store." }, { status: 500 });
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });

  // Reuse a verified existing account by email; otherwise send a password-setup invitation.
  let user: { id: string; email?: string; emailConfirmed: boolean } | null = null;
  let invitedNow = false;
  for (let page = 1; page <= 100; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return NextResponse.json({ error: "Unable to check merchant account." }, { status: 500 });
    const match = data.users.find((candidate) => candidate.email?.trim().toLowerCase() === email);
    if (match) { user = { id: match.id, email: match.email ?? email, emailConfirmed: Boolean(match.email_confirmed_at) }; break; }
    if (data.users.length < 1000) break;
  }

  if (user && !user.emailConfirmed) {
    return NextResponse.json({
      error: "An account already exists for this email but is not verified. Ask the merchant to complete their existing email verification, then retry. No store access was assigned.",
    }, { status: 409 });
  }

  if (!user) {
    const origin = new URL(request.url).origin;
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { full_name: merchantName, account_type: "custom_merchant" },
      redirectTo: `${origin}/auth/callback?next=/dashboard`,
    });
    if (error || !data.user) return NextResponse.json({ error: error?.message ?? "Invitation could not be sent." }, { status: 400 });
    user = { id: data.user.id, email: data.user.email ?? email, emailConfirmed: Boolean(data.user.email_confirmed_at) };\n    invitedNow = true;
  }

  const { error: membershipError } = await admin.from("store_members")
    .upsert({ store_id: store.id, user_id: user.id, role: "owner" }, { onConflict: "store_id,user_id" });
  if (membershipError) return NextResponse.json({ error: "Account was invited, but store access could not be assigned. Contact platform support before retrying." }, { status: 500 });

  await admin.from("audit_logs").insert({
    store_id: store.id,
    actor_user_id: authData.user.id,
    action: "merchant.custom_access_assigned",
    resource_type: "store_members",
    resource_id: user.id,
    metadata: { merchantEmail: email, merchantName, accessRole: "owner", invited: invitedNow },
  });

  return NextResponse.json({ success: true, merchantEmail: email, storeName: store.name, storeSlug: store.slug, userId: user.id, message: "Merchant account linked to the selected store." });
}
