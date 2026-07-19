export interface Candle {
  time: number; // unix seconds (UTC)
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface LevelConfig {
  key: string;
  label: string;
  ratio: number;
  enabled: boolean;
  color: string;
}

export type ScaleMode = "Linear" | "Logarithmic";
export type LineStyleOption = "Solid" | "Dashed" | "Dotted";

export interface FibSettings {
  timeframeKey: string;
  reference: number;
  scale: ScaleMode;
  avoidRepaint: boolean;
  showTrend: boolean;
  extendRight: boolean;
  lineWidth: number;
  lineStyle: LineStyleOption;
  levels: LevelConfig[];
}

export interface ComputedLevel {
  key: string;
  label: string;
  ratio: number;
  enabled: boolean;
  color: string;
  price: number;
}

export interface FibResult {
  dir: 1 | -1 | 0;
  levels: ComputedLevel[];
  segmentStart: number;
  segmentEnd: number;
  trend: { x1: number; y1: number; x2: number; y2: number } | null;
  anchorMarkers: number[];
  warnings: string[];
}
