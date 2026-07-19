import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const SYMBOL = "EUR/USD";
const CACHE_MS = 8000;

interface QuoteResult {
  price: number;
  time: number;
  source: "live" | "mock";
  fetchedAt: number;
  error?: string;
}

let cache: QuoteResult | null = null;

// Deterministic-ish smooth walk (no persistent server state required) used
// only when no API key is configured or the upstream request fails.
function mockPrice(nowMs: number): number {
  const base = 1.085;
  const slow = Math.sin(nowMs / 1000 / 900) * 0.004;
  const bucket = Math.floor(nowMs / 1000 / 5) | 0;
  let a = (bucket + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  const jitter = (r - 0.5) * 0.0012;
  return Math.round((base + slow + jitter) * 100000) / 100000;
}

export async function GET() {
  const now = Date.now();
  if (cache && now - cache.fetchedAt < CACHE_MS) {
    return NextResponse.json(cache);
  }

  const apiKey = process.env.TWELVEDATA_API_KEY;
  if (!apiKey) {
    cache = { price: mockPrice(now), time: now, source: "mock", fetchedAt: now };
    return NextResponse.json(cache);
  }

  try {
    const res = await fetch(
      `https://api.twelvedata.com/price?symbol=${encodeURIComponent(SYMBOL)}&apikey=${apiKey}`,
      { cache: "no-store" }
    );
    const data = await res.json();
    if (!res.ok || !data.price) {
      throw new Error(data?.message || `TwelveData error (${res.status})`);
    }
    cache = { price: parseFloat(data.price), time: now, source: "live", fetchedAt: now };
    return NextResponse.json(cache);
  } catch (err) {
    cache = {
      price: cache?.price ?? mockPrice(now),
      time: now,
      source: "mock",
      fetchedAt: now,
      error: err instanceof Error ? err.message : "Unknown error",
    };
    return NextResponse.json(cache);
  }
}
