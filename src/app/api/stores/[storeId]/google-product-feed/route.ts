import { NextRequest, NextResponse } from "next/server";
import { getMerchantGoogleFeed } from "@/lib/merchant-google-feed";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(_request: NextRequest, { params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const result = await getMerchantGoogleFeed(storeId);
  if (result.error || !result.xml) {
    return NextResponse.json({ error: result.error ?? "Feed is unavailable." }, { status: result.error?.includes("Store not found") ? 404 : 503 });
  }
  return new NextResponse(result.xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=600",
      "X-Ekhaya-Feed-Products": String(result.productCount ?? 0),
      "X-Ekhaya-Feed-Ready": String(result.readyCount ?? 0),
      "X-Ekhaya-Feed-Issues": String(result.issueCount ?? 0),
    },
  });
}
