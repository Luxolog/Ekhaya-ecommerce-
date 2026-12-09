import { NextRequest, NextResponse } from "next/server";
import "server-only";
import nodemailer from "nodemailer";
import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptSmtpPassword } from "@/lib/smtp-vault";
import { resolveNotificationMailer } from "@/lib/notification-mailer.mjs";

export const runtime = "nodejs";
export const maxDuration = 60;

type NotificationItem = {
  id: string;
  store_id: string;
  recipient: string;
  channel: string;
  template_key: string;
  payload: Record<string, unknown> | null;
  attempts: number;
};
type DbError = { message: string } | null;
type QueryResult<T = unknown> = PromiseLike<{ data: T; error: DbError }> & {
  update(values: Record<string, unknown>): QueryResult;
  select(columns: string): QueryResult;
  eq(column: string, value: unknown): QueryResult;
  or(filters: string): QueryResult;
  lt(column: string, value: unknown): QueryResult;
  gte(column: string, value: unknown): QueryResult;
  lte(column: string, value: unknown): QueryResult;
  order(column: string, options: { ascending: boolean }): QueryResult;
  limit(count: number): QueryResult;
  maybeSingle(): Promise<{ data: Record<string, unknown> | null; error: DbError }>;
};
type NotificationDb = { from(table: string): QueryResult };
type SmtpSecret = { password_ciphertext: string; password_iv: string; password_auth_tag: string };
type StoreSmtpConfig = SmtpSecret & {
  connection_status: string; host: string; port: number;
  secure_mode: string; username: string; from_name: string;
  from_email: string; reply_to: string | null;
};
function isSmtpSecret(value: unknown): value is StoreSmtpConfig {
  return isRecord(value) && typeof value.password_ciphertext === "string" &&
    typeof value.password_iv === "string" && typeof value.password_auth_tag === "string" &&
    typeof value.connection_status === "string" && typeof value.host === "string" &&
    typeof value.port === "number" && typeof value.secure_mode === "string" &&
    typeof value.username === "string" && typeof value.from_name === "string" &&
    typeof value.from_email === "string" &&
    (typeof value.reply_to === "string" || value.reply_to === null);
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function authorised(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!secret || !supplied) return false;
  const a = Buffer.from(secret);
  const b = Buffer.from(supplied);
  return a.length === b.length && timingSafeEqual(a, b);
}
function escapeHtml(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] ?? c));
}
function messageFor(row: NotificationItem) {
  const p = row.payload ?? {};
  const order = String(p.order_number ?? "");
  const store = String(p.store_name ?? "Your store");
  const total = `${p.currency ?? "ZAR"} ${Number(p.grand_total ?? 0).toFixed(2)}`;
  if (row.template_key === "order_received_customer") return {
    subject: `We received your order #${order} — ${store}`,
    text: `Thank you for shopping with ${store}. We received order #${order}. Order total: ${total}. Payment status: ${p.payment_status ?? "unpaid"}. The store will contact you with the next steps.`,
    html: `<p>Thank you for shopping with <strong>${escapeHtml(store)}</strong>.</p><p>We received order <strong>#${escapeHtml(order)}</strong>.</p><p>Order total: <strong>${escapeHtml(total)}</strong></p><p>Payment status: ${escapeHtml(p.payment_status ?? "unpaid")}</p><p>The store will contact you with the next steps.</p>`,
  };
  if (row.template_key === "order_paid_customer") return {
    subject: `Payment confirmed for order #${order} — ${store}`,
    text: `Your payment for order #${order} has been confirmed. Order total: ${total}. Thank you for shopping with ${store}.`,
    html: `<p>Your payment for order <strong>#${escapeHtml(order)}</strong> has been confirmed.</p><p>Order total: <strong>${escapeHtml(total)}</strong></p><p>Thank you for shopping with <strong>${escapeHtml(store)}</strong>.</p>`,
  };
  if (row.template_key === "order_paid_merchant") return {
    subject: `Payment received for order #${order} — ${store}`,
    text: `Payment has been confirmed for order #${order}. Order total: ${total}. Customer: ${p.customer_email ?? "Not supplied"}. Sign in to Ekhaya Hub to fulfil the order.`,
    html: `<p>Payment has been confirmed for order <strong>#${escapeHtml(order)}</strong>.</p><p>Order total: <strong>${escapeHtml(total)}</strong></p><p>Customer: ${escapeHtml(p.customer_email ?? "Not supplied")}</p><p>Sign in to Ekhaya Hub to fulfil the order.</p>`,
  };
  if (row.template_key === "new_order_merchant") return {
    subject: `New order #${order} — ${store}`,
    text: `You have received a new order #${order} for ${total}. Customer: ${p.customer_email ?? row.recipient}. Payment status: ${p.payment_status ?? "unpaid"}. Sign in to Ekhaya Hub to manage the order.`,
    html: `<p>You have received a new order for <strong>${escapeHtml(store)}</strong>.</p><p>Order <strong>#${escapeHtml(order)}</strong> · Total: <strong>${escapeHtml(total)}</strong></p><p>Customer: ${escapeHtml(p.customer_email ?? row.recipient)}</p><p>Payment status: ${escapeHtml(p.payment_status ?? "unpaid")}</p><p>Sign in to Ekhaya Hub to manage the order.</p>`,
  };
  throw new Error("Unsupported notification template.");
}

