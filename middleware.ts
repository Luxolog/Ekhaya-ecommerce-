import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

const RESERVED_PREFIXES = [
  "/api",
  "/_next",
  "/dashboard",
  "/login",
  "/signup",
  "/auth",
  "/s",
];

function normalizeHostHeader(value: string | null): string[] {
  return (value || "")
    .split(",")
    .map((host) => host.trim().split(":")[0].toLowerCase().replace(/\.$/, ""))
    .filter(Boolean);
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  const platformHosts = (
    process.env.PLATFORM_HOSTNAMES ||
    "digital.ekhayatech.co.za,hub.ekhayatech.co.za,localhost,127.0.0.1"
  )
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);

  const hostCandidates = [
    ...normalizeHostHeader(request.headers.get("host")),
    ...normalizeHostHeader(request.headers.get("x-forwarded-host")),
  ].filter((host, index, all) => all.indexOf(host) === index);

  const requestHost =
    normalizeHostHeader(request.headers.get("x-forwarded-host"))[0] ??
    normalizeHostHeader(request.headers.get("host"))[0] ??
    request.nextUrl.hostname.toLowerCase();

  const isPlatformRequest =
    platformHosts.includes(requestHost) ||
    requestHost.endsWith(".vercel.app") ||
    requestHost === "localhost" ||
    requestHost === "127.0.0.1";
  const isAdminPath = ["/dashboard", "/login", "/signup", "/auth"].some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/"),
  );

  // Admin/login pages always live on Ekhaya Digital's platform host.
  // If opened from a merchant custom domain, preserve path and query while
  // redirecting to the platform domain; merchant domains serve public pages only.
  if (!isPlatformRequest && isAdminPath) {
    const url = request.nextUrl.clone();
    url.host = "digital.ekhayatech.co.za";
    url.protocol = "https:";
    return NextResponse.redirect(url, 308);
  }

  if (
    pathname === "/api/contact" &&
    (request.method === "OPTIONS" || request.method === "POST")
  ) {
    return NextResponse.next();
  }

  const isReserved = RESERVED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/"),
  );

  if (isReserved) return updateSession(request);

  const platformHosts = (
    process.env.PLATFORM_HOSTNAMES ||
    "digital.ekhayatech.co.za,hub.ekhayatech.co.za,localhost,127.0.0.1"
  )
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);

  // Vercel may expose the deployment host in one header and the visitor's
  // custom domain in another. Check both rather than trusting a single header.
  const hostCandidates = [
    ...normalizeHostHeader(request.headers.get("host")),
    ...normalizeHostHeader(request.headers.get("x-forwarded-host")),
  ].filter((host, index, all) => all.indexOf(host) === index);

  const customHosts = hostCandidates.filter(
    (host) =>
      host !== "localhost" &&
      host !== "127.0.0.1" &&
      !host.endsWith(".vercel.app") &&
      !platformHosts.includes(host),
  );

  if (customHosts.length === 0) return updateSession(request);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return new NextResponse("Merchant domain routing is temporarily unavailable.", {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  for (const hostname of customHosts) {
    try {
      const response = await fetch(
        `${supabaseUrl}/rest/v1/rpc/resolve_store_domain`,
        {
          method: "POST",
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ p_domain: hostname }),
          cache: "no-store",
        },
      );

      if (!response.ok) continue;

      const slug = (await response.json()) as string | null;
      if (typeof slug !== "string" || !slug.trim()) continue;

      const url = request.nextUrl.clone();
      url.pathname = `/s/${slug}${pathname === "/" ? "" : pathname}`;
      return NextResponse.rewrite(url);
    } catch {
      // Try the next candidate host; report unavailable only if none resolve.
    }
  }

  return new NextResponse("This domain is not connected to a published store.", {
    status: 404,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
