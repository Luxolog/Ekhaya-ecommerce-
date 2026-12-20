import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const supabase = (await createClient()) as any;
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) return NextResponse.json({ error: "Please sign in to convert a proposal." }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Proposal ID is invalid." }, { status: 400 });

  const admin = createAdminClient() as any;
  const { data, error } = await admin.rpc("convert_accepted_elevate_proposal", {
    target_proposal_id: id,
    requesting_owner_id: auth.user.id,
  });
  if (error) {
    const message = String(error.message || "");
    const status = message.includes("Only accepted") ? 409 : message.includes("not found") || message.includes("ownership") ? 404 : 500;
    return NextResponse.json({ error: status === 409 ? "Only an accepted proposal can be converted to an invoice." : status === 404 ? "Proposal not found or business access denied." : "Invoice conversion failed. Apply the Elevate invoice migration and try again." }, { status });
  }
  const result = Array.isArray(data) ? data[0] : data;
  if (!result?.invoice_id || !result?.sale_id) return NextResponse.json({ error: "Conversion did not return an invoice and sales record." }, { status: 500 });
  return NextResponse.json({ success: true, invoice_id: result.invoice_id, invoice_number: result.invoice_number, sale_id: result.sale_id });
}
