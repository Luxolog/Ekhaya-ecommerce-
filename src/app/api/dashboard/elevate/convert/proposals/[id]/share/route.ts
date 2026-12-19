import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const supabase = (await createClient()) as any;
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) return NextResponse.json({ error: "Please sign in to share a proposal." }, { status: 401 });
  const { id } = await context.params;
  const { data: proposal, error: proposalError } = await supabase.from("elevate_proposals").select("id,status,public_token").eq("id", id).eq("owner_user_id", auth.user.id).maybeSingle();
  if (proposalError || !proposal) return NextResponse.json({ error: "Proposal not found or access denied." }, { status: 404 });
  if (proposal.status === "accepted" || proposal.status === "declined") return NextResponse.json({ error: "This proposal already has a final decision. Create a new version if it needs to be sent again." }, { status: 409 });
  const admin = createAdminClient() as any;
  const { data: updated, error } = await admin.from("elevate_proposals").update({ status: "sent", updated_at: new Date().toISOString() }).eq("id", id).eq("owner_user_id", auth.user.id).select("public_token").single();
  if (error || !updated) return NextResponse.json({ error: "Could not publish the proposal link. Please try again." }, { status: 500 });
  const base = process.env.NEXT_PUBLIC_APP_URL || new URL(_request.url).origin;
  return NextResponse.json({ url: new URL("/proposal/" + updated.public_token, base).toString() });
}
