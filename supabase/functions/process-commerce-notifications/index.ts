import { createClient } from "npm:@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const resendApiKey = Deno.env.get("RESEND_API_KEY");
const emailFrom = Deno.env.get("EMAIL_FROM");
const cronSecret = Deno.env.get("CRON_SECRET");

const supabase = supabaseUrl && serviceRoleKey
  ? createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } })
  : null;

const escapeHtml = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char] ?? char));

const money = (amount: unknown, currency = "ZAR") => {
  const numeric = Number(amount ?? 0);
  return new Intl.NumberFormat("en-ZA", { style: "currency", currency }).format(numeric);
};

const statusLabel: Record<string, string> = {
  pending: "Order received",
  payment_pending: "Awaiting payment",
  paid: "Payment confirmed",
  processing: "Being prepared",
  fulfilled: "Dispatched",
  completed: "Completed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

function renderEmail(template: string, store: any, order: any, invoice: any) {
  const storeName = escapeHtml(store?.name ?? "Our store");
  const orderNumber = escapeHtml(order.order_number);
  const total = money(order.grand_total, order.currency ?? "ZAR");
  const greetingName = escapeHtml(order.customer_name || "there");
  const status = statusLabel[order.status] ?? "Updated";
  const invoiceLine = invoice
    ? `<p>Your invoice number is <strong>${escapeHtml(invoice.invoice_number)}</strong>.</p>`
    : "";
  const title = template === "payment_confirmation"
    ? "Payment confirmed"
    : template === "order_status_update"
      ? `Your order is ${status.toLowerCase()}`
      : "We received your order";
  const intro = template === "payment_confirmation"
    ? "Thank you. We have confirmed your payment."
    : template === "order_status_update"
      ? `There is an update to your order: <strong>${escapeHtml(status)}</strong>.`
      : "Thank you for shopping with us. Your order has been received.";
  const html = `<!doctype html><html><body style="margin:0;background:#f4f7fa;font-family:Arial,sans-serif;color:#001830;padding:32px 12px"><div style="max-width:600px;margin:auto;background:#fff;border-radius:14px;padding:32px"><p style="color:#00A8E8;font-weight:bold;letter-spacing:2px">${storeName}</p><h1 style="font-size:24px">${title}</h1><p>Hello ${greetingName},</p><p>${intro}</p><div style="background:#f4f7fa;padding:18px;border-radius:10px;margin:24px 0"><p style="margin:0 0 8px">Order <strong>#${orderNumber}</strong></p><p style="margin:0">Order total <strong>${escapeHtml(total)}</strong></p></div>${invoiceLine}<p>If you have questions, reply to this email or contact ${storeName}.</p><p style="color:#64748b;font-size:12px;margin-top:32px">This is a transactional message about your order.</p></div></body></html>`;
  return { subject: `${title} · ${store?.name ?? "Your order"}`, html };
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (!cronSecret || req.headers.get("x-cron-secret") !== cronSecret) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!supabase || !resendApiKey || !emailFrom) {
    return Response.json({ error: "Email service is not configured" }, { status: 503 });
  }

  const { data: queued, error: queueError } = await supabase
    .from("notification_queue")
    .select("id,store_id,recipient,template_key,payload,attempts")
    .eq("channel", "email")
    .eq("status", "queued")
    .lte("scheduled_for", new Date().toISOString())
    .order("created_at", { ascending: true })
    .limit(20);

  if (queueError) return Response.json({ error: queueError.message }, { status: 500 });

  let sent = 0;
  let failed = 0;

  for (const item of queued ?? []) {
    const { data: claimed } = await supabase
      .from("notification_queue")
      .update({ status: "processing", attempts: item.attempts + 1, last_error: null })
      .eq("id", item.id)
      .eq("status", "queued")
      .select("id")
      .maybeSingle();
    if (!claimed) continue;

    try {
      const orderId = item.payload?.order_id;
      if (!orderId) throw new Error("Notification is missing order_id");

      const [{ data: order, error: orderError }, { data: store, error: storeError }, { data: invoice }] = await Promise.all([
        supabase.from("orders").select("id,order_number,status,payment_status,currency,grand_total,customer_email,customer_id").eq("id", orderId).eq("store_id", item.store_id).single(),
        supabase.from("stores").select("name,support_email,support_phone").eq("id", item.store_id).single(),
        supabase.from("invoices").select("invoice_number").eq("order_id", orderId).maybeSingle(),
      ]);
      if (orderError) throw orderError;
      if (storeError) throw storeError;

      let customerName = "";
      if (order.customer_id) {
        const { data: customer } = await supabase.from("customers").select("first_name,last_name").eq("id", order.customer_id).maybeSingle();
        customerName = [customer?.first_name, customer?.last_name].filter(Boolean).join(" ");
      }
      const emailOrder = { ...order, customer_name: customerName };
      const rendered = renderEmail(item.template_key, store, emailOrder, invoice);
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendApiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: emailFrom, to: [item.recipient], subject: rendered.subject, html: rendered.html }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message ?? `Resend returned ${response.status}`);

      await supabase.from("notification_queue").update({
        status: "sent",
        sent_at: new Date().toISOString(),
        provider_message_id: result.id ?? null,
        last_error: null,
      }).eq("id", item.id);
      sent++;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown email delivery error";
      const exhausted = item.attempts + 1 >= 10;
      await supabase.from("notification_queue").update({
        status: exhausted ? "failed" : "queued",
        scheduled_for: new Date(Date.now() + Math.min(60, 2 ** (item.attempts + 1)) * 60_000).toISOString(),
        last_error: message.slice(0, 1000),
      }).eq("id", item.id);
      failed++;
    }
  }

  return Response.json({ processed: sent + failed, sent, failed });
});
