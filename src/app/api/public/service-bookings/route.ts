import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import nodemailer from "nodemailer";

export const runtime = "nodejs";

type BookingBody = {
  storeSlug?: string; serviceProductId?: string; brandCode?: string;
  customerName?: string; customerEmail?: string; customerPhone?: string;
  startAt?: string; customerNote?: string;
};

function mailTransport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASSWORD || !SMTP_FROM) return null;
  return nodemailer.createTransport({
    host: SMTP_HOST, port: Number(SMTP_PORT), secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const storeSlug = url.searchParams.get("storeSlug")?.trim().toLowerCase();
  const serviceProductId = url.searchParams.get("serviceProductId");
  const date = url.searchParams.get("date");
  if (!storeSlug || !/^[a-z0-9-]{2,80}$/.test(storeSlug) || !serviceProductId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date))
    return NextResponse.json({ error: "Choose a service and appointment date." }, { status: 400 });
  const db = await createClient();
  const { data, error } = await (db as any).rpc("get_public_service_booking_slots", {
    p_store_slug: storeSlug, p_service_product_id: serviceProductId, p_date: date,
  });
  if (error) return NextResponse.json({ error: "Booking availability is not available yet." }, { status: 503 });
  return NextResponse.json({ slots: data ?? [] });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as BookingBody | null;
  if (!body?.storeSlug || !body.serviceProductId || !body.customerName || !body.customerEmail || !body.startAt)
    return NextResponse.json({ error: "Complete your name, email, service and appointment time." }, { status: 400 });

  const db = await createClient();
  const { data, error } = await (db as any).rpc("create_public_service_booking", {
    p_store_slug: body.storeSlug, p_service_product_id: body.serviceProductId,
    p_brand_code: body.brandCode ?? null, p_customer_name: body.customerName,
    p_customer_email: body.customerEmail, p_customer_phone: body.customerPhone ?? null,
    p_start_at: body.startAt, p_customer_note: body.customerNote ?? null,
  });
  if (error) return NextResponse.json({ error: error.message || "We could not create this booking." }, { status: 409 });
  const booking = Array.isArray(data) ? data[0] : data;
  if (!booking?.booking_reference) return NextResponse.json({ error: "Booking was created but its confirmation could not be read. Please contact the business." }, { status: 502 });

  const transport = mailTransport();
  if (!transport) return NextResponse.json({
    success: true, bookingReference: booking.booking_reference, status: booking.booking_status,
    emailStatus: "not_configured",
    message: "Your booking request was saved. Email confirmation is not configured yet, so please contact the business to confirm receipt.",
  }, { status: 201 });

  const from = process.env.SMTP_FROM!;
  const dateLabel = new Date(body.startAt).toLocaleString("en-ZA", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Johannesburg" });
  const subject = `Booking request received — ${booking.booking_reference}`;
  const textBody = [
    `Hello ${body.customerName},`, "", "We have received your service booking request.",
    `Reference: ${booking.booking_reference}`, `Appointment: ${dateLabel}`,
    "Status: Requested — the business will contact you to confirm.", "",
    "Thank you for choosing the business.",
  ].join("\n");
  try {
    await transport.sendMail({ from, to: body.customerEmail, subject, text: textBody });
    return NextResponse.json({
      success: true, bookingReference: booking.booking_reference, status: booking.booking_status,
      emailStatus: "sent", message: "Your booking request was saved and an email confirmation was sent.",
    }, { status: 201 });
  } catch {
    return NextResponse.json({
      success: true, bookingReference: booking.booking_reference, status: booking.booking_status,
      emailStatus: "failed", message: "Your booking request was saved, but the confirmation email could not be sent. The business should follow up.",
    }, { status: 201 });
  }
}
