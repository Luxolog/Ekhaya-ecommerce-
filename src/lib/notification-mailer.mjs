function nonEmpty(value) {
  return typeof value === "string" && value.trim().length > 0;
}
function validPort(value) {
  const port = Number(value);
  return Number.isInteger(port) && port >= 1 && port <= 65535 ? port : null;
}
export function resolveNotificationMailer({ storeConfig = null, decryptedPassword = null, env = process.env } = {}) {
  const storePort = validPort(storeConfig?.port);
  if (
    storeConfig?.connection_status === "verified" &&
    nonEmpty(storeConfig.host) && storePort &&
    nonEmpty(storeConfig.username) && nonEmpty(decryptedPassword) &&
    nonEmpty(storeConfig.from_name) && nonEmpty(storeConfig.from_email)
  ) {
    return {
      source: "store", host: storeConfig.host.trim(), port: storePort,
      secure: storeConfig.secure_mode === "ssl",
      requireTLS: storeConfig.secure_mode === "starttls",
      user: storeConfig.username.trim(), password: decryptedPassword,
      from: { name: storeConfig.from_name.trim(), address: storeConfig.from_email.trim() },
      replyTo: nonEmpty(storeConfig.reply_to) ? storeConfig.reply_to.trim() : undefined,
    };
  }
  const platformPort = validPort(env.DEPLOYMENT_SMTP_PORT || "465");
  if (
    nonEmpty(env.DEPLOYMENT_SMTP_HOST) && platformPort &&
    nonEmpty(env.DEPLOYMENT_SMTP_USER) && nonEmpty(env.DEPLOYMENT_SMTP_PASSWORD)
  ) {
    return {
      source: "platform", host: env.DEPLOYMENT_SMTP_HOST.trim(), port: platformPort,
      secure: platformPort === 465, requireTLS: platformPort === 587,
      user: env.DEPLOYMENT_SMTP_USER.trim(), password: env.DEPLOYMENT_SMTP_PASSWORD,
      from: { name: "Ekhaya Hub | Ekhaya Technologies", address: "hello@ekhayatech.co.za" },
      replyTo: undefined,
    };
  }
  return null;
}
