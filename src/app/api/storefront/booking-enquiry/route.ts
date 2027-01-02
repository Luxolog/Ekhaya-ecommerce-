import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";

const STORE_SLUG = "inganathi-driving-academy";
const SERVICES = ["Learner's Licence Lessons", "Driving Lessons", "Car Hire", "Truck Hire", "General Enquiry"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

  if (slug !== STORE_SLUG || body.consent !== "yes" ||
      name.length < 2 || name.length > 100 ||
      !EMAIL_PATTERN.test(email) || email.length > 254 ||
      phone.length < 5 || phone.length > 40 ||
      !SERVICES.includes(service) ||
      licenceCode.length > 30 || transmission.length > 20 || product.length > 120 ||
      message.length > 2000) {
    return NextResponse.json({ error: "Please check the required fields and try again." }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL || "Inganathi Website <website@inganathi.co.za>";
  const recipients = (process.env.INGANATHI_ENQUIRY_EMAILS || "enquiries@inganathi.co.za").split(",").map(value => value.trim()).filter(Boolean);

  if (!apiKey || !from || recipients.length === 0 ||
      recipients.some(address => !EMAIL_PATTERN.test(address))) {
    return NextResponse.json({ error: "Inganathi enquiry email is not configured yet. Please contact the academy directly." }, { status: 503 });
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: recipients,
        reply_to: email,
        subject: `Website booking enquiry: ${service} — ${name}`,
        text: [`Customer: ${name}`, `Email: ${email}`, `Phone: ${phone}`, `Interested in: ${service}`, `Specific service/package: ${product || "Not specified"}`,
          `Licence code: ${licenceCode || "Not specified"}`, `Transmission: ${transmission || "Not specified"}`,
          "", "Message / preferred contact details:", message || "No additional message provided.",
          "", "Office follow-up required: contact the customer directly to arrange dates, lesson times and next steps."].join("\n"),
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      console.error("Resend email API returned status", response.status);
      return NextResponse.json({ error: "We could not send your enquiry. Please try again or contact the academy directly." }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Resend enquiry delivery failed:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "We could not send your enquiry. Please try again or contact the academy directly." }, { status: 502 });
  }
}
