import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { estimateAppointmentTravel } from "@/lib/booking/route-estimator";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 12000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type BookingRequest = {
  storeId?: unknown;
  serviceProductId?: unknown;
  customerName?: unknown;
  customerEmail?: unknown;
  customerPhone?: unknown;
  customerAddress?: unknown;
  startsAt?: unknown;
  travelRequired?: unknown;
  customerNote?: unknown;
  website?: unknown;
  requestKey?: unknown;
};

function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: NextRequest) {
  if (!(request.headers.get("content-type") ?? "").toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Send a JSON booking request." }, { status: 415 });
  }
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Booking request is too large." }, { status: 413 });
  }

  let body: BookingRequest;
  try {
    // Read as text first so the byte limit also applies when Content-Length is absent
    // or untrusted (for example, chunked requests).
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Booking request is too large." }, { status: 413 });
    }
    body = JSON.parse(rawBody) as BookingRequest;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid booking request." }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid booking request." }, { status: 400 });
  }
  if (cleanText(body.website, 200)) {
    return NextResponse.json({ ok: true });
  }

  const storeId = cleanText(body.storeId, 64);
  const serviceProductId = cleanText(body.serviceProductId, 64);
  const customerName = cleanText(body.customerName, 100);
  const customerEmail = cleanText(body.customerEmail, 254).toLowerCase();
  const customerPhone = cleanText(body.customerPhone, 30);
  const customerAddress = cleanText(body.customerAddress, 500);
  const customerNote = cleanText(body.customerNote, 1000);
  const startsAt = cleanText(body.startsAt, 64);
  const travelRequired = body.travelRequired === true;
  const requestKey = cleanText(body.requestKey, 36);

  if (!UUID_PATTERN.test(storeId) || !UUID_PATTERN.test(serviceProductId) ||
      customerName.length < 2 || !EMAIL_PATTERN.test(customerEmail) ||
      customerAddress.length < 8 || !startsAt ||
      !Number.isFinite(Date.parse(startsAt)) || Date.parse(startsAt) <= Date.now() ||
      !UUID_PATTERN.test(requestKey) ||
      (body.travelRequired !== undefined && typeof body.travelRequired !== "boolean")) {
    return NextResponse.json({ error: "Please check the booking details and try again." }, { status: 400 });
  }

  // Booking RPC is restricted to trusted server roles. Browser-provided travel
  // duration/provider/reference are intentionally ignored.
  try {
    const admin = createAdminClient();
    const { data: store, error: storeError } = await admin
      .from("stores")
      .select("id,name,settings")
      .eq("id", storeId)
      .eq("status", "published")
      .maybeSingle();
    if (storeError || !store) {
      return NextResponse.json({ error: "This business is not accepting bookings." }, { status: 404 });
    }

    const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const clientHash = createHash("sha256").update(`${storeId}:${forwardedFor}`).digest("hex");
    const windowStart = new Date(Math.floor(Date.now() / 60000) * 60000).toISOString();
    const { data: allowed, error: limitError } = await admin.rpc("consume_service_booking_rate_limit", {
      p_store_id: storeId, p_client_hash: clientHash, p_window_started_at: windowStart, p_limit: 8,
    });
    if (limitError) return NextResponse.json({ error: "Booking service is temporarily unavailable." }, { status: 503 });
    if (allowed !== true) return NextResponse.json({ error: "Too many booking attempts. Please wait a minute and try again." }, { status: 429 });

    const fingerprint = createHash("sha256").update(JSON.stringify({
      storeId, serviceProductId, customerName, customerEmail, customerPhone, customerAddress,
      startsAt: new Date(startsAt).toISOString(), travelRequired, customerNote,
    })).digest("hex");
    const { data: existingRequest, error: existingError } = await admin
      .from("service_booking_request_controls").select("request_fingerprint,booking_id,response_status")
      .eq("store_id", storeId).eq("request_key", requestKey).maybeSingle();
    if (existingError) return NextResponse.json({ error: "Booking service is not ready for safe retries." }, { status: 503 });
    if (existingRequest) {
      if (existingRequest.request_fingerprint !== fingerprint) return NextResponse.json({ error: "This request key was already used for different booking details." }, { status: 409 });
      if (existingRequest.response_status === "created" && existingRequest.booking_id) return NextResponse.json({ ok: true, bookingReference: existingRequest.booking_id, status: "requested", duplicate: true }, { status: 200 });
      return NextResponse.json({ error: "This booking request is already being processed. Please check your bookings before retrying." }, { status: 409 });
    }
    const { error: claimError } = await admin.from("service_booking_request_controls").insert({
      store_id: storeId, request_key: requestKey, request_fingerprint: fingerprint,
      response_status: "processing",
    });
    if (claimError) return NextResponse.json({ error: "This booking request is already being processed. Please retry shortly." }, { status: 409 });

    const legacySettings = (store.settings ?? {}) as Record<string, unknown>;
    const { data: bookingSettings, error: bookingSettingsError } = await (admin as any)
      .from("service_booking_settings")
      .select("travel_required,travel_origin,travel_buffer_minutes")
      .eq("store_id", storeId)
      .maybeSingle();
    if (bookingSettingsError) {
      await admin.from("service_booking_request_controls").update({ response_status: "failed", updated_at: new Date().toISOString() }).eq("store_id", storeId).eq("request_key", requestKey);
      return NextResponse.json({ error: "Booking settings are not available yet. Please try again later." }, { status: 503 });
    }
    // Server-side merchant policy wins over browser form input. Keep legacy origin
    // fallback temporarily for stores whose settings migration is not yet seeded.
    const merchantTravelRequired = bookingSettings?.travel_required === true;
    const travelOrigin = cleanText(bookingSettings?.travel_origin ?? legacySettings.booking_travel_origin, 500);
    const effectiveTravelRequired = merchantTravelRequired;
    let estimate = { driveMinutes: 0, provider: "travel-disabled", reference: "not-required" };
    if (effectiveTravelRequired) {
      if (travelOrigin.length < 8) {
        await admin.from("service_booking_request_controls").update({ response_status: "failed", updated_at: new Date().toISOString() }).eq("store_id", storeId).eq("request_key", requestKey);
        return NextResponse.json({ error: "This business has not configured its travel origin." }, { status: 503 });
      }
      try {
        estimate = await estimateAppointmentTravel(travelOrigin, customerAddress);
      } catch {
        await admin.from("service_booking_request_controls").update({ response_status: "failed", updated_at: new Date().toISOString() }).eq("store_id", storeId).eq("request_key", requestKey);
        return NextResponse.json({ error: "We could not calculate driving time. Please try again later." }, { status: 503 });
      }
    }

    const { data: bookingId, error } = await admin.rpc("create_service_booking_trusted", {
      p_store_id: storeId,
      p_service_product_id: serviceProductId,
      p_customer_name: customerName,
      p_customer_email: customerEmail,
      p_customer_phone: customerPhone || null,
      p_customer_address: customerAddress,
      p_starts_at: new Date(startsAt).toISOString(),
      p_travel_required: effectiveTravelRequired,
      p_travel_drive_minutes: effectiveTravelRequired ? estimate.driveMinutes : null,
      p_travel_estimate_provider: effectiveTravelRequired ? estimate.provider : null,
      p_travel_estimate_reference: effectiveTravelRequired ? estimate.reference : null,
      p_travel_buffer_minutes: Number.isInteger(bookingSettings?.travel_buffer_minutes) ? bookingSettings.travel_buffer_minutes : 15,
      p_customer_note: customerNote || null,
    });
    if (error || !bookingId) {
      await admin.from("service_booking_request_controls").update({ response_status: "failed", updated_at: new Date().toISOString() }).eq("store_id", storeId).eq("request_key", requestKey);
      return NextResponse.json({ error: "That appointment is no longer available. Please choose another time." }, { status: 409 });
    }
    const { error: ledgerError } = await admin.from("service_booking_request_controls").update({ booking_id: bookingId, response_status: "created", updated_at: new Date().toISOString() }).eq("store_id", storeId).eq("request_key", requestKey);
    if (ledgerError) return NextResponse.json({ error: "Booking created, but confirmation is pending. Please do not submit again; contact the business if the reference is not shown." }, { status: 202 });
    return NextResponse.json({ ok: true, bookingReference: bookingId, status: "requested" }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Booking service is not configured yet. Please try again later." }, { status: 503 });
  }
}
