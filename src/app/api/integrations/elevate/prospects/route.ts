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


async function advanceConversion(admin: ReturnType<typeof createAdminClient>, conversion: {
  id: string; merchant_email: string | null; status: string; matched_auth_user_id: string | null;
  provisioned_store_id: string | null;
}) {
  if (conversion.provisioned_store_id) return { ...conversion, status: "provisioned" };

  if (!conversion.merchant_email) {
    const { data, error } = await admin.from("elevate_prospect_conversions")
      .update({ status: "awaiting_signup", failure_code: "merchant_email_required" })
      .eq("id", conversion.id).select("id,request_id,status,matched_auth_user_id,provisioned_store_id").single();
    if (error) throw error;
    return data;
  }

  const targetEmail = conversion.merchant_email.trim().toLowerCase();
  let matched: { id: string; email_confirmed_at: string | null } | null = null;
  // Supabase Auth Admin listUsers is paginated; walk until the matching account is found.
  for (let page = 1; page <= 100; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const user = data.users.find((candidate) => candidate.email?.trim().toLowerCase() === targetEmail);
    if (user) {
      matched = { id: user.id, email_confirmed_at: user.email_confirmed_at ?? null };
      break;
    }
    if (data.users.length < 1000) break;
  }

  if (!matched) {
    const { data, error } = await admin.from("elevate_prospect_conversions")
      .update({ status: "awaiting_signup", matched_auth_user_id: null, failure_code: "hub_account_not_found" })
      .eq("id", conversion.id).select("id,request_id,status,matched_auth_user_id,provisioned_store_id").single();
    if (error) throw error;
    return data;
  }

  if (!matched.email_confirmed_at) {
    const { data, error } = await admin.from("elevate_prospect_conversions")
      .update({ status: "awaiting_email_verification", matched_auth_user_id: matched.id, failure_code: "email_not_verified" })
      .eq("id", conversion.id).select("id,request_id,status,matched_auth_user_id,provisioned_store_id").single();
    if (error) throw error;
    return data;
  }

  const { data: provisioned, error: provisionError } = await admin.rpc("provision_elevate_prospect_store", {
    p_conversion_id: conversion.id,
    p_auth_user_id: matched.id,
  });
  if (provisionError) throw provisionError;

  const { data: latest, error: latestError } = await admin.from("elevate_prospect_conversions")
    .select("id,request_id,status,matched_auth_user_id,provisioned_store_id")
    .eq("id", conversion.id).single();
  if (latestError) throw latestError;
  return { ...latest, provisioning: provisioned };
}


export async function GET(request: Request) {
  const secret = process.env.EKHAYA_HUB_INTEGRATION_SECRET;
  if (!secret) return NextResponse.json({ error: "Integration is not configured." }, { status: 503 });
  const timestamp = request.headers.get("x-ekhaya-timestamp") ?? "";
  const nonce = request.headers.get("x-ekhaya-nonce") ?? "";
  const supplied = request.headers.get("x-ekhaya-signature") ?? "";
  const seconds = Number(timestamp);
  const now = Math.floor(Date.now() / 1000);
  if (!/^\\d{10}$/.test(timestamp) || !Number.isSafeInteger(seconds) || Math.abs(now-seconds)>300 || !uuid.test(nonce)) {
    return NextResponse.json({ error: "Invalid or expired integration signature." }, { status: 401 });
  }
  const pathnameAndSearch = new URL(request.url).pathname + new URL(request.url).search;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${nonce}.GET.${pathnameAndSearch}`).digest("hex");
  if (!validSignature(expected,supplied)) return NextResponse.json({ error: "Invalid integration signature." }, { status: 401 });
  const admin = createAdminClient();
  await admin.from("owner_integration_nonces").delete().lt("expires_at", new Date().toISOString());
  const { error: nonceError } = await admin.from("owner_integration_nonces").insert({
    nonce, integration_name:"ekhaya-owner-portal", expires_at:new Date((seconds+600)*1000).toISOString(),
  });
  if (nonceError) return NextResponse.json({ error:"Integration request was already used or could not be verified." },{status:409});
  const sourceProspectId = new URL(request.url).searchParams.get("sourceProspectId");
  let query = admin.from("elevate_prospect_conversions")
    .select("id,source_prospect_id,merchant_email,status,failure_code,matched_auth_user_id,provisioned_store_id,created_at,updated_at")
    .order("created_at",{ascending:false}).limit(100);
  if (sourceProspectId) query = query.eq("source_prospect_id",sourceProspectId);
  const {data,error}=await query;
  if(error) return NextResponse.json({error:"Unable to retrieve conversion status."},{status:500});
  return NextResponse.json({success:true,conversions:data??[]},{headers:{"Cache-Control":"no-store"}});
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
  await admin.from("owner_integration_nonces").delete().lt("expires_at", new Date().toISOString());
  const { error: nonceError } = await admin.from("owner_integration_nonces").insert({
    nonce, integration_name: "ekhaya-owner-portal", expires_at: new Date((seconds + 600) * 1000).toISOString(),
  });
  if (nonceError) return NextResponse.json({ error: "Integration request was already used or could not be verified." }, { status: 409 });

  const { data: existing, error: lookupError } = await admin.from("elevate_prospect_conversions")
    .select("id,request_id,status,matched_auth_user_id,provisioned_store_id,merchant_email")
    .eq("source_system", "ekhaya-elevate")
    .eq("source_prospect_id", sourceProspectId)
    .maybeSingle();
  if (lookupError) return NextResponse.json({ error: "Unable to check conversion status." }, { status: 500 });
  if (existing) {
    try {
      const advanced = await advanceConversion(admin, existing);
      return NextResponse.json({ success: true, idempotent: true, conversion: advanced });
    } catch {
      return NextResponse.json({ error: "The conversion was recorded but identity or provisioning could not be advanced. Retry safely." }, { status: 503 });
    }
  }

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
    status: "received",
    matched_auth_user_id: null,
    metadata: {
      source: "owner_portal",
      ownerPortalActorUserId: clean(input.ownerPortalActorUserId, 80) || null,
      identityResolution: "deferred_to_verified_auth_flow",
    },
  }).select("id,request_id,status,matched_auth_user_id,provisioned_store_id,merchant_email").single();
  if (error) {
    if (error.code === "23505") {
      const { data: raced } = await admin.from("elevate_prospect_conversions")
        .select("id,request_id,status,matched_auth_user_id,provisioned_store_id,merchant_email")
        .eq("source_system", "ekhaya-elevate").eq("source_prospect_id", sourceProspectId).maybeSingle();
      if (raced) {
        try {
          const advanced = await advanceConversion(admin, raced);
          return NextResponse.json({ success: true, idempotent: true, conversion: advanced });
        } catch {
          return NextResponse.json({ error: "The existing conversion needs a safe retry." }, { status: 503 });
        }
      }
    }
    return NextResponse.json({ error: "Unable to record the prospect conversion." }, { status: 500 });
  }

  try {
    const advanced = await advanceConversion(admin, { ...data, merchant_email: merchantEmail });
    return NextResponse.json({ success: true, conversion: advanced }, { status: 201 });
  } catch {
    return NextResponse.json({ success: true, conversion: data, warning: "Intake was saved; identity resolution or provisioning needs a safe retry." }, { status: 202 });
  }
}
