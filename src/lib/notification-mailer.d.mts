export interface StoreSmtpConfig {
  connection_status?: string | null;
  host?: string | null;
  port?: number | string | null;
  secure_mode?: string | null;
  username?: string | null;
  from_name?: string | null;
  from_email?: string | null;
  reply_to?: string | null;
}
export interface NotificationMailer {
  source: "store" | "platform";
  host: string;
  port: number;
  secure: boolean;
  requireTLS: boolean;
  user: string;
  password: string;
  from: { name: string; address: string };
  replyTo?: string;
}
export function resolveNotificationMailer(args?: {
  storeConfig?: StoreSmtpConfig | null;
  decryptedPassword?: string | null;
  env?: Record<string, string | undefined>;
}): NotificationMailer | null;
