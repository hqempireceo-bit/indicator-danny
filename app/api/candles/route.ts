import { NextResponse } from "next/server";
import { Candle } from "@/lib/types";
import { generateMockCandles } from "@/lib/mockData";

export const dynamic = "force-dynamic";

const SYMBOL = "EUR/USD";
const CACHE_MS = 45000;

interface CandlesResult {
  candles: Candle[];
  source: "live" | "mock";
  fetchedAt: number;
  error?: string;
}

let cache: CandlesResult | null = null;

interface TwelveDataBar {
  datetime: string;
  open: string;
  high: string;
  low: string;
  close: string;
}

export async function GET() {
  const now = Date.now();
  if (cache && now - cache.fetchedAt < CACHE_MS) {
    return NextResponse.json(cache);
  }

  const apiKey = process.env.TWELVEDATA_API_KEY;
  if (!apiKey) {
    cache = { candles: generateMockCandles(), source: "mock", fetchedAt: now };
    return NextResponse.json(cache);
  }

  try {
    const res = await fetch(
      `https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(SYMBOL)}&interval=1min&outputsize=240&timezone=UTC&apikey=${apiKey}`,
      { cache: "no-store" }
    );
    const data = await res.json();
    if (!res.ok || data.status === "error" || !Array.isArray(data.values)) {
      throw new Error(data?.message || `TwelveData error (${res.status})`);
    }
    const candles: Candle[] = (data.values as TwelveDataBar[])
      .map((v) => ({
        time: Math.floor(new Date(v.datetime.replace(" ", "T") + "Z").getTime() / 1000),
        open: parseFloat(v.open),
        high: parseFloat(v.high),
        low: parseFloat(v.low),
        close: parseFloat(v.close),
      }))
      .sort((a, b) => a.time - b.time);
    cache = { candles, source: "live", fetchedAt: now };
    return NextResponse.json(cache);
  } catch (err) {
    cache = {
      candles: cache?.candles ?? generateMockCandles(),
      source: "mock",
      fetchedAt: now,
      error: err instanceof Error ? err.message : "Unknown error",
    };
    return NextResponse.json(cache);
  }
}
