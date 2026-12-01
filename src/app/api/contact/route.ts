import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";

export const runtime = "nodejs";

const allowedOrigins = new Set([
  "https://ekhayatech.co.za",
  "https://www.ekhayatech.co.za",
  "https://luxolog.github.io",
]);

function responseHeaders(origin: string) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Vary": "Origin",
  };
}

export async function OPTIONS(request: NextRequest) {
  const origin = request.headers.get("origin") ?? "";
  if (!allowedOrigins.has(origin)) return new NextResponse(null, { status: 403 });
  return new NextResponse(null, {
    status: 204,
    headers: {
      ...responseHeaders(origin),
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
    },
  });
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin") ?? "";
  if (!allowedOrigins.has(origin)) {
    return NextResponse.json({ error: "Request not allowed." }, { status: 403 });
  }
  if (!(request.headers.get("content-type") ?? "").includes("application/json")) {
    return NextResponse.json({ error: "Invalid request." }, { status: 415, headers: responseHeaders(origin) });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid submission." }, { status: 400, headers: responseHeaders(origin) });
  }

  if (String(body.website ?? "").trim()) {
    return NextResponse.json({ ok: true }, { headers: responseHeaders(origin) });
  }

  const name = String(body.name ?? "").trim();
  const business = String(body.business ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const phone = String(body.phone ?? "").trim();
  const service = String(body.service ?? "").trim();
  const message = String(body.message ?? "").trim();
  const services = [
    "Ekhaya Hub",
    "Ekhaya Price Checker",
    "Domains and hosting",
    "Website development",
    "Custom applications",
    "Business systems and integrations",
    "General enquiry",
  ];

  if (
    body.consent !== "yes" ||
    name.length < 2 || name.length > 100 ||
    business.length > 120 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
    phone.length > 30 ||
    !services.includes(service) ||
    message.length < 10 || message.length > 4000
  ) {
    return NextResponse.json({ error: "Please check the form fields and try again." }, {
      status: 400,
      headers: responseHeaders(origin),
    });
  }

  // Reuse the existing Ekhaya Technologies SMTP configuration on this Vercel project.
  // CONTACT_* overrides remain available if the contact mailbox is separated later.
  const host = process.env.CONTACT_SMTP_HOST || process.env.DEPLOYMENT_SMTP_HOST;
  const user = process.env.CONTACT_SMTP_USER || process.env.DEPLOYMENT_SMTP_USER;
  const pass = process.env.CONTACT_SMTP_PASS || process.env.DEPLOYMENT_SMTP_PASSWORD;
  const port = Number(process.env.CONTACT_SMTP_PORT || process.env.DEPLOYMENT_SMTP_PORT || 465);
  const from = process.env.CONTACT_FROM_EMAIL || user;

  if (!host || !user || !pass || !from || !Number.isInteger(port)) {
    return NextResponse.json({
      error: "The contact email service is not configured yet. Please email support@ekhayatech.co.za directly.",
    }, { status: 503, headers: responseHeaders(origin) });
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: port !== 465,
      auth: { user, pass },
      connectionTimeout: 12000,
      greetingTimeout: 12000,
      socketTimeout: 20000,
    });

    await transporter.sendMail({
      from: { name: "Ekhaya Technologies Website", address: from },
      to: "support@ekhayatech.co.za",
      replyTo: email,
      subject: `Website enquiry: ${service} — ${name}`,
      text: [
        `Name: ${name}`,
        `Business: ${business || "Not supplied"}`,
        `Email: ${email}`,
        `Phone: ${phone || "Not supplied"}`,
        `Service: ${service}`,
        "",
        "Message:",
        message,
      ].join("\n"),
    });

    return NextResponse.json({ ok: true }, { headers: responseHeaders(origin) });
  } catch {
    return NextResponse.json({
      error: "We could not send your enquiry right now. Please email support@ekhayatech.co.za directly.",
    }, { status: 502, headers: responseHeaders(origin) });
  }
}
