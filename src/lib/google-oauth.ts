import "server-only";
import { createCipheriv, randomBytes } from "node:crypto";

const env = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error("Missing Google OAuth environment variable: " + name);
  return value;
};

const scopes = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/business.manage",
  "https://www.googleapis.com/auth/webmasters",
  "https://www.googleapis.com/auth/content",
];

export const googleScopes = () => scopes;

export function googleRedirectUri() {
  // Google requires this value to match the OAuth client's Authorized redirect URI byte-for-byte.
  // Prefer the explicit OAuth callback setting in Render; use app URL only as a safe fallback.
  const explicit = process.env.GOOGLE_OAUTH_REDIRECT_URI?.trim();
  const fallbackBase = (process.env.NEXT_PUBLIC_APP_URL || process.env.RENDER_EXTERNAL_URL || "https://ekhaya-digital-staging.onrender.com").replace(/\/$/, "");
  const redirect = explicit || fallbackBase + "/api/google/callback";
  const parsed = new URL(redirect);
  if (parsed.protocol !== "https:" || parsed.pathname !== "/api/google/callback" || parsed.search || parsed.hash) {
    throw new Error("GOOGLE_OAUTH_REDIRECT_URI must be the HTTPS app callback URL ending /api/google/callback");
  }
  return parsed.toString();
}

export function googleOAuthUrl(state: string) {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", env("GOOGLE_OAUTH_CLIENT_ID"));
  url.searchParams.set("redirect_uri", googleRedirectUri());
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", scopes.join(" "));
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("state", state);
  return url.toString();
}

function encryptionKey() {
  const key = Buffer.from(env("GOOGLE_TOKEN_ENCRYPTION_KEY"), "hex");
  if (key.length !== 32) throw new Error("Google token key must be 64 hex chars");
  return key;
}

export function encryptGoogleToken(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv.toString("hex"), cipher.getAuthTag().toString("hex"), encrypted.toString("hex")].join(".");
}

export async function exchangeGoogleCode(code: string) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env("GOOGLE_OAUTH_CLIENT_ID"),
      client_secret: env("GOOGLE_OAUTH_CLIENT_SECRET"),
      redirect_uri: googleRedirectUri(),
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error_description || "Google token exchange failed");
  return data as { access_token: string; refresh_token?: string; expires_in: number; scope: string };
}

export async function googleUserInfo(token: string) {
  const response = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: { authorization: "Bearer " + token },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Google account profile fetch failed");
  return await response.json() as { email?: string; id?: string };
}
