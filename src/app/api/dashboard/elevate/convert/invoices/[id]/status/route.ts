import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const allowedStatuses = new Set(["issued", "partially_paid", "paid", "overdue", "cancelled"]);

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const supabase = (await createClient()) as any;
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Invoice ID is invalid." }, { status: 400 });

  let body: { status?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  if (!body.status || !allowedStatuses.has(body.status)) return NextResponse.json({ error: "Choose a valid invoice status." }, { status: 400 });

  const admin = createAdminClient() as any;
  const { data: invoice, error: lookupError } = await admin.from("elevate_invoices").select("id,owner_user_id,store_id").eq("id", id).maybeSingle();
  if (lookupError) return NextResponse.json({ error: "Could not load invoice." }, { status: 500 });
  if (!invoice || invoice.owner_user_id !== auth.user.id) return NextResponse.json({ error: "Invoice not found or access denied." }, { status: 404 });

  const { data: store, error: storeError } = await admin.from("stores").select("id").eq("id", invoice.store_id).eq("owner_user_id", auth.user.id).maybeSingle();
  if (storeError || !store) return NextResponse.json({ error: "Business ownership could not be verified." }, { status: 403 });

  const { error } = await admin.from("elevate_invoices").update({ status: body.status, updated_at: new Date().toISOString() }).eq("id", id).eq("owner_user_id", auth.user.id);
  if (error) return NextResponse.json({ error: "Invoice status could not be saved." }, { status: 500 });
  return NextResponse.json({ success: true, status: body.status });
}
