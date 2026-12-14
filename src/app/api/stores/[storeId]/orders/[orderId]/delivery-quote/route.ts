import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ storeId: string; orderId: string }> }) {
  const { storeId, orderId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

  const body = await request.json().catch(() => null) as { fee?: unknown; paymentMethod?: unknown } | null;
  const fee = Number(body?.fee);
  const paymentMethod = body?.paymentMethod;
  if (!Number.isFinite(fee) || fee < 0 || fee > 100000 || !["payfast", "eft"].includes(String(paymentMethod))) {
    return NextResponse.json({ error: "Enter a valid delivery fee and choose an available payment method." }, { status: 400 });
  }

  const { data, error } = await (supabase as any).rpc("confirm_store_delivery_quote", {
    p_order_id: orderId,
    p_store_id: storeId,
    p_delivery_fee: Math.round(fee * 100) / 100,
    p_payment_method: paymentMethod as string,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const confirmed = Array.isArray(data) ? data[0] : data;
  if (!confirmed?.order_id) return NextResponse.json({ error: "The delivery fee could not be confirmed." }, { status: 400 });

  const admin = createAdminClient();
  const [{ data: order }, { data: store }] = await Promise.all([
    admin.from("orders").select("id,order_number,customer_email,grand_total,shipping_total,currency").eq("id", orderId).eq("store_id", storeId).maybeSingle(),
    admin.from("stores").select("name,slug").eq("id", storeId).maybeSingle(),
  ]);
  if (!order || !store) return NextResponse.json({ error: "The order was updated, but its payment link could not be prepared." }, { status: 500 });

  if (paymentMethod === "eft") {
    const { data: recorded, error: recordError } = await supabase.rpc("record_storefront_eft_order", {
      p_order_id: orderId,
      p_store_slug: store.slug,
    });
    if (recordError || recorded !== true) {
      return NextResponse.json({ error: "The delivery fee was saved, but EFT instructions could not be prepared. Please retry from the order page." }, { status: 500 });
    }
  }

  const configuredBase = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  const baseUrl = new URL(configuredBase);
  const appBase = baseUrl.origin + baseUrl.pathname.replace(/\/+$/, "");
  const paymentUrl = `${appBase}/s/${store.slug}/pay/${orderId}`;
  const host = process.env.CONTACT_SMTP_HOST || process.env.DEPLOYMENT_SMTP_HOST;
  const smtpUser = process.env.CONTACT_SMTP_USER || process.env.DEPLOYMENT_SMTP_USER;
  const pass = process.env.CONTACT_SMTP_PASS || process.env.DEPLOYMENT_SMTP_PASSWORD;
  const port = Number(process.env.CONTACT_SMTP_PORT || process.env.DEPLOYMENT_SMTP_PORT || 465);
  const from = process.env.CONTACT_FROM_EMAIL || "hello@ekhayatech.co.za";
  let emailSent = false;

  if (host && smtpUser && pass && Number.isInteger(port)) {
    try {
      const transporter = nodemailer.createTransport({
        host, port, secure: port === 465, requireTLS: port !== 465,
        auth: { user: smtpUser, pass },
        connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000,
      });
      await transporter.sendMail({
        from: { name: store.name, address: from },
        to: order.customer_email,
        replyTo: from,
        subject: `Delivery fee confirmed — Order #${order.order_number}`,
        text: [
          `Hello,`,
          `${store.name} has confirmed the delivery fee for order #${order.order_number}.`,
          `Delivery fee: ${order.currency} ${Number(order.shipping_total).toFixed(2)}`,
          `Total due: ${order.currency} ${Number(order.grand_total).toFixed(2)}`,
          "",
          `Complete your payment securely here: ${paymentUrl}`,
          "",
          "Your order remains unpaid until payment is confirmed.",
        ].join("\n"),
      });
      emailSent = true;
    } catch (mailError) {
      console.error("Delivery quote email failed", mailError);
    }
  }

  return NextResponse.json({ success: true, emailSent, paymentUrl, orderNumber: order.order_number });
}
