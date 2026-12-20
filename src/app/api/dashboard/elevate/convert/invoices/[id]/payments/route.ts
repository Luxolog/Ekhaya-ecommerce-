import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const supabase = (await createClient()) as any;
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Invoice ID is invalid." }, { status: 400 });

  let body: { amount?: unknown; payment_date?: unknown; reference?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount <= 0 || Math.round(amount * 100) !== amount * 100)
    return NextResponse.json({ error: "Enter a valid payment amount with up to two decimal places." }, { status: 400 });
  const paymentDate = typeof body.payment_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.payment_date) ? body.payment_date : null;
  const reference = typeof body.reference === "string" ? body.reference.trim().slice(0,120) : "";

  const admin = createAdminClient() as any;
  const { data, error } = await admin.rpc("register_elevate_invoice_payment", {
    target_invoice_id: id,
    requesting_owner_id: auth.user.id,
    payment_amount: amount,
    payment_date_value: paymentDate,
    payment_reference: reference,
  });
  if (error) {
    const message = error.message || "Payment could not be recorded.";
    const status = /not found|access denied/i.test(message) ? 404 : /exceeds|cancelled|greater than zero/i.test(message) ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
  return NextResponse.json({ success: true, payment: data?.[0] ?? null });
}
