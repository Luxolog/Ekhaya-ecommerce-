type WorkerResult = { name: string; status: number; ok: boolean };

async function invokeWorkerTarget(
  baseUrl: string,
  secret: string,
  name: string,
  path: string,
  method: "GET" | "POST",
): Promise<WorkerResult> {
  const response = await fetch(baseUrl + path, {
    method,
    headers: { authorization: `Bearer ${secret}` },
    cache: "no-store",
    signal: AbortSignal.timeout(55_000),
  });
  return { name, status: response.status, ok: response.ok };
}

// Vercel Schedules calls this route using HTTP POST. Keep it protected with
// CRON_SECRET because path targets are routable (unlike private function targets).
export const maxDuration = 60;

export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  if (!cronSecret || authorization !== `Bearer ${cronSecret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Preview schedules must never process merchant billing or notifications.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
    return Response.json({ ok: true, skipped: "preview environment" });
  }

  const deploymentHost = process.env.VERCEL_URL;
  if (!deploymentHost) {
    return Response.json({ error: "Missing VERCEL_URL" }, { status: 500 });
  }

  const baseUrl = `https://${deploymentHost}`;
  const results = await Promise.all([
    invokeWorkerTarget(baseUrl, cronSecret, "payfast-reconciliation", "/api/cron/payfast-reconciliation", "GET"),
    invokeWorkerTarget(baseUrl, cronSecret, "notification-dispatch", "/api/notifications/dispatch", "POST"),
    invokeWorkerTarget(baseUrl, cronSecret, "subscription-expiry", "/api/cron/subscription-expiry", "GET"),
  ]);
  const failed = results.filter((result) => !result.ok);
  if (failed.length) {
    console.error("Ekhaya Hub commerce worker tasks failed", failed);
    return Response.json({ ok: false, results }, { status: 502 });
  }

  console.info("Ekhaya Hub commerce worker completed", results);
  return Response.json({ ok: true, results });
}
