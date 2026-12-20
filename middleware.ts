import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

// Middleware only refreshes authentication/session cookies.
// The root server page chooses the merchant storefront from the request host.
export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg,gif,webp)$).*)"],
};
