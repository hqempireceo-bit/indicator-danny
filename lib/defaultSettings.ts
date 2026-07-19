import { FibSettings, LevelConfig } from "./types";

export const DEFAULT_LEVELS: LevelConfig[] = [
  { key: "0000", label: "0.000", ratio: 0.0, enabled: true, color: "#07be01" },
  { key: "0236", label: "0.236", ratio: 0.236, enabled: true, color: "#1293cc" },
  { key: "0382", label: "0.382", ratio: 0.382, enabled: true, color: "#af6003" },
  { key: "0500", label: "0.500", ratio: 0.5, enabled: true, color: "#008f6e" },
  { key: "0618", label: "0.618", ratio: 0.618, enabled: true, color: "#7805d7" },
  { key: "0786", label: "0.786", ratio: 0.786, enabled: true, color: "#919c10" },
  { key: "1000", label: "1.000", ratio: 1.0, enabled: true, color: "#bb1111" },
  { key: "opt", label: "Optional", ratio: 1.272, enabled: false, color: "#686868" },
];

export const DEFAULT_SETTINGS: FibSettings = {
  timeframeKey: "1D",
  reference: 0,
  scale: "Linear",
  avoidRepaint: false,
  showTrend: true,
  extendRight: false,
  lineWidth: 2,
  lineStyle: "Solid",
  levels: DEFAULT_LEVELS,
};
