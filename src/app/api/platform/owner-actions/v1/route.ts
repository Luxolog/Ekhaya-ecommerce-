import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
const API_PATH = "/api/platform/owner-actions/v1";

type OwnerAction = "merchant.suspend" | "merchant.reactivate" | "store.unpublish" | "store.restore";

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function POST(request: Request) {
  const secret = process.env.EKHAYA_OWNER_PORTAL_API_SECRET;
  if (!secret) return NextResponse.json({ error: "Owner integration is not configured." }, { status: 503 });

  const timestamp = request.headers.get("x-ekhaya-timestamp") ?? "";
  const nonce = request.headers.get("x-ekhaya-nonce") ?? "";
  const signature = request.headers.get("x-ekhaya-signature") ?? "";
  if (!/^\d{10}$/.test(timestamp) || !/^[a-f0-9-]{32,64}$/i.test(nonce) || !/^[a-f0-9]{64}$/i.test(signature)) {
    return unauthorized();
  }
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return unauthorized();

  const rawBody = await request.text();
  if (!rawBody || rawBody.length > 16000) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  const bodyHash = createHash("sha256").update(rawBody).digest("hex");
  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${nonce}.POST.${API_PATH}.${bodyHash}`)
    .digest();
  const supplied = Buffer.from(signature, "hex");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return unauthorized();

  let payload: {
    action?: OwnerAction;
    merchantId?: string;
    storeId?: string;
    actorUserId?: string;
    reason?: string;
    requestId?: string;
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const allowedActions: OwnerAction[] = ["merchant.suspend", "merchant.reactivate", "store.unpublish", "store.restore"];
  if (!payload.action || !allowedActions.includes(payload.action)
      || !isUuid(payload.merchantId) || !isUuid(payload.actorUserId) || !isUuid(payload.requestId)
      || typeof payload.reason !== "string" || payload.reason.trim().length < 10 || payload.reason.trim().length > 1000) {
    return NextResponse.json({ error: "Action, target, actor and a reason of 10–1,000 characters are required." }, { status: 400 });
  }

  const isStoreAction = payload.action.startsWith("store.");
  if (isStoreAction && !isUuid(payload.storeId)) return NextResponse.json({ error: "A valid store ID is required." }, { status: 400 });
  if (!isStoreAction && payload.storeId) return NextResponse.json({ error: "Merchant actions must not include a store ID." }, { status: 400 });

  try {
    const admin = createAdminClient();
    const now = new Date();
    const cleanup = await admin.from("owner_portal_api_nonces").delete().lt("expires_at", now.toISOString());
    if (cleanup.error) throw cleanup.error;
    const nonceResult = await admin.from("owner_portal_api_nonces").insert({
      nonce,
      expires_at: new Date(now.getTime() + 5 * 60 * 1000).toISOString(),
    });
    if (nonceResult.error?.code === "23505") return unauthorized();
    if (nonceResult.error) throw nonceResult.error;

    const targetId = isStoreAction ? payload.storeId! : payload.merchantId!;
    const targetType = isStoreAction ? "store" : "merchant";
    let previousState: Record<string, unknown>;
    let newState: Record<string, unknown>;

    if (isStoreAction) {
      const { data: store, error } = await admin.from("stores")
        .select("id,owner_user_id,status")
        .eq("id", targetId)
        .eq("owner_user_id", payload.merchantId)
        .maybeSingle();
      if (error) throw error;
      if (!store) return NextResponse.json({ error: "Store not found for this merchant." }, { status: 404 });

      if (payload.action === "store.unpublish") {
        if (store.status !== "published") return NextResponse.json({ error: "Only a published store can be unpublished." }, { status: 409 });
        previousState = { status: store.status };
        newState = { status: "draft" };
      } else {
        if (store.status === "published") return NextResponse.json({ error: "This store is already published." }, { status: 409 });
        const { data: previousAction, error: previousError } = await admin.from("owner_portal_admin_actions")
          .select("action,previous_state")
          .eq("target_type", "store")
          .eq("target_id", targetId)
          .in("action", ["store.unpublish", "store.restore"])
          .eq("outcome", "success")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (previousError) throw previousError;
        const previous = previousAction?.previous_state as Record<string, unknown> | null;
        if (previousAction?.action !== "store.unpublish" || !previous || typeof previous.status !== "string") {
          return NextResponse.json({ error: "No current owner unpublish action exists to restore this store." }, { status: 409 });
        }
        previousState = { status: store.status };
        newState = { status: previous.status };
      }
    } else {
      const { data, error } = await admin.auth.admin.getUserById(targetId);
      if (error || !data.user) return NextResponse.json({ error: "Merchant account not found." }, { status: 404 });
      const currentlyBanned = Boolean(data.user.banned_until && Date.parse(data.user.banned_until) > Date.now());
      previousState = { bannedUntil: data.user.banned_until ?? null };
      newState = { accountStatus: payload.action === "merchant.suspend" ? "suspended" : "active" };
      if (payload.action === "merchant.suspend" && currentlyBanned) {
        return NextResponse.json({ error: "Merchant account is already suspended." }, { status: 409 });
      }
      if (payload.action === "merchant.reactivate" && !currentlyBanned) {
        return NextResponse.json({ error: "Merchant account is not currently suspended." }, { status: 409 });
      }
    }

    const { data: audit, error: auditError } = await admin.from("owner_portal_admin_actions")
      .insert({
        request_id: payload.requestId,
        actor_user_id: payload.actorUserId,
        action: payload.action,
        target_type: targetType,
        target_id: targetId,
        reason: payload.reason.trim(),
        previous_state: previousState,
        new_state: newState,
        outcome: "pending",
      })
      .select("id")
      .single();
    if (auditError?.code === "23505") return NextResponse.json({ error: "This action request has already been processed." }, { status: 409 });
    if (auditError || !audit) throw auditError ?? new Error("Could not create the owner action audit record.");

    let mutationError: { message?: string } | null = null;
    if (payload.action === "merchant.suspend" || payload.action === "merchant.reactivate") {
      const { error } = await admin.auth.admin.updateUserById(targetId, {
        ban_duration: payload.action === "merchant.suspend" ? "876000h" : "none",
      });
      mutationError = error;
    } else {
      const expectedStatus = previousState.status;
      const targetStatus = newState.status;
      const { data, error } = await admin.from("stores")
        .update({ status: targetStatus })
        .eq("id", targetId)
        .eq("owner_user_id", payload.merchantId)
        .eq("status", expectedStatus)
        .select("id")
        .maybeSingle();
      mutationError = error ?? (!data ? { message: "Store state changed before the action could be applied." } : null);
    }

    if (mutationError) {
      await admin.from("owner_portal_admin_actions")
        .update({ outcome: "failed", error_code: "mutation_failed", completed_at: new Date().toISOString() })
        .eq("id", audit.id);
      return NextResponse.json({ error: "The requested owner action could not be applied." }, { status: 409 });
    }

    const completedAt = new Date().toISOString();
    const { error: completionError } = await admin.from("owner_portal_admin_actions")
      .update({ outcome: "success", completed_at: completedAt })
      .eq("id", audit.id);
    if (completionError) {
      return NextResponse.json({
        success: true,
        auditWarning: "The action was applied, but its completion status could not be updated in the audit record.",
        actionId: audit.id,
        action: payload.action,
        targetId,
        previousState,
        newState,
      }, { headers: { "Cache-Control": "no-store" } });
    }

    return NextResponse.json({
      success: true,
      actionId: audit.id,
      action: payload.action,
      targetId,
      previousState,
      newState,
      completedAt,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Owner action service is temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
