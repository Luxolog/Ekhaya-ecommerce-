import { NextResponse } from "next/server";

export const runtime = "nodejs";

// OTP-based deployment approval was retired. Production releases now use the
// manual GitHub workflow with an explicit APPROVE input and exact commit SHA.
export async function POST() {
  return NextResponse.json(
    { error: "OTP approval is disabled. Use the manual production release workflow with exact APPROVE confirmation and the approved commit SHA." },
    { status: 410 },
  );
}
