import { Candle } from "./types";
import { CHART_TIMEFRAME_SECONDS } from "./timeframes";

// Deterministic PRNG (mulberry32) so the demo dataset is stable across
// reloads and between server/client renders.
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randn(rng: () => number): number {
  const u = Math.max(rng(), 1e-9);
  const v = Math.max(rng(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const SEED = 20260719;
const DAYS = 240;
const BARS = DAYS * 24; // hourly bars
const TICK = 0.0001; // EUR/USD-style pip size
const START_PRICE = 1.085;

/**
 * Generates a synthetic EUR/USD-style hourly candle series using a seeded
 * random walk with slow-moving trend regimes and intrabar wick noise. This
 * is demo data, not real market history.
 */
export function generateMockCandles(): Candle[] {
  const rng = mulberry32(SEED);
  const candles: Candle[] = [];

  const now = Math.floor(Date.now() / 1000);
  const alignedEnd =
    Math.floor(now / CHART_TIMEFRAME_SECONDS) * CHART_TIMEFRAME_SECONDS;
  const startTime = alignedEnd - (BARS - 1) * CHART_TIMEFRAME_SECONDS;

  let price = START_PRICE;
  let regimeDrift = 0;
  let barsUntilRegimeChange = 0;

  for (let i = 0; i < BARS; i++) {
    if (barsUntilRegimeChange <= 0) {
      regimeDrift = (rng() - 0.5) * TICK * 0.6;
      barsUntilRegimeChange = 40 + Math.floor(rng() * 120);
    }
    barsUntilRegimeChange--;

    const open = price;
    const volatility = TICK * (8 + rng() * 14);

    let intraHigh = open;
    let intraLow = open;
    let cursor = open;
    const steps = 6;
    for (let s = 0; s < steps; s++) {
      cursor += regimeDrift / steps + randn(rng) * (volatility / Math.sqrt(steps));
      intraHigh = Math.max(intraHigh, cursor);
      intraLow = Math.min(intraLow, cursor);
    }
    const close = cursor;
    const high = Math.max(intraHigh, open, close);
    const low = Math.min(intraLow, open, close);

    candles.push({
      time: startTime + i * CHART_TIMEFRAME_SECONDS,
      open: round(open),
      high: round(high),
      low: round(low),
      close: round(close),
    });

    price = close;
  }

  return candles;
}

function round(v: number): number {
  return Math.round(v * 100000) / 100000;
}
