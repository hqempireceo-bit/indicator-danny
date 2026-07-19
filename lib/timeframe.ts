export interface TimeframeDef {
  code: string;
  label: string;
  kind: "intraday" | "day" | "week" | "month";
  minutes?: number; // for intraday bucketing
  approxSeconds: number; // for ordering / "too small" comparisons only
}

export const HTF_OPTIONS: TimeframeDef[] = [
  { code: "5", label: "5 minutes", kind: "intraday", minutes: 5, approxSeconds: 5 * 60 },
  { code: "15", label: "15 minutes", kind: "intraday", minutes: 15, approxSeconds: 15 * 60 },
  { code: "30", label: "30 minutes", kind: "intraday", minutes: 30, approxSeconds: 30 * 60 },
  { code: "60", label: "1 hour", kind: "intraday", minutes: 60, approxSeconds: 60 * 60 },
  { code: "240", label: "4 hours", kind: "intraday", minutes: 240, approxSeconds: 240 * 60 },
  { code: "1D", label: "1 day", kind: "day", approxSeconds: 86400 },
  { code: "1W", label: "1 week", kind: "week", approxSeconds: 7 * 86400 },
  { code: "1M", label: "1 month", kind: "month", approxSeconds: 30 * 86400 },
];

export const CHART_INTERVAL_OPTIONS: { code: string; label: string; seconds: number }[] = [
  { code: "1m", label: "1 minute", seconds: 60 },
  { code: "5m", label: "5 minutes", seconds: 5 * 60 },
  { code: "15m", label: "15 minutes", seconds: 15 * 60 },
  { code: "30m", label: "30 minutes", seconds: 30 * 60 },
  { code: "1h", label: "1 hour", seconds: 60 * 60 },
  { code: "1d", label: "1 day", seconds: 86400 },
];

export function tfDef(code: string): TimeframeDef {
  const def = HTF_OPTIONS.find((t) => t.code === code);
  if (!def) throw new Error(`Unknown timeframe code: ${code}`);
  return def;
}

export function chartIntervalSeconds(code: string): number {
  const def = CHART_INTERVAL_OPTIONS.find((t) => t.code === code);
  return def ? def.seconds : 60;
}

/** Returns the UTC epoch-second bucket start that `timeSec` belongs to for the given HTF code. */
export function bucketStart(timeSec: number, code: string): number {
  const def = tfDef(code);
  const d = new Date(timeSec * 1000);

  if (def.kind === "intraday" && def.minutes) {
    const bucketSeconds = def.minutes * 60;
    return Math.floor(timeSec / bucketSeconds) * bucketSeconds;
  }

  if (def.kind === "day") {
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 1000;
  }

  if (def.kind === "week") {
    // ISO week: Monday as the first day.
    const dow = (d.getUTCDay() + 6) % 7; // Mon=0 ... Sun=6
    const dayStart = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    return (dayStart - dow * 86400 * 1000) / 1000;
  }

  // month
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 1000;
}
