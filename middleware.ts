import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

const RESERVED_PREFIXES = ["/api", "/_next", "/dashboard", "/login", "/signup", "/auth"];
const VERIFIED_DOMAIN_FALLBACKS: Record<string, string> = {
  "inganathi.co.za": "inganathi-driving-academy",
  "www.inganathi.co.za": "inganathi-driving-academy",
};

export async function middleware(request: NextRequest) {
  const hostname = (request.headers.get("host") || "").split(":")[0].toLowerCase().replace(/\.$/, "");
  const platformHosts = (process.env.PLATFORM_HOSTNAMES || "digital.ekhayatech.co.za,hub.ekhayatech.co.za,ekhaya-hub.vercel.app")
    .split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
  const isPlatformHost = hostname === "localhost" || hostname === "127.0.0.1" ||
    hostname.endsWith(".vercel.app") || platformHosts.includes(hostname);
  const pathname = request.nextUrl.pathname;

  if (pathname === "/api/contact" && (request.method === "OPTIONS" || request.method === "POST")) return NextResponse.next();

  const isReserved = RESERVED_PREFIXES.some(prefix => pathname === prefix || pathname.startsWith(prefix + "/"));
  if (!isPlatformHost && !isReserved) {
    const knownSlug = VERIFIED_DOMAIN_FALLBACKS[hostname];
    if (knownSlug) {
      // Redirect root/custom-domain requests to the known working merchant path.
      // A visible redirect avoids a rewrite being bypassed by deployment/domain routing.
      const url = request.nextUrl.clone();
      url.pathname = `/s/${knownSlug}${pathname === "/" ? "" : pathname}`;
      return NextResponse.redirect(url, 307);
    }
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/resolve_store_domain`, {
          method: "POST",
          headers: {
            apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ p_domain: hostname }),
          cache: "no-store",
        });
        if (response.ok) {
          const slug = await response.json() as string | null;
          if (typeof slug === "string" && slug.length > 0) {
            const url = request.nextUrl.clone();
            url.pathname = `/s/${slug}${pathname === "/" ? "" : pathname}`;
            return NextResponse.redirect(url, 307);
          }
        }
      } catch { /* Keep normal platform routes available if domain lookup fails. */ }
    }
  }
  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
