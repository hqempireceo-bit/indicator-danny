import { Candle } from "./types";

const BASE_PRICE_BY_SYMBOL: Record<string, number> = {
  "EURUSD=X": 1.085,
  "GBPUSD=X": 1.265,
  "USDJPY=X": 156.5,
  "AUDUSD=X": 0.66,
  "USDCAD=X": 1.365,
  "USDCHF=X": 0.905,
  "NZDUSD=X": 0.605,
  "EURGBP=X": 0.858,
  "EURJPY=X": 169.8,
  "GBPJPY=X": 197.9,
};

const INTERVAL_SECONDS: Record<string, number> = {
  "1m": 60,
  "5m": 300,
  "15m": 900,
  "30m": 1800,
  "1h": 3600,
  "1d": 86400,
};

/** Deterministic pseudo-random generator so a given symbol/interval looks stable across reloads. */
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedFromString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return h;
}

export function getBasePrice(symbol: string): number {
  return BASE_PRICE_BY_SYMBOL[symbol] ?? 1.0;
}

/** Mutates the last bar with a small random jitter, rolling into a new bar when the
 * wall-clock crosses an interval boundary — gives the simulated feed a live feel. */
export function tickCandles(candles: Candle[], symbol: string, interval: string): Candle[] {
  if (candles.length === 0) return candles;
  const stepSeconds = INTERVAL_SECONDS[interval] ?? 900;
  const base = BASE_PRICE_BY_SYMBOL[symbol] ?? 1.0;
  const nowSec = Math.floor(Date.now() / 1000);
  const currentBucket = Math.floor(nowSec / stepSeconds) * stepSeconds;
  const vol = base * 0.00006;
  const delta = (Math.random() - 0.5) * vol * 2;

  const next = candles.slice();
  let last = next[next.length - 1];
  if (currentBucket > last.time) {
    last = { time: currentBucket, open: last.close, high: last.close, low: last.close, close: last.close };
    next.push(last);
  } else {
    last = { ...last };
    next[next.length - 1] = last;
  }
  last.close = Math.max(last.close + delta, base * 0.4);
  last.high = Math.max(last.high, last.close);
  last.low = Math.min(last.low, last.close);
  return next;
}

export function generateSimulatedCandles(
  symbol: string,
  interval: string,
  count = 600
): Candle[] {
  const stepSeconds = INTERVAL_SECONDS[interval] ?? 900;
  const base = BASE_PRICE_BY_SYMBOL[symbol] ?? 1.0;
  const rand = mulberry32(seedFromString(symbol + interval));
  const volatility = base * 0.0009;

  const now = Math.floor(Date.now() / 1000 / stepSeconds) * stepSeconds;
  const start = now - count * stepSeconds;

  const candles: Candle[] = [];
  let price = base;
  // gentle multi-cycle drift so swing highs/lows look natural
  for (let i = 0; i < count; i++) {
    const time = start + i * stepSeconds;
    const drift =
      Math.sin(i / 45) * volatility * 6 + Math.sin(i / 13) * volatility * 2;
    const shock = (rand() - 0.5) * volatility * 2;
    const open = price;
    price = Math.max(open + drift + shock, base * 0.5);
    const close = price;
    const high = Math.max(open, close) + rand() * volatility;
    const low = Math.min(open, close) - rand() * volatility;
    candles.push({ time, open, high, low, close });
  }

  return candles;
}
