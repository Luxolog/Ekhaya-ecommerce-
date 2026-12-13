import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";

function validSignature(expected: string, supplied: string) {
  if (!/^[a-f0-9]{64}$/i.test(supplied)) return false;
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(supplied, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const secret = process.env.EKHAYA_HUB_INTEGRATION_SECRET;
  if (!secret) return NextResponse.json({ error: "Integration is not configured." }, { status: 503 });

  const timestamp = request.headers.get("x-ekhaya-timestamp") ?? "";
  const nonce = request.headers.get("x-ekhaya-nonce") ?? "";
  const supplied = request.headers.get("x-ekhaya-signature") ?? "";
  const seconds = Number(timestamp);
  const now = Math.floor(Date.now() / 1000);
  if (!/^\d{10}$/.test(timestamp) || !Number.isSafeInteger(seconds) || Math.abs(now - seconds) > 300 ||
      !uuid.test(nonce)) {
    return NextResponse.json({ error: "Invalid or expired integration signature." }, { status: 401 });
  }

  const rawBody = await request.text();
  if (rawBody.length > 16000) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  const pathname = new URL(request.url).pathname;
  const digest = createHash("sha256").update(rawBody).digest("hex");
  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${nonce}.POST.${pathname}.${digest}`)
    .digest("hex");
  if (!validSignature(expected, supplied)) return NextResponse.json({ error: "Invalid integration signature." }, { status: 401 });

  let input: Record<string, unknown>;
  try { input = JSON.parse(rawBody) as Record<string, unknown>; }
  catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }

  const sourceProspectId = clean(input.sourceProspectId, 80);
  const sourceOwnerUserId = clean(input.sourceOwnerUserId, 80);
  const requestId = clean(input.requestId, 36);
  const merchantName = clean(input.merchantName, 180);
  const businessName = clean(input.businessName, 180);
  const merchantEmail = clean(input.merchantEmail, 254).toLowerCase() || null;
  const businessWebsite = clean(input.businessWebsite, 1000) || null;
  const businessPhone = clean(input.businessPhone, 40) || null;
  const businessDescription = clean(input.businessDescription, 2000) || null;
  if (!sourceProspectId || !sourceOwnerUserId || !uuid.test(requestId) || !merchantName || !businessName ||
      (merchantEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(merchantEmail))) {
    return NextResponse.json({ error: "Required prospect conversion fields are invalid." }, { status: 400 });
  }
  if (businessWebsite) {
    try {
      const url = new URL(businessWebsite.includes("://") ? businessWebsite : "https://" + businessWebsite);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error();
    } catch { return NextResponse.json({ error: "Business website must be a valid public HTTP(S) URL." }, { status: 400 }); }
  }

  const admin = createAdminClient();
  const { error: nonceError } = await admin.from("owner_integration_nonces").insert({
    nonce, integration_name: "ekhaya-owner-portal", expires_at: new Date((seconds + 600) * 1000).toISOString(),
  });
  if (nonceError) return NextResponse.json({ error: "Integration request was already used or could not be verified." }, { status: 409 });

  const { data: existing, error: lookupError } = await admin.from("elevate_prospect_conversions")
    .select("id,request_id,status,matched_auth_user_id,provisioned_store_id")
    .eq("source_system", "ekhaya-elevate")
    .eq("source_prospect_id", sourceProspectId)
    .maybeSingle();
  if (lookupError) return NextResponse.json({ error: "Unable to check conversion status." }, { status: 500 });
  if (existing) return NextResponse.json({ success: true, idempotent: true, conversion: existing });

  const { data: matchedUser } = merchantEmail
    ? await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
    : { data: { users: [] } };
  const identity = matchedUser?.users?.find(user => user.email?.toLowerCase() === merchantEmail) ?? null;
  const { data, error } = await admin.from("elevate_prospect_conversions").insert({
    source_system: "ekhaya-elevate",
    source_prospect_id: sourceProspectId,
    source_owner_user_id: sourceOwnerUserId,
    request_id: requestId,
    merchant_email: merchantEmail,
    merchant_name: merchantName,
    business_name: businessName,
    business_website: businessWebsite,
    business_phone: businessPhone,
    business_description: businessDescription,
    status: identity ? "identity_matched" : "awaiting_signup",
    matched_auth_user_id: identity?.id ?? null,
    metadata: { source: "owner_portal", emailConfirmed: Boolean(identity?.email_confirmed_at) },
  }).select("id,request_id,status,matched_auth_user_id,provisioned_store_id").single();
  if (error) {
    if (error.code === "23505") {
      const { data: raced } = await admin.from("elevate_prospect_conversions")
        .select("id,request_id,status,matched_auth_user_id,provisioned_store_id")
        .eq("source_system", "ekhaya-elevate").eq("source_prospect_id", sourceProspectId).maybeSingle();
      if (raced) return NextResponse.json({ success: true, idempotent: true, conversion: raced });
    }
    return NextResponse.json({ error: "Unable to record the prospect conversion." }, { status: 500 });
  }

  return NextResponse.json({ success: true, conversion: data, nextStep: identity ? "verify_subscription_and_store_entitlement" : "merchant_signup_and_email_verification" }, { status: 201 });
}
