import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(token)) return NextResponse.json({ error: "Proposal link is invalid." }, { status: 404 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Please submit a valid response." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Please submit a valid response." }, { status: 400 });
  const payload = body as { decision?: unknown; message?: unknown };
  const decision = typeof payload.decision === "string" ? payload.decision : undefined;
  const message = typeof payload.message === "string" ? payload.message.trim().slice(0, 2000) : "";
  if (!["accepted", "declined", "changes_requested"].includes(decision ?? "")) return NextResponse.json({ error: "Choose accept, decline, or request changes." }, { status: 400 });
  if (decision === "changes_requested" && !message) return NextResponse.json({ error: "Please explain what changes you would like." }, { status: 400 });

  const admin = createAdminClient();
  const { data: proposal, error: lookupError } = await admin.from("elevate_proposals").select("id,status,valid_until").eq("public_token", token).maybeSingle();
  if (lookupError || !proposal) return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
  if (proposal.status !== "sent") return NextResponse.json({ error: "This proposal is not currently open for a client response. The business must share it again before you can respond." }, { status: 409 });
  if (proposal.valid_until && proposal.valid_until < new Date().toISOString().slice(0, 10)) return NextResponse.json({ error: "This proposal has expired. Please contact the business for an updated offer." }, { status: 410 });

  // Use the status condition as an atomic guard, then verify a row was actually updated.
  const { data: updated, error } = await admin.from("elevate_proposals").update({
    status: decision, response_message: message, responded_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  }).eq("id", proposal.id).eq("public_token", token).eq("status", "sent").select("id").maybeSingle();
  if (error) return NextResponse.json({ error: "Your response could not be saved. Please contact the business directly." }, { status: 500 });
  if (!updated) return NextResponse.json({ error: "This proposal has already received a response. Please contact the business if you need to change it." }, { status: 409 });
  return NextResponse.json({ success: true, decision });
}
