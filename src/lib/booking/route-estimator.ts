import "server-only";

export type RouteEstimate = {
  driveMinutes: number;
  provider: string;
  reference: string;
};

/**
 * Server-side route estimator contract.
 * This deliberately fails closed until a route provider is configured.
 * Do not accept estimates from browser requests or use straight-line distance.
 */
export async function estimateAppointmentTravel(
  originAddress: string,
  destinationAddress: string
): Promise<RouteEstimate> {
  const endpoint = process.env.BOOKING_ROUTE_ESTIMATOR_URL;
  const token = process.env.BOOKING_ROUTE_ESTIMATOR_TOKEN;

  if (!endpoint || !token) {
    throw new Error("Travel estimation is not configured.");
  }
  let endpointUrl: URL;
  try {
    endpointUrl = new URL(endpoint);
  } catch {
    throw new Error("Travel estimation endpoint is invalid.");
  }
  if (endpointUrl.protocol !== "https:" || endpointUrl.username || endpointUrl.password) {
    throw new Error("Travel estimation endpoint must use HTTPS without embedded credentials.");
  }
  if (originAddress.trim().length < 8 || destinationAddress.trim().length < 8) {
    throw new Error("A valid origin and destination address are required.");
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      origin: originAddress.trim(),
      destination: destinationAddress.trim(),
      mode: "driving",
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) throw new Error("Route estimate provider failed.");
  const data = await response.json() as {
    duration_minutes?: unknown;
    provider?: unknown;
    reference?: unknown;
  };
  const driveMinutes = Number(data.duration_minutes);
  const provider = String(data.provider ?? "").trim();
  const reference = String(data.reference ?? "").trim();

  if (!Number.isInteger(driveMinutes) || driveMinutes < 0 || driveMinutes > 600 ||
      !provider || !reference) {
    throw new Error("Route estimate provider returned invalid data.");
  }
  return { driveMinutes, provider, reference };
}
