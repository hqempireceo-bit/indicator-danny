// Base chart resolution — 1 minute bars, matching TwelveData's `interval=1min`.
export const CHART_TIMEFRAME_SECONDS = 60;

export interface TimeframeOption {
  key: string;
  label: string;
  seconds: number;
}

// Higher-timeframe anchor options offered in the panel. All are multiples of
// the 1-minute base resolution so bucket alignment stays simple and exact.
export const HTF_OPTIONS: TimeframeOption[] = [
  { key: "30M", label: "30 Minutes", seconds: 30 * 60 },
  { key: "1H", label: "1 Hour", seconds: 3600 },
  { key: "4H", label: "4 Hours", seconds: 4 * 3600 },
  { key: "12H", label: "12 Hours", seconds: 12 * 3600 },
  { key: "1D", label: "1 Day", seconds: 24 * 3600 },
  { key: "2D", label: "2 Days", seconds: 2 * 24 * 3600 },
  { key: "3D", label: "3 Days", seconds: 3 * 24 * 3600 },
  { key: "1W", label: "1 Week", seconds: 7 * 24 * 3600 },
];

const MONDAY_OFFSET_SECONDS = 4 * 24 * 3600; // 1970-01-01 was a Thursday

// Aligns bucket start times to Monday 00:00 UTC for weekly buckets, and to
// plain epoch multiples for everything else (all sub-week timeframes here
// divide evenly into a day so epoch alignment lines up with UTC midnight).
export function bucketStart(time: number, tfSeconds: number): number {
  if (tfSeconds === 7 * 24 * 3600) {
    const shifted = time + MONDAY_OFFSET_SECONDS;
    return Math.floor(shifted / tfSeconds) * tfSeconds - MONDAY_OFFSET_SECONDS;
  }
  return Math.floor(time / tfSeconds) * tfSeconds;
}