export async function POST(request: NextRequest) {
  if (!authorised(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = createAdminClient() as unknown as NotificationDb;
  // Recover jobs whose worker died after claiming them. SMTP delivery is
  // necessarily at-least-once if a process dies after remote acceptance but
  // before recording the provider response; the lease prevents permanent stalls.
  const staleBefore = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const { error: recoveryError } = await db.from("notification_queue")
    .update({
      status: "queued",
      processing_started_at: null,
      scheduled_for: new Date().toISOString(),
      last_error: "Recovered an abandoned notification-processing lease.",
    })
    .eq("status", "processing")
    .or(`processing_started_at.is.null,processing_started_at.lt.${staleBefore}`)
    .lt("attempts", 5);
  const { error: terminalRecoveryError } = await db.from("notification_queue")
    .update({
      status: "failed",
      processing_started_at: null,
      last_error: "Notification processing lease expired after the retry limit.",
    })
    .eq("status", "processing")
    .or(`processing_started_at.is.null,processing_started_at.lt.${staleBefore}`)
    .gte("attempts", 5);
  if (recoveryError || terminalRecoveryError) {
    return NextResponse.json({ error: "Could not recover abandoned notifications." }, { status: 500 });
  }
  const { data: queue, error } = await db.from("notification_queue")
    .select("id,store_id,recipient,channel,template_key,payload,attempts")
    .eq("status", "queued").eq("channel", "email").lte("scheduled_for", new Date().toISOString())
    .order("created_at", { ascending: true }).limit(20);
  if (error) return NextResponse.json({ error: "Could not load notification queue." }, { status: 500 });
  const queueItems: NotificationItem[] = Array.isArray(queue) ? queue as NotificationItem[] : [];

  let sent = 0, failed = 0, skipped = 0;
  for (const item of queueItems) {
    const { data: claimed } = await db.from("notification_queue").update({
      status: "processing", processing_started_at: new Date().toISOString(), attempts: item.attempts + 1,
    }).eq("id", item.id).eq("status", "queued").select("id").maybeSingle();
    if (!claimed) { skipped++; continue; }
    try {
      const { data: config } = await db.from("store_smtp_settings").select("*")
        .eq("store_id", item.store_id).maybeSingle();
      let decryptedPassword: string | null = null;
      const smtpConfig = isSmtpSecret(config) ? config : null;
      if (smtpConfig?.connection_status === "verified") {
        try {
          decryptedPassword = decryptSmtpPassword(smtpConfig);
        } catch {
          console.warn("Store SMTP password could not be decrypted; using the platform mailer fallback.");
        }
      }
      const mailer = resolveNotificationMailer({ storeConfig: smtpConfig, decryptedPassword, env: process.env });
      if (!mailer) throw new Error("No verified store SMTP or Ekhaya Technologies platform SMTP is configured.");
      const transporter = nodemailer.createTransport({
        host: mailer.host, port: mailer.port, secure: mailer.secure, requireTLS: mailer.requireTLS,
        auth: { user: mailer.user, pass: mailer.password },
        connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000,
      });
      const { data: storeContact } = await db.from("stores").select("support_email")
        .eq("id", item.store_id).maybeSingle();
      const message = messageFor(item);
      const replyToCandidate = mailer.replyTo || (item.template_key.endsWith("_customer")
        ? storeContact?.support_email : item.payload?.customer_email);
      const replyTo = typeof replyToCandidate === "string" &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyToCandidate)
        ? replyToCandidate : undefined;
      const result = await transporter.sendMail({
        from: mailer.from, to: item.recipient, replyTo,
        subject: message.subject, text: message.text, html: message.html,
      }).finally(() => transporter.close());
      await db.from("notification_queue").update({
        status: "sent", sent_at: new Date().toISOString(), processing_started_at: null,
        provider_message_id: result.messageId, last_error: null,
      }).eq("id", item.id);
      sent++;
    } catch (err) {
      const attempts = item.attempts + 1;
      const terminal = attempts >= 5;
      const delayMinutes = Math.min(60, 2 ** attempts);
      await db.from("notification_queue").update({
        status: terminal ? "failed" : "queued",
        processing_started_at: null,
        scheduled_for: terminal ? new Date().toISOString() : new Date(Date.now() + delayMinutes * 60000).toISOString(),
        last_error: err instanceof Error ? err.message.slice(0, 500) : "Email delivery failed.",
      }).eq("id", item.id);
      failed++;
    }
  }
  return NextResponse.json({ processed: sent + failed, sent, failed, skipped });
}
