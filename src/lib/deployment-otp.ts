import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import nodemailer from "nodemailer";

export const DEPLOYMENT_APPROVERS = ["gozongo@live.com", "luxolog@ekhayatech.co.za"] as const;
export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const ALLOWED_DEPLOYMENT_PROJECTS = ["ekhaya-hub", "ekhaya-commerce-platform"] as const;

export function isDeploymentApprover(email?: string | null) {
  return !!email && DEPLOYMENT_APPROVERS.includes(email.toLowerCase() as typeof DEPLOYMENT_APPROVERS[number]);
}

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing server environment variable: ${name}`);
  return value;
}

export function createDeploymentOtp() {
  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  return { code, hash: hashDeploymentOtp(code) };
}

export function hashDeploymentOtp(code: string) {
  return createHmac("sha256", required("DEPLOYMENT_OTP_PEPPER")).update(code).digest("hex");
}

export function verifyDeploymentOtp(code: string, expectedHash: string) {
  if (!/^\d{6}$/.test(code)) return false;
  const actual = Buffer.from(hashDeploymentOtp(code), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function sendDeploymentOtp(input: {
  code: string; project: string; commit: string; requestId: string;
}) {
  const host = process.env.DEPLOYMENT_SMTP_HOST || "mail.ekhayatech.co.za";
  const port = Number(process.env.DEPLOYMENT_SMTP_PORT || "465");
  const user = process.env.DEPLOYMENT_SMTP_USER || "support@ekhayatech.co.za";
  const pass = required("DEPLOYMENT_SMTP_PASSWORD");
  if (port !== 465) throw new Error("Deployment SMTP must use SSL port 465.");
  const transporter = nodemailer.createTransport({
    host, port, secure: true, auth: { user, pass },
    connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000,
  });
  await transporter.sendMail({
    from: { name: "Ekhaya Technologies Deployment Security", address: user },
    to: [...DEPLOYMENT_APPROVERS],
    subject: "Ekhaya production deployment approval code",
    text: [
      "A production deployment approval was requested.",
      `Project: ${input.project}`,
      `Commit: ${input.commit}`,
      `Request: ${input.requestId}`,
      `One-time code: ${input.code}`,
      "This code expires in 10 minutes and can be used once.",
      "Enter APPROVE and this code in the release approval process.",
      "If you did not request this, do not share the code.",
    ].join("\n"),
  });
}
