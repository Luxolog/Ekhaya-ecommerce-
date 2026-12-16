import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import nodemailer from "nodemailer";

export const runtime = "nodejs";

type BookingBody = {
  storeSlug?: string; serviceProductId?: string; brandCode?: string;
  customerName?: string; customerEmail?: string; customerPhone?: string;
  startAt?: string; customerNote?: string; customerAddress?: string;
};

function mailTransport() {
  // Prefer booking-specific settings; fall back to the existing Ekhaya support mailbox transport.
  const host = process.env.SMTP_HOST || process.env.DEPLOYMENT_SMTP_HOST;
  const port = process.env.SMTP_PORT || process.env.DEPLOYMENT_SMTP_PORT;
  const user = process.env.SMTP_USER || process.env.DEPLOYMENT_SMTP_USER;
  const password = process.env.SMTP_PASSWORD || process.env.DEPLOYMENT_SMTP_PASSWORD;
  if (!host || !port || !user || !password) return null;
  return nodemailer.createTransport({
    host, port: Number(port), secure: Number(port) === 465,
    auth: { user, pass: password },
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const storeSlug = url.searchParams.get("storeSlug")?.trim().toLowerCase();
  const serviceProductId = url.searchParams.get("serviceProductId");
  const date = url.searchParams.get("date");
  if (!storeSlug || !/^[a-z0-9-]{2,80}$/.test(storeSlug) || !serviceProductId || !/^[0-9a-f-]{36}$/i.test(serviceProductId) || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date))
    return NextResponse.json({ error: "Choose a service and appointment date." }, { status: 400 });
  const db = await createClient();
  const { data, error } = await (db as any).rpc("get_public_service_booking_slots", {
    p_store_slug: storeSlug, p_service_product_id: serviceProductId, p_date: date,
  });
  if (error) return NextResponse.json({ error: "Booking availability is not available yet." }, { status: 503 });
  const { data: travel } = await (db as any).rpc("get_public_service_booking_origin", { p_store_slug: storeSlug });
  return NextResponse.json({ slots: data ?? [], travelEnabled: Boolean(travel?.enabled), originLabel: travel?.origin_label ?? "Office / business address" });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as BookingBody | null;
  const validStart = typeof body?.startAt === "string" &&
    /^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(body.startAt) &&
    Number.isFinite(Date.parse(body.startAt));
  if (!body ||
      typeof body.storeSlug !== "string" || !/^[a-z0-9-]{2,80}$/i.test(body.storeSlug) ||
      typeof body.serviceProductId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.serviceProductId) ||
      typeof body.customerName !== "string" || body.customerName.trim().length < 2 || body.customerName.trim().length > 120 ||
      typeof body.customerEmail !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.customerEmail) ||
      !validStart ||
      (body.customerPhone !== undefined && (typeof body.customerPhone !== "string" || body.customerPhone.length > 30)) ||
      (body.customerNote !== undefined && (typeof body.customerNote !== "string" || body.customerNote.length > 1000)) ||
      (typeof body.customerAddress !== "string" || body.customerAddress.trim().length < 8 || body.customerAddress.trim().length > 300) ||
      (body.brandCode !== undefined && (typeof body.brandCode !== "string" || !/^[a-z0-9_-]{2,40}$/.test(body.brandCode)))) {
    return NextResponse.json({ error: "Check your name, email, service, appointment time and contact details." }, { status: 400 });
  }

  const db = await createClient();
  let routeSnapshot: { originAddress: string; customerAddress: string; distanceKm: number; driveMinutes: number } | null = null;
  const { data: travelConfig, error: travelConfigError } = await (db as any).rpc("get_public_service_booking_origin", { p_store_slug: body.storeSlug });
  if (travelConfigError) return NextResponse.json({ error: "Could not verify the business booking settings." }, { status: 503 });
  if (travelConfig?.enabled) {
    const address = body.customerAddress?.trim();
    if (!address || address.length < 8 || address.length > 300)
      return NextResponse.json({ error: "Enter the customer service address." }, { status: 400 });
    try {
      const geocode = async (query: string) => {
        const u = new URL("https://nominatim.openstreetmap.org/search");
        u.searchParams.set("format", "jsonv2"); u.searchParams.set("limit", "1");
        u.searchParams.set("countrycodes", "za"); u.searchParams.set("q", query);
        const response = await fetch(u, { headers: { "User-Agent": "EkhayaHub-Pilot/1.0 (service booking)" }, cache: "no-store" });
        if (!response.ok) throw new Error("Address lookup is unavailable.");
        const rows = await response.json() as { lat: string; lon: string; display_name: string }[];
        return rows[0] ?? null;
      };
      const [origin, destination] = await Promise.all([geocode(travelConfig.origin_address), geocode(address)]);
      if (!origin || !destination) return NextResponse.json({ error: "We could not locate the office or customer address. Add street, suburb and city details." }, { status: 422 });
      const routeUrl = `https://router.project-osrm.org/route/v1/driving/${origin.lon},${origin.lat};${destination.lon},${destination.lat}?overview=false&alternatives=false&steps=false`;
      const response = await fetch(routeUrl, { headers: { "User-Agent": "EkhayaHub-Pilot/1.0" }, cache: "no-store" });
      if (!response.ok) throw new Error("Driving route service is unavailable.");
      const route = await response.json() as { code: string; routes?: { distance: number; duration: number }[] };
      const best = route.routes?.[0];
      if (route.code !== "Ok" || !best) return NextResponse.json({ error: "A driving route could not be calculated for this address." }, { status: 422 });
      routeSnapshot = { originAddress: travelConfig.origin_address, customerAddress: destination.display_name,
        distanceKm: Math.round(best.distance / 100) / 10, driveMinutes: Math.max(1, Math.ceil(best.duration / 60)) };
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : "Could not calculate travel." }, { status: 503 });
    }
  }

  const { data, error } = await (db as any).rpc("create_public_service_booking", {
    p_store_slug: body.storeSlug, p_service_product_id: body.serviceProductId,
    p_brand_code: body.brandCode ?? null, p_customer_name: body.customerName,
    p_customer_email: body.customerEmail, p_customer_phone: body.customerPhone ?? null,
    p_start_at: body.startAt, p_customer_note: body.customerNote ?? null,
    p_customer_address: routeSnapshot?.customerAddress ?? body.customerAddress?.trim() ?? null,
    p_travel_distance_km: routeSnapshot?.distanceKm ?? null,
    p_travel_drive_minutes: routeSnapshot?.driveMinutes ?? null,
  });
  if (error) return NextResponse.json({ error: error.message || "We could not create this booking." }, { status: 409 });
  const booking = Array.isArray(data) ? data[0] : data;
  if (!booking?.booking_reference) return NextResponse.json({ error: "Booking was created but its confirmation could not be read. Please contact the business." }, { status: 502 });

  const { data: storeContact } = await (db as any).from("stores")
    .select("support_email,public_contact_email")
    .eq("slug", body.storeSlug)
    .maybeSingle();
  const merchantEmail = process.env.BOOKING_NOTIFICATION_EMAIL?.trim() ||
    storeContact?.support_email?.trim() || storeContact?.public_contact_email?.trim() || "mabindaa@gmail.com";
  const transport = mailTransport();
  if (!transport) return NextResponse.json({
    success: true, bookingReference: booking.booking_reference, status: booking.booking_status,
    emailStatus: "not_configured", merchantEmailStatus: "not_configured",
    message: "Your booking request was saved. Email delivery is not configured yet; the business can review it in the booking dashboard.",
  }, { status: 201 });

  const from = process.env.SMTP_FROM || process.env.DEPLOYMENT_SMTP_USER || "support@ekhayatech.co.za";
  const dateLabel = new Date(body.startAt!).toLocaleString("en-ZA", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Johannesburg" });
  const subject = `Booking request received — ${booking.booking_reference}`;
  const textBody = [
    `Hello ${body.customerName},`, "", "We have received your service booking request.",
    `Reference: ${booking.booking_reference}`, `Appointment: ${dateLabel}`,
    "Status: Requested — the business will contact you to confirm.",
    ...(routeSnapshot ? [`Service address: ${routeSnapshot.customerAddress}`, `Office: ${routeSnapshot.originAddress}`, `Driving distance: ${routeSnapshot.distanceKm} km`, `Estimated drive: ${routeSnapshot.driveMinutes} minutes + 15-minute allowance`] : []), "",
    "Thank you for choosing the business.",
  ].join("\n");
  let customerEmailStatus: "sent" | "failed" = "failed";
  let merchantEmailStatus: "sent" | "failed" = "failed";

  try {
    await transport.sendMail({ from, to: body.customerEmail, subject, text: textBody });
    customerEmailStatus = "sent";
  } catch {
    customerEmailStatus = "failed";
  }

  if (merchantEmail) {
    const merchantText = [
      `New booking request: ${booking.booking_reference}`, `Customer: ${body.customerName}`,
      `Email: ${body.customerEmail}`, `Phone: ${body.customerPhone ?? "Not provided"}`,
      `Appointment: ${dateLabel}`,
      ...(routeSnapshot ? [`Customer address: ${routeSnapshot.customerAddress}`,
        `Office origin: ${routeSnapshot.originAddress}`, `Travel: ${routeSnapshot.distanceKm} km, ${routeSnapshot.driveMinutes} min + 15 min allowance`] : []),
    ].join("\n");
    try {
      await transport.sendMail({ from, to: merchantEmail, subject: `New booking ${booking.booking_reference}`, text: merchantText });
      merchantEmailStatus = "sent";
    } catch {
      merchantEmailStatus = "failed";
    }
  }

  const allConfiguredEmailsSent = customerEmailStatus === "sent" && merchantEmailStatus === "sent";
  return NextResponse.json({
    success: true,
    bookingReference: booking.booking_reference,
    status: booking.booking_status,
    emailStatus: customerEmailStatus,
    merchantEmailStatus,
    travel: routeSnapshot ? {
      officeAddress: routeSnapshot.originAddress,
      customerAddress: routeSnapshot.customerAddress,
      distanceKm: routeSnapshot.distanceKm,
      driveMinutes: routeSnapshot.driveMinutes,
      bufferMinutes: 15,
    } : null,
    message: allConfiguredEmailsSent
      ? "Your booking request was saved and the confirmation email was sent."
      : "Your booking request was saved. One or more email notifications could not be sent; the business can still review the request in its dashboard.",
  }, { status: 201 });
}
