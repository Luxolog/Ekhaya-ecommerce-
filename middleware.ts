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

function normalizeHost(value: string | null): string {
  return (value ?? "")
    .split(",")[0]
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    .replace(/:\d+$/, "")
    .replace(/\.$/, "");
}

export async function middleware(request: NextRequest) {
  // Proxy headers can differ between hosting layers. Try each original-host
  // candidate rather than trusting a single header and silently missing a store.
  const hostCandidates = [
    normalizeHost(request.headers.get("x-forwarded-host")),
    normalizeHost(request.headers.get("host")),
    normalizeHost(request.nextUrl.hostname),
  ].filter((host, index, hosts) => host.length > 0 && hosts.indexOf(host) === index);

  const platformHosts = (
    process.env.PLATFORM_HOSTNAMES || "digital.ekhayatech.co.za"
  )
    .split(",")
    .map((value) => normalizeHost(value))
    .filter(Boolean);

  const isPlatformHost = (hostname: string) =>
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.endsWith(".vercel.app") ||
    platformHosts.includes(hostname);

  const pathname = request.nextUrl.pathname;

  if (
    pathname === "/api/contact" &&
    (request.method === "OPTIONS" || request.method === "POST")
  ) {
    return NextResponse.next();
  }

  const isReserved = RESERVED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/")
  );

  if (
    !isReserved &&
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    for (const hostname of hostCandidates) {
      if (isPlatformHost(hostname)) continue;

      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/resolve_store_domain`,
          {
            method: "POST",
            headers: {
              apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
              Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ p_domain: hostname }),
            cache: "no-store",
          }
        );

        if (!response.ok) continue;

        const slug = (await response.json()) as string | null;
        if (typeof slug !== "string" || slug.length === 0) continue;

        // Rewrite internally: visitors stay on their merchant's custom domain,
        // and the shared platform homepage is not exposed at that domain.
        const url = request.nextUrl.clone();
        url.pathname = `/s/${slug}${pathname === "/" ? "" : pathname}`;
        return NextResponse.rewrite(url);
      } catch {
        // Try the next host candidate; a failed lookup must not break the platform.
      }
    }
  }

  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
