import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function safeEqualHex(expected: string, supplied: string) {
  if (!/^[a-f0-9]{64}$/i.test(supplied)) return false;
  const left = Buffer.from(expected, "hex");
  const right = Buffer.from(supplied, "hex");
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Authenticate and consume a one-time HMAC nonce for a server-to-server owner GET. */
export async function authorizeOwnerPortalGet(request: Request) {
  const secret = process.env.EKHAYA_OWNER_PORTAL_API_SECRET;
  if (!secret) return NextResponse.json({ error: "Owner integration is not configured." }, { status: 503 });

  const timestamp = request.headers.get("x-ekhaya-timestamp") ?? "";
  const nonce = request.headers.get("x-ekhaya-nonce") ?? "";
  const supplied = request.headers.get("x-ekhaya-signature") ?? "";
  const seconds = Number(timestamp);
  const now = Math.floor(Date.now() / 1000);
  if (!/^\\d{10}$/.test(timestamp) || !Number.isSafeInteger(seconds) ||
      Math.abs(now - seconds) > 300 || !uuidPattern.test(nonce)) {
    return NextResponse.json({ error: "Invalid or expired integration signature." }, { status: 401 });
  }

  const url = new URL(request.url);
  const signedPath = url.pathname + url.search;
  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${nonce}.GET.${signedPath}`)
    .digest("hex");
  if (!safeEqualHex(expected, supplied)) {
    return NextResponse.json({ error: "Invalid integration signature." }, { status: 401 });
  }

  try {
    const admin = createAdminClient();
    await admin.from("owner_integration_nonces").delete().lt("expires_at", new Date().toISOString());
    const { error } = await admin.from("owner_integration_nonces").insert({
      nonce,
      integration_name: "ekhaya-owner-portal",
      expires_at: new Date((seconds + 600) * 1000).toISOString(),
    });
    if (error) return NextResponse.json({ error: "Integration request was already used or could not be verified." }, { status: 409 });
    return null;
  } catch {
    return NextResponse.json({ error: "Owner integration authentication is unavailable." }, { status: 503 });
  }
}
