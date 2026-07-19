import { NextRequest, NextResponse } from "next/server";
import { fetchYahooCandles } from "@/lib/yahoo";
import { generateSimulatedCandles } from "@/lib/simulate";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const symbol = searchParams.get("symbol");
  const interval = searchParams.get("interval") ?? "15m";

  if (!symbol) {
    return NextResponse.json({ error: "Missing symbol" }, { status: 400 });
  }

  try {
    const candles = await fetchYahooCandles(symbol, interval);
    if (candles.length === 0) throw new Error("empty candle set");
    return NextResponse.json({ candles, source: "live" });
  } catch (err: any) {
    // Free, unauthenticated feed can be flaky or rate-limited from server
    // environments; fall back to a deterministic simulated series so the
    // preview always renders something rather than a dead chart.
    const candles = generateSimulatedCandles(symbol, interval);
    return NextResponse.json({
      candles,
      source: "simulated",
      liveError: err?.message ?? "Failed to fetch live forex data",
    });
  }
}
