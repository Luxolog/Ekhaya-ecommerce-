import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import nodemailer from "nodemailer";\nimport { decryptSmtpPassword } from "@/lib/smtp-vault";

export const runtime = "nodejs";

const SERVICES = ["Learner's Licence Certificate", "Driving Lessons", "Car Hire", "Truck Hire", "General Enquiry", "Product Enquiry", "Service Enquiry", "Pricing", "Availability"];

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Please submit the form again." }, { status: 400 });
  }

  if (String(body.website ?? "").trim()) return NextResponse.json({ ok: true });
  const slug = String(body.storeSlug ?? "").trim();
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const phone = String(body.phone ?? "").trim();
  const service = String(body.service ?? "").trim();
  const licenceCode = String(body.licenceCode ?? "").trim();
  const transmission = String(body.transmission ?? "").trim();
  const message = String(body.message ?? "").trim();
  const product = String(body.product ?? "").trim();

  if (!slug || body.consent !== "yes" ||
      name.length < 2 || name.length > 100 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      phone.length < 5 || phone.length > 40 ||
      !SERVICES.includes(service) ||
      licenceCode.length > 30 || transmission.length > 20 || product.length > 120 ||
      message.length > 2000) {
    return NextResponse.json({ error: "Please check the required fields and try again." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: store } = await supabase.from("storefront_stores").select("id,industry,storefront_theme_id").eq("slug", slug).maybeSingle();
  if (!store) return NextResponse.json({ error: "Business not found." }, { status: 404 });
  const { data: settings } = await supabase.from("stores").select("settings").eq("id", store.id).maybeSingle();\n  const { data: smtpRows } = await (supabase as any).rpc("get_store_smtp_settings", { p_store_id: store.id });\n  const merchantSmtp = Array.isArray(smtpRows) ? smtpRows[0] : null;
  const websiteMode = settings?.settings && typeof settings.settings === "object" && !Array.isArray(settings.settings) && (settings.settings as Record<string, unknown>).commerce_mode === "website";
  const driving = store.industry === "driving_school" || store.industry === "driving" || store.storefront_theme_id === "driving";
  if (!websiteMode && !driving) return NextResponse.json({ error: "This business is not accepting enquiries." }, { status: 404 });

  const host = merchantSmtp?.host || process.env.CONTACT_SMTP_HOST || process.env.DEPLOYMENT_SMTP_HOST;
  const user = merchantSmtp?.username || process.env.CONTACT_SMTP_USER || process.env.DEPLOYMENT_SMTP_USER;
  const pass = merchantSmtp ? decryptSmtpPassword(merchantSmtp) : process.env.CONTACT_SMTP_PASS || process.env.DEPLOYMENT_SMTP_PASSWORD;
  const port = Number(merchantSmtp?.port || process.env.CONTACT_SMTP_PORT || process.env.DEPLOYMENT_SMTP_PORT || 465);
  const from = merchantSmtp?.from_email || process.env.CONTACT_FROM_EMAIL || user;
  const merchantEmail = typeof settings?.contact_email === "string" ? settings.contact_email.trim() : "";\n  const recipients = merchantSmtp?.from_email ? [merchantSmtp.from_email] : (process.env.INGANATHI_ENQUIRY_EMAILS || process.env.STOREFRONT_ENQUIRY_EMAILS || "").split(",").map(value => value.trim()).filter(Boolean);

  if (!host || !user || !pass || !from || !Number.isInteger(port) || recipients.length === 0 ||
      recipients.some(address => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address))) {
    return NextResponse.json({ error: "This merchant has not configured enquiry email delivery yet. Please contact the business directly." }, { status: 503 });
  }

  try {
    const transporter = nodemailer.createTransport({ host, port, secure: merchantSmtp ? merchantSmtp.secure_mode === "ssl" : port === 465, requireTLS: merchantSmtp ? merchantSmtp.secure_mode === "starttls" : port !== 465,
      auth: { user, pass }, connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000 });
    await transporter.sendMail({
      from: { name: merchantSmtp?.from_name || "Ekhaya Merchant Website", address: from },
      to: recipients,
      replyTo: { name, address: email },
      subject: `Website enquiry: ${service} — ${name} (${slug})`,
      text: [`Customer: ${name}`, `Email: ${email}`, `Phone: ${phone}`, `Interested in: ${service}`, `Specific service/package: ${product || "Not specified"}`,
        `Licence code: ${licenceCode || "Not specified"}`, `Transmission: ${transmission || "Not specified"}`, `Merchant slug: ${slug}`,
        "", "Message / preferred contact details:", message || "No additional message provided.",
        "", "Merchant follow-up required: contact the customer directly to discuss the enquiry."].join("\n"),
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "We could not send your enquiry. Please try again or contact the business directly." }, { status: 502 });
  }
}
