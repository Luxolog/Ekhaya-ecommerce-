import "server-only";
import nodemailer from "nodemailer";

export async function sendStoreCustomerEmail({ to, subject, text, replyTo }: { to: string; subject: string; text: string; replyTo?: string }) {
  const host = process.env.CONTACT_SMTP_HOST || process.env.DEPLOYMENT_SMTP_HOST;
  const user = process.env.CONTACT_SMTP_USER || process.env.DEPLOYMENT_SMTP_USER;
  const pass = process.env.CONTACT_SMTP_PASS || process.env.DEPLOYMENT_SMTP_PASSWORD;
  const port = Number(process.env.CONTACT_SMTP_PORT || process.env.DEPLOYMENT_SMTP_PORT || 465);
  const from = process.env.CONTACT_FROM_EMAIL || "hello@ekhayatech.co.za";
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
