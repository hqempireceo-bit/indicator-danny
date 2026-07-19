import { Candle, FibResult, LevelConfig, ScaleMode } from "./types";
import { bucketStart, chartIntervalSeconds } from "./timeframe";

/**
 * Faithful re-implementation of the Pine Script `f_ret()` anchoring logic.
 *
 * `term` history slots track the high/low (and their bar times) of the current
 * HTF period (slot 0) and each of the `reference` prior completed HTF periods.
 * Every bar the current chart-timeframe candle belongs to a new HTF bucket,
 * slots shift down and slot 0 resets; otherwise slot 0's running high/low is
 * extended. The swing anchor used for the retracement is always the pair
 * whose x/y sit at `reference` slots back.
 */
export function computeFibonacci(
  candles: Candle[],
  tfCode: string,
  reference: number,
  scale: ScaleMode,
  avoidRepaint: boolean,
  chartInterval: string,
  levels: LevelConfig[]
): FibResult {
  const empty: FibResult = {
    dir: 0,
    x1: null,
    y1: null,
    x2: null,
    y2: null,
    lineStart: null,
    lineEnd: null,
    levelValues: Object.fromEntries(levels.map((l) => [l.key, null])),
    anchoredBars: [],
    anchorCount: 0,
    firstBarTime: null,
    warnings: {
      timeframeTooSmall: false,
      timeframeTooBig: false,
      referenceTooBig: false,
      maxReference: 0,
    },
  };

  if (candles.length === 0) return empty;

  const term = Math.max(reference + 1, 1);
  const yh = new Array<number | null>(term).fill(null);
  const yl = new Array<number | null>(term).fill(null);
  const xh = new Array<number | null>(term).fill(null);
  const xl = new Array<number | null>(term).fill(null);

  const anchorTimeList: number[] = [];
  const anchoredBars: number[] = [];
  let prevBucket: number | null = null;

  let dir: 0 | 1 | -1 = 0;
  let x1: number | null = null,
    y1: number | null = null,
    x2: number | null = null,
    y2: number | null = null;
  const levelValues: Record<string, number | null> = Object.fromEntries(
    levels.map((l) => [l.key, null])
  );
  let lineStart: number | null = null;
  let lineEnd: number | null = null;

  for (let i = 0; i < candles.length; i++) {
    const bar = candles[i];
    const bucket = bucketStart(bar.time, tfCode);
    const anchored = prevBucket === null || bucket !== prevBucket;
    prevBucket = bucket;

    if (anchored) {
      if (reference > 0) {
        for (let idx = reference - 1; idx >= 0; idx--) {
          yh[idx + 1] = yh[idx];
          yl[idx + 1] = yl[idx];
          xh[idx + 1] = xh[idx];
          xl[idx + 1] = xl[idx];
        }
      }
      yh[0] = bar.high;
      yl[0] = bar.low;
      xh[0] = bar.time;
      xl[0] = bar.time;
      anchorTimeList.push(bar.time);
      anchoredBars.push(bar.time);
    } else {
      if (yh[0] === null || bar.high > (yh[0] as number)) {
        yh[0] = bar.high;
        xh[0] = bar.time;
      }
      if (yl[0] === null || bar.low < (yl[0] as number)) {
        yl[0] = bar.low;
        xl[0] = bar.time;
      }
    }

    const _yh = yh[reference];
    const _yl = yl[reference];
    const _xh = xh[reference];
    const _xl = xl[reference];

    if (_xh === null || _xl === null || _yh === null || _yl === null) {
      dir = 0;
      x1 = y1 = x2 = y2 = null;
      for (const l of levels) levelValues[l.key] = null;
      lineStart = lineEnd = null;
      continue;
    }

    dir = _xl < _xh ? 1 : _xl > _xh ? -1 : 0;
    x1 = dir === 1 ? _xl : dir === -1 ? _xh : null;
    x2 = dir === 1 ? _xh : dir === -1 ? _xl : null;
    y1 = dir === 1 ? _yl : dir === -1 ? _yh : null;
    y2 = dir === 1 ? _yh : dir === -1 ? _yl : null;

    if (y1 !== null && y2 !== null) {
      for (const l of levels) {
        const r1 = y1 * l.k + y2 * (1 - l.k);
        const r2 = y2 * Math.exp(Math.log(y1 / y2) * l.k);
        levelValues[l.key] = scale === "linear" ? r1 : r2;
      }
    } else {
      for (const l of levels) levelValues[l.key] = null;
    }

    const x3 = anchorTimeList.length - 1 - reference >= 0
      ? anchorTimeList[anchorTimeList.length - 1 - reference]
      : null;
    const x4 =
      reference === 0
        ? bar.time
        : anchorTimeList.length - 1 - (reference - 1) >= 0
        ? anchorTimeList[anchorTimeList.length - 1 - (reference - 1)]
        : null;

    lineStart = avoidRepaint ? x2 : x3;
    lineEnd = x4;
  }

  const chartSeconds = chartIntervalSeconds(chartInterval);
  const firstBarTime = candles[0].time;
  const anchorCount = anchorTimeList.length;

  const htfSeconds = (() => {
    // rough seconds for the "too small" comparison (mirrors timeframe.in_seconds(tf))
    const codeMinutesMap: Record<string, number> = {
      "5": 5,
      "15": 15,
      "30": 30,
      "60": 60,
      "240": 240,
    };
    if (codeMinutesMap[tfCode]) return codeMinutesMap[tfCode] * 60;
    if (tfCode === "1D") return 86400;
    if (tfCode === "1W") return 7 * 86400;
    if (tfCode === "1M") return 30 * 86400;
    return chartSeconds;
  })();

  return {
    dir,
    x1,
    y1,
    x2,
    y2,
    lineStart,
    lineEnd,
    levelValues,
    anchoredBars,
    anchorCount,
    firstBarTime,
    warnings: {
      timeframeTooSmall: htfSeconds <= chartSeconds,
      timeframeTooBig: anchorCount === 0,
      referenceTooBig: anchorCount > 0 && reference > anchorCount - 1,
      maxReference: Math.max(anchorCount - 1, 0),
    },
  };
}
