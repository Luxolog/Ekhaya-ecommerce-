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

  if (
    pathname === "/api/contact" &&
    (request.method === "OPTIONS" || request.method === "POST")
  ) {
    return NextResponse.next();
  }

  const isReserved = RESERVED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/"),
  );

  if (hostname && !isPlatformHost && !isReserved) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    // Never silently serve the Ekhaya Digital platform homepage on a merchant
    // domain when domain resolution is misconfigured or unavailable.
    if (!supabaseUrl || !supabaseKey) {
      return new NextResponse("Merchant domain routing is temporarily unavailable.", {
        status: 503,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }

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

      if (!response.ok) {
        return new NextResponse("Merchant domain lookup failed. Please try again shortly.", {
          status: 503,
          headers: { "content-type": "text/plain; charset=utf-8" },
        });
      }

      const slug = (await response.json()) as string | null;
      if (typeof slug !== "string" || !slug.trim()) {
        return new NextResponse("This domain is not connected to a published store.", {
          status: 404,
          headers: { "content-type": "text/plain; charset=utf-8" },
        });
      }

      const url = request.nextUrl.clone();
      url.pathname = `/s/${slug}${pathname === "/" ? "" : pathname}`;
      return NextResponse.rewrite(url);
    } catch {
      return new NextResponse("Merchant domain lookup failed. Please try again shortly.", {
        status: 503,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }
  }

  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
