import { NextRequest, NextResponse } from "next/server";
import { fetchGoogleAdsData } from "@/lib/ads/google";
import { getMockAdsSummary, getDateRange } from "@/lib/ads/aggregator";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const days = parseInt(searchParams.get("days") ?? "30", 10);
  const { start, end } = getDateRange(days);

  const useMock = !process.env.GOOGLE_ADS_CUSTOMER_IDS;

  if (useMock) {
    const mock = getMockAdsSummary(days);
    const googleAccounts = mock.accounts.filter((a) => a.platform === "google");
    return NextResponse.json({ accounts: googleAccounts, dateRange: { start, end }, isMock: true });
  }

  try {
    const accounts = await fetchGoogleAdsData(start, end);
    return NextResponse.json({ accounts, dateRange: { start, end }, isMock: false });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
