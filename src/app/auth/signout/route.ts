import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  // Use a relative Location header: request.url can expose Render's internal
  // localhost port behind the proxy, which must never become the browser URL.
  return new NextResponse(null, { status: 303, headers: { Location: "/login" } });
}
