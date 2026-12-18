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

export async function middleware(request: NextRequest) {
  const rawHost =
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    "";

  const hostname = rawHost
    .split(",")[0]
    .trim()
    .split(":")[0]
    .toLowerCase()
    .replace(/\.$/, "");

  const platformHosts = (
    process.env.PLATFORM_HOSTNAMES ||
    "digital.ekhayatech.co.za,hub.ekhayatech.co.za,ekhaya-hub.vercel.app"
  )
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

  const isPlatformHost =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.endsWith(".vercel.app") ||
    platformHosts.includes(hostname);

  const pathname = request.nextUrl.pathname;

  // Public contact requests must bypass session middleware so CORS preflight and POST responses remain intact.
  if (
    pathname === "/api/contact" &&
    (request.method === "OPTIONS" || request.method === "POST")
  ) {
    return NextResponse.next();
  }

  const isReserved = RESERVED_PREFIXES.some(
    (prefix) =>
      pathname === prefix || pathname.startsWith(prefix + "/")
  );

  if (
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
          cache: "force-cache",
          next: { revalidate: 60 },
        }
      );

      if (response.ok) {
        const slug = (await response.json()) as string | null;

        if (typeof slug === "string" && slug.length > 0) {
          const url = request.nextUrl.clone();
          url.pathname = `/s/${slug}${pathname === "/" ? "" : pathname}`;

          return NextResponse.rewrite(url);
        }
      }
    } catch {
      // A failed domain lookup must not break the platform's normal routes.
    }
  }

  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
