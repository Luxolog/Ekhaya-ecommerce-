import { createHash, timingSafeEqual } from "node:crypto";

/** PayFast custom checkout encoding: spaces become + and reserved punctuation is uppercase-escaped. */
export function payFastEncode(value) {
  return encodeURIComponent(String(value).trim())
    .replace(/%20/g, "+")
    .replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
}

/** Custom checkout signatures preserve field insertion order (unlike the PayFast REST API signature). */
export function createPayFastPaymentSignature(fields, passphrase) {
  const body = Object.entries(fields)
    .filter(([, value]) => value !== "")
    .map(([key, value]) => `${key}=${payFastEncode(value)}`)
    .join("&");
  return createHash("md5")
    .update(passphrase ? `${body}&passphrase=${payFastEncode(passphrase)}` : body)
    .digest("hex");
}

export function isPayFastSignatureValid(received, expected) {
  const left = Buffer.from(String(received).toLowerCase());
  const right = Buffer.from(String(expected).toLowerCase());
  return left.length === right.length && timingSafeEqual(left, right);
}
