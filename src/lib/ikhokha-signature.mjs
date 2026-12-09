import { createHmac, timingSafeEqual } from "node:crypto";

function escapeForSignature(value) {
  return value.replace(/[\\"']/g, "\\$&").replace(/\u0000/g, "\\0");
}

export function createIkoSignature(path, body, secret) {
  if (typeof path !== "string" || !path.startsWith("/")) throw new Error("A request path is required.");
  if (typeof secret !== "string" || !secret.trim()) throw new Error("iKhokha App Secret is not configured.");
  const payload = escapeForSignature(path + JSON.stringify(body));
  return createHmac("sha256", secret.trim()).update(payload, "utf8").digest("hex");
}

export function createIkoPathSignature(pathAndQuery, secret) {
  if (typeof pathAndQuery !== "string" || !pathAndQuery.startsWith("/")) throw new Error("A request path is required.");
  if (typeof secret !== "string" || !secret.trim()) throw new Error("iKhokha App Secret is not configured.");
  return createHmac("sha256", secret.trim()).update(escapeForSignature(pathAndQuery), "utf8").digest("hex");
}

export function verifyIkoSignature(path, body, secret, signature) {
  if (typeof signature !== "string" || !/^[a-f0-9]{64}$/i.test(signature.trim())) return false;
  try {
    const expected = Buffer.from(createIkoSignature(path, body, secret), "hex");
    const actual = Buffer.from(signature.trim().toLowerCase(), "hex");
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function verifyIkoWebhookSignature(callbackPath, payload, secret, signature) {
  const signedPayload = { ...payload };
  delete signedPayload.text;
  return verifyIkoSignature(callbackPath, signedPayload, secret, signature);
}
