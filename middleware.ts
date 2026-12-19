import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

const RESERVED_PREFIXES = ["/api", "/_next", "/dashboard", "/login", "/signup", "/auth"];

// Explicit merchant-domain routes provide a reliable fallback while the
// database domain resolver is unavailable or still propagating.
const CUSTOM_DOMAIN_STORES: Record<string, string> = {
  "inganathi.co.za": "inganathi-driving-academy",
  "www.inganathi.co.za": "inganathi-driving-academy",
};

export async function middleware(request: NextRequest) {
  // Render and other reverse proxies may pass the original customer domain
  // through X-Forwarded-Host while Host reflects the upstream service host.
  // Prefer the forwarded host, then fall back to Host for direct/local traffic.
  const rawHost = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  const hostname = rawHost.split(",")[0].trim().split(":")[0].toLowerCase().replace(/\.$/, "");
  const platformHosts = (process.env.PLATFORM_HOSTNAMES || "digital.ekhayatech.co.za,ekhaya-digital-preview.onrender.com")
    .split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
  const isPlatformHost = hostname === "localhost" || hostname === "127.0.0.1" ||
    hostname.endsWith(".vercel.app") || platformHosts.includes(hostname);
  const pathname = request.nextUrl.pathname;

  // Public contact requests must bypass session middleware so CORS preflight and POST responses remain intact.
  if (pathname === "/api/contact" && (request.method === "OPTIONS" || request.method === "POST")) {
    return NextResponse.next();
  }

  const isReserved = RESERVED_PREFIXES.some(prefix => pathname === prefix || pathname.startsWith(prefix + "/"));

  // A known merchant domain takes precedence over the platform homepage.
  // Keep dashboard, auth and API paths on the platform routes.
  const explicitStoreSlug = CUSTOM_DOMAIN_STORES[hostname];
  if (explicitStoreSlug && !isReserved) {
    const url = request.nextUrl.clone();
    url.pathname = `/s/${explicitStoreSlug}${pathname === "/" ? "" : pathname}`;
    return NextResponse.rewrite(url);
  }

  // Resolve other merchant domains dynamically from Supabase.
  if (!isPlatformHost && !isReserved && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/resolve_store_domain`, {
        method: "POST",
        headers: {
          apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ p_domain: hostname }),
        cache: "force-cache",
        next: { revalidate: 60 },
      });
      if (response.ok) {
        const slug = await response.json() as string | null;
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
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
