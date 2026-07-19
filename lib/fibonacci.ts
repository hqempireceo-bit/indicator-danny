import { Candle, FibResult, FibSettings } from "./types";
import { CHART_TIMEFRAME_SECONDS, HTF_OPTIONS, bucketStart } from "./timeframes";

interface Bucket {
  start: number;
  high: number;
  highTime: number;
  low: number;
  lowTime: number;
}

/**
 * Groups base candles into higher-timeframe buckets, tracking the running
 * high/low and the bar time each extreme was set at — mirroring the
 * incremental `if high > yh.get(0)` swing tracking in the original
 * Pine Script, one HTF "anchor period" at a time.
 */
function buildBuckets(candles: Candle[], tfSeconds: number): Bucket[] {
  const buckets: Bucket[] = [];
  let current: Bucket | null = null;

  for (const c of candles) {
    const start = bucketStart(c.time, tfSeconds);
    if (!current || current.start !== start) {
      current = { start, high: c.high, highTime: c.time, low: c.low, lowTime: c.time };
      buckets.push(current);
      continue;
    }
    if (c.high > current.high) {
      current.high = c.high;
      current.highTime = c.time;
    }
    if (c.low < current.low) {
      current.low = c.low;
      current.lowTime = c.time;
    }
  }

  return buckets;
}

export function computeFibonacci(
  candles: Candle[],
  settings: FibSettings
): FibResult {
  const warnings: string[] = [];
  const empty: FibResult = {
    dir: 0,
    levels: [],
    segmentStart: 0,
    segmentEnd: 0,
    trend: null,
    anchorMarkers: [],
    warnings,
  };

  if (candles.length === 0) return empty;

  const htf = HTF_OPTIONS.find((o) => o.key === settings.timeframeKey);
  if (!htf) return empty;

  const lastCandle = candles[candles.length - 1];

  if (htf.seconds <= CHART_TIMEFRAME_SECONDS) {
    warnings.push(
      `The requested timeframe "${htf.label}" is too small. Select a higher timeframe.`
    );
    return { ...empty, warnings };
  }

  const buckets = buildBuckets(candles, htf.seconds);
  const anchorMarkers = buckets.map((b) => b.start);

  const maxReference = buckets.length - 2;
  let reference = settings.reference;
  if (reference > maxReference) {
    warnings.push(
      `The requested reference "${htf.label}[${reference}]" is too big. Select a lower reference. Max: ${Math.max(
        maxReference,
        0
      )}.`
    );
    if (maxReference < 0) return { ...empty, warnings, anchorMarkers };
    reference = maxReference;
  }

  const idx = buckets.length - 1 - reference;
  if (idx < 0) {
    warnings.push("Not enough historical data for the selected reference.");
    return { ...empty, warnings, anchorMarkers };
  }

  const bucket = buckets[idx];
  const dir: 1 | -1 | 0 =
    bucket.lowTime < bucket.highTime ? 1 : bucket.lowTime > bucket.highTime ? -1 : 0;

  if (dir === 0) {
    return { ...empty, warnings, anchorMarkers };
  }

  const x1 = dir === 1 ? bucket.lowTime : bucket.highTime;
  const x2 = dir === 1 ? bucket.highTime : bucket.lowTime;
  const y1 = dir === 1 ? bucket.low : bucket.high;
  const y2 = dir === 1 ? bucket.high : bucket.low;

  const levels = settings.levels.map((lvl) => {
    const k = lvl.ratio;
    const price =
      settings.scale === "Linear"
        ? y1 * k + y2 * (1 - k)
        : y2 * Math.exp(Math.log(y1 / y2) * k);
    return { ...lvl, price };
  });

  const x3 = bucket.start;
  const x4 = idx + 1 < buckets.length ? buckets[idx + 1].start : lastCandle.time;

  const segmentStart = settings.avoidRepaint ? x2 : x3;
  // "Extend" pushes the level line past the last candle into open space on
  // the right, mirroring Pine's extend.right (an actually infinite ray).
  const segmentEnd = settings.extendRight
    ? lastCandle.time + Math.max(htf.seconds * 20, 60 * 24 * 3600)
    : x4;

  return {
    dir,
    levels,
    segmentStart,
    segmentEnd,
    trend: settings.showTrend ? { x1, y1, x2, y2 } : null,
    anchorMarkers,
    warnings,
  };
}
