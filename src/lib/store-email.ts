import "server-only";
import nodemailer from "nodemailer";
import { createAdminClient } from "@/lib/supabase/admin";

export async function sendStoreCustomerEmail({ to, subject, text, replyTo }: { to: string; subject: string; text: string; replyTo?: string }) {
  const isPreview = process.env.VERCEL_ENV === "preview";
  // Preview must never fall back to production/shared SMTP credentials.
  // Configure PREVIEW_SMTP_* only with an isolated test mailbox/provider.
  const host = isPreview
    ? process.env.PREVIEW_SMTP_HOST
    : (process.env.CONTACT_SMTP_HOST || process.env.DEPLOYMENT_SMTP_HOST);
  const user = isPreview
    ? process.env.PREVIEW_SMTP_USER
    : (process.env.CONTACT_SMTP_USER || process.env.DEPLOYMENT_SMTP_USER);
  const pass = isPreview
    ? process.env.PREVIEW_SMTP_PASSWORD
    : (process.env.CONTACT_SMTP_PASS || process.env.DEPLOYMENT_SMTP_PASSWORD);
  const port = Number(isPreview
    ? (process.env.PREVIEW_SMTP_PORT || 465)
    : (process.env.CONTACT_SMTP_PORT || process.env.DEPLOYMENT_SMTP_PORT || 465));
  const from = (isPreview ? process.env.PREVIEW_FROM_EMAIL : process.env.CONTACT_FROM_EMAIL) || "support@ekhayatech.co.za";
  if (!host || !user || !pass || !Number.isInteger(port)) return false;
  const transporter = nodemailer.createTransport({
    host, port, secure: port === 465, requireTLS: port !== 465,
    auth: { user, pass }, connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000,
  });
  await transporter.sendMail({
    from: { name: "Ekhaya Hub", address: from },
    to, replyTo: replyTo || from, subject, text,
  });
  return true;
}

/**
 * Claim one transactional email before sending it. The unique (order_id,event_key)
 * key prevents duplicate payment notifications on repeated PayFast ITNs or EFT requests.
 * Failed or stale claims can be retried without resending an already-sent email.
 */
export async function sendStoreOrderEmailOnce(args: {
  orderId: string;
  eventKey: string;
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}) {
  const admin = createAdminClient() as any;
  const { orderId, eventKey, to, subject, text, replyTo } = args;
  const { error: insertError } = await admin.from("store_order_email_events").insert({
    order_id: orderId, event_key: eventKey, status: "pending",
  });

  let claimed = !insertError;
  if (insertError?.code === "23505") {
    const retryBefore = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { data: retried, error: retryError } = await admin.from("store_order_email_events")
      .update({ status: "pending", last_error: null, updated_at: new Date().toISOString() })
      .eq("order_id", orderId).eq("event_key", eventKey)
      .or(`status.eq.failed,and(status.eq.pending,updated_at.lt.${retryBefore})`)
      .select("id").maybeSingle();
    claimed = !retryError && !!retried;
  } else if (insertError) {
    console.error("Could not claim transactional email", insertError);
  }

  if (!claimed) {
    const { data: existing } = await admin.from("store_order_email_events")
      .select("status")
      .eq("order_id", orderId)
      .eq("event_key", eventKey)
      .maybeSingle();
    return existing?.status === "sent";
  }

  let sent = false;
  let lastError: string | null = null;
  try {
    sent = await sendStoreCustomerEmail({ to, subject, text, replyTo });
    if (!sent) lastError = "SMTP is not configured.";
  } catch (error) {
    lastError = error instanceof Error ? error.message.slice(0, 500) : "Email delivery failed.";
    console.error("Transactional email failed", error);
  }

  const { error: updateError } = await admin.from("store_order_email_events").update({
    status: sent ? "sent" : "failed",
    last_error: sent ? null : lastError,
    updated_at: new Date().toISOString(),
  }).eq("order_id", orderId).eq("event_key", eventKey);
  if (updateError) console.error("Could not save transactional email result", updateError);
  return sent;
}
