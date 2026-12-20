import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const supabase = (await createClient()) as any;
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Customer ID is invalid." }, { status: 400 });
  let body: { phone?: unknown; billing_address?: unknown; notes?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  const phone = typeof body.phone === "string" ? body.phone.trim().slice(0,40) : "";
  const billing_address = typeof body.billing_address === "string" ? body.billing_address.trim().slice(0,500) : "";
  const notes = typeof body.notes === "string" ? body.notes.trim().slice(0,2000) : "";
  const { data, error } = await supabase.from("elevate_customers").update({ phone,billing_address,notes,updated_at:new Date().toISOString() }).eq("id",id).eq("owner_user_id",auth.user.id).select("id").maybeSingle();
  if (error) return NextResponse.json({ error: "Customer details could not be saved." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Customer not found or access denied." }, { status: 404 });
  return NextResponse.json({ success:true });
}
