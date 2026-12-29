import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isPlatformAdmin(email?: string | null) {
  const configured = (process.env.EKHAYA_PLATFORM_ADMIN_EMAILS ?? "").split(",").map(v => v.trim().toLowerCase()).filter(Boolean);
  return Boolean(email && configured.includes(email.trim().toLowerCase()));
}

export async function POST(request: Request) {
  const auth = await createClient();
  const { data, error } = await auth.auth.getUser();
  if (error || !data.user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (!isPlatformAdmin(data.user.email)) return NextResponse.json({ error: "Platform admin access required." }, { status: 403 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const storeId = typeof input.storeId === "string" ? input.storeId.trim() : "";
  const confirmation = typeof input.confirmationName === "string" ? input.confirmationName.trim() : "";
  if (!storeId || storeId.length > 100 || !confirmation) return NextResponse.json({ error: "Store ID and exact store-name confirmation are required." }, { status: 400 });

  const admin = createAdminClient();
  const { data: store, error: loadError } = await admin.from("stores").select("id,name,slug,status,owner_user_id").eq("id", storeId).maybeSingle();
  if (loadError) return NextResponse.json({ error: "Unable to load store." }, { status: 500 });
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });
  if (store.name !== confirmation) return NextResponse.json({ error: "Confirmation name does not match the selected store." }, { status: 400 });
  if (store.status === "archived") return NextResponse.json({ error: "This store is already archived." }, { status: 409 });

  const { error: auditError } = await admin.from("audit_logs").insert({
    store_id: store.id, actor_user_id: data.user.id, action: "platform_admin.store_archived",
    resource_type: "stores", resource_id: store.id,
    metadata: { store_name: store.name, slug: store.slug, owner_user_id: store.owner_user_id, previous_status: store.status, archive_requested: true }
  });
  if (auditError) return NextResponse.json({ error: "Audit record failed; store was not changed." }, { status: 500 });

  const { error: updateError } = await admin.from("stores").update({ status: "archived" }).eq("id", store.id);
  if (updateError) return NextResponse.json({ error: "Store could not be archived. Audit record was retained." }, { status: 500 });
  return NextResponse.json({ success: true, storeName: store.name, message: "Store archived. Merchant account and order history are retained; this is reversible and does not permanently erase records." });
}
