"use client";

import { FibSettings, LevelConfig } from "@/lib/types";
import { HTF_OPTIONS, CHART_INTERVAL_OPTIONS } from "@/lib/timeframe";
import { FOREX_SYMBOLS } from "@/lib/defaults";

interface Props {
  settings: FibSettings;
  onChange: (next: FibSettings) => void;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-gray-400">
      <span>{label}</span>
      {children}
    </label>
  );
}

const selectCls =
  "rounded-md border border-border bg-panel2 px-2 py-1.5 text-sm text-gray-100 outline-none focus:border-accent";
const inputCls =
  "rounded-md border border-border bg-panel2 px-2 py-1.5 text-sm text-gray-100 outline-none focus:border-accent";

export default function SettingsPanel({ settings, onChange }: Props) {
  function set<K extends keyof FibSettings>(key: K, value: FibSettings[K]) {
    onChange({ ...settings, [key]: value });
  }

  function setLevel(key: string, patch: Partial<LevelConfig>) {
    onChange({
      ...settings,
      levels: settings.levels.map((l) => (l.key === key ? { ...l, ...patch } : l)),
    });
  }

  return (
    <div className="flex h-full flex-col gap-5 overflow-y-auto p-4 text-sm">
      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Configuration
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Symbol">
            <select
              className={selectCls}
              value={settings.symbol}
              onChange={(e) => set("symbol", e.target.value)}
            >
              {FOREX_SYMBOLS.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Chart Interval">
            <select
              className={selectCls}
              value={settings.chartInterval}
              onChange={(e) => set("chartInterval", e.target.value)}
            >
              {CHART_INTERVAL_OPTIONS.map((o) => (
                <option key={o.code} value={o.code}>
                  {o.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="TimeFrame (HTF)">
            <select
              className={selectCls}
              value={settings.tf}
              onChange={(e) => set("tf", e.target.value)}
            >
              {HTF_OPTIONS.map((o) => (
                <option key={o.code} value={o.code}>
                  {o.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Reference">
            <input
              type="number"
              min={0}
              className={inputCls}
              value={settings.reference}
              onChange={(e) => set("reference", Math.max(0, Number(e.target.value)))}
            />
          </Field>
          <Field label="Scale">
            <select
              className={selectCls}
              value={settings.scale}
              onChange={(e) => set("scale", e.target.value as FibSettings["scale"])}
            >
              <option value="linear">Linear</option>
              <option value="log">Logarithmic</option>
            </select>
          </Field>
          <Field label="Label Position">
            <input
              type="number"
              className={inputCls}
              value={settings.labelPosition}
              onChange={(e) => set("labelPosition", Number(e.target.value))}
            />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-xs text-gray-300">
            <input
              type="checkbox"
              checked={settings.avoidRepaint}
              onChange={(e) => set("avoidRepaint", e.target.checked)}
            />
            Avoid Repaint
          </label>
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Display
        </h2>
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-xs text-gray-300">
            <input
              type="checkbox"
              checked={settings.showTrend}
              onChange={(e) => set("showTrend", e.target.checked)}
            />
            Trend
          </label>
          <label className="flex items-center gap-2 text-xs text-gray-300">
            <input
              type="checkbox"
              checked={settings.extendLine}
              onChange={(e) => set("extendLine", e.target.checked)}
            />
            Extend Line
          </label>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Field label="Line Width">
            <input
              type="number"
              min={1}
              max={4}
              className={inputCls}
              value={settings.lineWidth}
              onChange={(e) =>
                set("lineWidth", Math.min(4, Math.max(1, Number(e.target.value))))
              }
            />
          </Field>
          <Field label="Line Style">
            <select
              className={selectCls}
              value={settings.lineStyle}
              onChange={(e) => set("lineStyle", e.target.value as FibSettings["lineStyle"])}
            >
              <option value="solid">Solid</option>
              <option value="dashed">Dashed</option>
              <option value="dotted">Dotted</option>
            </select>
          </Field>
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Fibonacci Levels
        </h2>
        <div className="flex flex-col gap-2">
          {settings.levels.map((level) => (
            <div
              key={level.key}
              className="flex items-center gap-2 rounded-md border border-border bg-panel2 px-2 py-1.5"
            >
              <input
                type="checkbox"
                checked={level.show}
                onChange={(e) => setLevel(level.key, { show: e.target.checked })}
              />
              <input
                type="number"
                step={0.001}
                className="w-20 rounded border border-border bg-panel px-1.5 py-1 text-xs text-gray-100"
                value={level.k}
                onChange={(e) => setLevel(level.key, { k: Number(e.target.value) })}
              />
              <input
                type="color"
                value={level.color}
                onChange={(e) => setLevel(level.key, { color: e.target.value })}
                className="h-6 w-8 cursor-pointer rounded border border-border bg-transparent"
              />
              <span className="ml-auto text-xs text-gray-500">{level.displayName}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
