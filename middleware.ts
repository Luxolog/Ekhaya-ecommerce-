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

function normalizeHostname(value: string | null): string {
  return (value || "")
    .split(",")[0]
    .trim()
    .split(":")[0]
    .toLowerCase()
    .replace(/\\.$/, "");
}

export async function middleware(request: NextRequest) {
  // Vercel may forward the original custom domain separately from the internal host.
  const hostname = normalizeHostname(
    request.headers.get("x-forwarded-host") || request.headers.get("host"),
  );
  const platformHosts = (
    process.env.PLATFORM_HOSTNAMES || "digital.ekhayatech.co.za,localhost,127.0.0.1"
  )
    .split(",")
    .map((value) => normalizeHostname(value))
    .filter(Boolean);
  const isPlatformHost =
    hostname.endsWith(".vercel.app") || platformHosts.includes(hostname);
  const pathname = request.nextUrl.pathname;

  // Preserve public contact endpoint behavior for CORS preflight and POST requests.
  if (
    pathname === "/api/contact" &&
    (request.method === "OPTIONS" || request.method === "POST")
  ) {
    return NextResponse.next();
  }

  const isReserved = RESERVED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/"),
  );

  if (
    hostname &&
    !isPlatformHost &&
    !isReserved &&
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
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
        },
      );

      if (response.ok) {
        const slug = (await response.json()) as string | null;
        if (typeof slug === "string" && slug.trim()) {
          const url = request.nextUrl.clone();
          url.pathname = `/s/${slug}${pathname === "/" ? "" : pathname}`;
          return NextResponse.rewrite(url);
        }
      }
    } catch {
      // Keep normal platform routes available if domain resolution is unavailable.
    }
  }

  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
