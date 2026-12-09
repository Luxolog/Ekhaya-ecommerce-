import { createHash } from "node:crypto";

export function payFastUrlEncode(value) {
  return encodeURIComponent(String(value).trim())
    .replace(/%20/g, "+")
    .replace(/[!'()*]/g, (character) => "%" + character.charCodeAt(0).toString(16).toUpperCase());
}

export function payFastItnEncode(value) {
  return encodeURIComponent(String(value))
    .replace(/%20/g, "+")
    .replace(/[!'()*]/g, (character) => "%" + character.charCodeAt(0).toString(16).toUpperCase());
}

export function createPayFastSignature(fields, passphrase) {
  const body = Object.entries(fields)
    .filter(([, value]) => value !== "")
    .map(([key, value]) => `${key}=${payFastUrlEncode(value)}`)
    .join("&");
  return createHash("md5")
    .update(`${body}&passphrase=${payFastUrlEncode(passphrase)}`)
    .digest("hex");
}

function ipv4ToInt(ip) {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part) || Number(part) > 255) return null;
    value = (value * 256 + Number(part)) >>> 0;
  }
  return value >>> 0;
}

export function isIPv4InCidr(ip, cidr) {
  const [network, bitsText] = cidr.split("/");
  const address = ipv4ToInt(ip);
  const base = ipv4ToInt(network);
  const bits = Number(bitsText);
  if (address === null || base === null || !Number.isInteger(bits) || bits < 0 || bits > 32) return false;
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return (address & mask) === (base & mask);
}

export function parseUniquePayFastForm(raw) {
  const params = new URLSearchParams(raw);
  const data = Object.create(null);
  let count = 0;
  for (const [key, value] of params.entries()) {
    count += 1;
    if (!key || key.length > 100 || value.length > 4096 || Object.prototype.hasOwnProperty.call(data, key)) {
      return null;
    }
    data[key] = value;
  }
  if (count < 1 || count > 40) return null;
  return { params, data };
}
