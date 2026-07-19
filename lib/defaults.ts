import { FibSettings, LevelConfig } from "./types";

export const DEFAULT_LEVELS: LevelConfig[] = [
  { key: "l0000", displayName: "0.000", show: true, k: 0.0, color: "#07be01" },
  { key: "l0236", displayName: "0.236", show: true, k: 0.236, color: "#1293cc" },
  { key: "l0382", displayName: "0.382", show: true, k: 0.382, color: "#af6003" },
  { key: "l0500", displayName: "0.500", show: true, k: 0.5, color: "#008f6e" },
  { key: "l0618", displayName: "0.618", show: true, k: 0.618, color: "#7805d7" },
  { key: "l0786", displayName: "0.786", show: true, k: 0.786, color: "#919c10" },
  { key: "l1000", displayName: "1.000", show: true, k: 1.0, color: "#bb1111" },
  { key: "lopt", displayName: "Optional", show: false, k: 1.272, color: "#686868" },
];

export const DEFAULT_SETTINGS: FibSettings = {
  symbol: "EURUSD=X",
  chartInterval: "15m",
  tf: "1D",
  reference: 0,
  scale: "linear",
  avoidRepaint: false,
  showTrend: true,
  extendLine: false,
  lineWidth: 1,
  lineStyle: "solid",
  labelPosition: 0,
  levels: DEFAULT_LEVELS,
};

export const FOREX_SYMBOLS: { code: string; label: string }[] = [
  { code: "EURUSD=X", label: "EUR/USD" },
  { code: "GBPUSD=X", label: "GBP/USD" },
  { code: "USDJPY=X", label: "USD/JPY" },
  { code: "AUDUSD=X", label: "AUD/USD" },
  { code: "USDCAD=X", label: "USD/CAD" },
  { code: "USDCHF=X", label: "USD/CHF" },
  { code: "NZDUSD=X", label: "NZD/USD" },
  { code: "EURGBP=X", label: "EUR/GBP" },
  { code: "EURJPY=X", label: "EUR/JPY" },
  { code: "GBPJPY=X", label: "GBP/JPY" },
];
