export interface Candle {
  time: number; // unix seconds, UTC
  open: number;
  high: number;
  low: number;
  close: number;
}

export type ScaleMode = "linear" | "log";
export type LineStyleName = "solid" | "dashed" | "dotted";

export interface LevelConfig {
  key: string;
  displayName: string;
  show: boolean;
  k: number;
  color: string;
}

export interface FibSettings {
  symbol: string;
  chartInterval: string; // yahoo-style interval for the base chart, e.g. "15m"
  tf: string; // higher timeframe code, e.g. "1D"
  reference: number; // rf
  scale: ScaleMode;
  avoidRepaint: boolean;
  showTrend: boolean;
  extendLine: boolean;
  lineWidth: number;
  lineStyle: LineStyleName;
  labelPosition: number;
  levels: LevelConfig[];
}

export interface FibResult {
  dir: 0 | 1 | -1;
  x1: number | null;
  y1: number | null;
  x2: number | null;
  y2: number | null;
  lineStart: number | null;
  lineEnd: number | null;
  levelValues: Record<string, number | null>;
  anchoredBars: number[]; // bar times where a new HTF period started
  anchorCount: number;
  firstBarTime: number | null;
  warnings: {
    timeframeTooSmall: boolean;
    timeframeTooBig: boolean;
    referenceTooBig: boolean;
    maxReference: number;
  };
}
