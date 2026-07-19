import { Candle } from "./types";

const RANGE_BY_INTERVAL: Record<string, string> = {
  "1m": "7d",
  "5m": "1mo",
  "15m": "1mo",
  "30m": "3mo",
  "1h": "6mo",
  "1d": "2y",
};

export async function fetchYahooCandles(
  symbol: string,
  interval: string
): Promise<Candle[]> {
  const range = RANGE_BY_INTERVAL[interval] ?? "1mo";
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    symbol
  )}?interval=${encodeURIComponent(interval)}&range=${range}`;

  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
      Accept: "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    throw new Error(`Yahoo finance request failed: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();
  const result = json?.chart?.result?.[0];
  const error = json?.chart?.error;
  if (error) {
    throw new Error(error.description || "Yahoo finance returned an error");
  }
  if (!result) {
    throw new Error("No data returned for this symbol/interval");
  }

  const timestamps: number[] = result.timestamp ?? [];
  const quote = result.indicators?.quote?.[0] ?? {};
  const open: (number | null)[] = quote.open ?? [];
  const high: (number | null)[] = quote.high ?? [];
  const low: (number | null)[] = quote.low ?? [];
  const close: (number | null)[] = quote.close ?? [];

  const candles: Candle[] = [];
  for (let i = 0; i < timestamps.length; i++) {
    const o = open[i];
    const h = high[i];
    const l = low[i];
    const c = close[i];
    if (o == null || h == null || l == null || c == null) continue;
    candles.push({ time: timestamps[i], open: o, high: h, low: l, close: c });
  }

  return candles;
}
