"use server";
import "server-only";
import { revalidatePath } from "next/cache";
import nodemailer from "nodemailer";
import { createClient } from "@/lib/supabase/server";
import { decryptSmtpPassword, encryptSmtpPassword } from "@/lib/smtp-vault";

type SmtpConfig = {
  host: string; port: number; secure_mode: "ssl" | "starttls" | "none";
  username: string; password_ciphertext: string; password_iv: string; password_auth_tag: string;
  connection_status: string; from_name: string; from_email: string; reply_to: string | null;
};
type RpcResult = { data: unknown; error: { message: string } | null };
type RpcClient = { rpc: (name: string, args: Record<string, unknown>) => Promise<RpcResult> };
function rpcClient(client: Awaited<ReturnType<typeof createClient>>) {
  return client as unknown as RpcClient;
}
function isSmtpConfig(value: unknown): value is SmtpConfig {
  return typeof value === "object" && value !== null &&
    "host" in value && "port" in value && "secure_mode" in value &&
    "username" in value && "password_ciphertext" in value &&
    "password_iv" in value && "password_auth_tag" in value;
}
async function access(storeId: string) {
  const s = await createClient();
  const { data: { user } } = await s.auth.getUser();
  if (!user) throw new Error("Please sign in.");
  const [{ data: store }, { data: member }] = await Promise.all([
    s.from("stores").select("id,owner_user_id").eq("id", storeId).maybeSingle(),
    s.from("store_members").select("role").eq("store_id", storeId).eq("user_id", user.id).maybeSingle(),
  ]);
  if (!store || (store.owner_user_id !== user.id && !["owner", "admin", "manager"].includes(member?.role ?? ""))) {
    throw new Error("You do not have permission to manage this store.");
  }
  return { user };
}
function transport(config: SmtpConfig, password: string) {
  return nodemailer.createTransport({
    host: config.host, port: config.port, secure: config.secure_mode === "ssl",
    requireTLS: config.secure_mode === "starttls",
    auth: { user: config.username, pass: password },
    connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000,
  });
}
async function loadConfig(storeId: string) {
  const supabase = await createClient();
  const { data, error } = await rpcClient(supabase).rpc("get_store_smtp_settings", { p_store_id: storeId });
  if (error) throw new Error("Could not load existing settings.");
  const config = Array.isArray(data) && isSmtpConfig(data[0]) ? data[0] : null;
  return { supabase, config };
}
export async function saveSmtpSettings(storeId: string, fd: FormData) {
  await access(storeId);
  const host = String(fd.get("host") ?? "").trim().toLowerCase();
  const port = Number(fd.get("port"));
  const mode = String(fd.get("secure_mode") ?? "starttls");
  const username = String(fd.get("username") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  const fromName = String(fd.get("from_name") ?? "").trim();
  const fromEmail = String(fd.get("from_email") ?? "").trim().toLowerCase();
  const reply = String(fd.get("reply_to") ?? "").trim().toLowerCase();
  const valid = (value: string) => /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(value);
  if (!host || host.length > 255 || !Number.isInteger(port) || port < 1 || port > 65535 ||
      !["ssl", "starttls", "none"].includes(mode) || !username || !fromName ||
      fromName.length > 100 || !valid(fromEmail) || (reply && !valid(reply))) {
    throw new Error("Check your SMTP details and sender email.");
  }
  const { supabase, config: old } = await loadConfig(storeId);
  if (!password && !old) throw new Error("Enter an SMTP password for the first save.");
  const secret = password ? encryptSmtpPassword(password) : {
    password_ciphertext: old!.password_ciphertext, password_iv: old!.password_iv,
    password_auth_tag: old!.password_auth_tag,
  };
  const { error } = await rpcClient(supabase).rpc("save_store_smtp_settings", {
    p_store_id: storeId, p_host: host, p_port: port, p_secure_mode: mode,
    p_username: username, p_password_ciphertext: secret.password_ciphertext,
    p_password_iv: secret.password_iv, p_password_auth_tag: secret.password_auth_tag,
    p_from_name: fromName, p_from_email: fromEmail, p_reply_to: reply || null,
  });
  if (error) throw new Error("Could not save SMTP settings.");
  revalidatePath(`/dashboard/stores/${storeId}/settings/email`);
}
export async function testSmtpConnection(storeId: string) {
  await access(storeId);
  const { supabase, config } = await loadConfig(storeId);
  if (!config) throw new Error("Save SMTP settings first.");
  try {
    await transport(config, decryptSmtpPassword(config)).verify();
    await rpcClient(supabase).rpc("update_store_smtp_test_status", {
      p_store_id: storeId, p_status: "verified", p_error: null,
    });
    revalidatePath(`/dashboard/stores/${storeId}/settings/email`);
  } catch {
    await rpcClient(supabase).rpc("update_store_smtp_test_status", {
      p_store_id: storeId, p_status: "failed", p_error: "Connection test failed; review SMTP settings.",
    });
    throw new Error("SMTP connection failed. Check host, port, security mode, username and app password.");
  }
}
export async function sendSmtpTestEmail(storeId: string) {
  const { user } = await access(storeId);
  const { config } = await loadConfig(storeId);
  if (!config || config.connection_status !== "verified" || !user.email) {
    throw new Error("Verify SMTP first and ensure your account has an email address.");
  }
  try {
    await transport(config, decryptSmtpPassword(config)).sendMail({
      from: { name: config.from_name, address: config.from_email },
      to: user.email, replyTo: config.reply_to || undefined,
      subject: "Your store email is connected",
      text: "This is a test email from your Ekhaya Hub store email settings.",
    });
  } catch {
    throw new Error("Test email could not be sent. Confirm your sender address is authorised by your provider.");
  }
}
