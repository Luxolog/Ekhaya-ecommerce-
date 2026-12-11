import { handleSchedule } from "@vercel/schedules";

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

// Private Vercel Schedules entry point. The schedule trigger, not a public HTTP
// endpoint, invokes this handler.
export const maxDuration = 60;

export const POST = handleSchedule(async () => {
  // Preview schedules must never process merchant billing or notifications.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") return;

  const deploymentHost = process.env.VERCEL_URL;
  const cronSecret = process.env.CRON_SECRET;
  if (!deploymentHost || !cronSecret) {
    throw new Error("Commerce worker requires VERCEL_URL and CRON_SECRET.");
  }

  const baseUrl = `https://${deploymentHost}`;
  const results = await Promise.all([
    invokeWorkerTarget(baseUrl, cronSecret, "payfast-reconciliation", "/api/cron/payfast-reconciliation", "GET"),
    invokeWorkerTarget(baseUrl, cronSecret, "notification-dispatch", "/api/notifications/dispatch", "POST"),
    invokeWorkerTarget(baseUrl, cronSecret, "subscription-expiry", "/api/cron/subscription-expiry", "GET"),
  ]);
  const failed = results.filter((result) => !result.ok);
  if (failed.length) {
    throw new Error(
      "Commerce worker tasks failed: " +
        failed.map((result) => `${result.name} returned HTTP ${result.status}`).join("; "),
    );
  }
  console.info("Ekhaya Hub commerce worker completed", results);
});
