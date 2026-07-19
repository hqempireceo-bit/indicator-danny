"use client";

import { FibSettings, LineStyleOption, ScaleMode } from "@/lib/types";
import { HTF_OPTIONS } from "@/lib/timeframes";

interface ControlPanelProps {
  settings: FibSettings;
  onChange: (next: FibSettings) => void;
  warnings: string[];
}

function Toggle({
  label,
  checked,
  onChange,
  tooltip,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  tooltip?: string;
}) {
  return (
    <label className="flex items-center justify-between gap-3 py-1.5 text-sm" title={tooltip}>
      <span className="text-gray-300">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-blue-500"
      />
    </label>
  );
}

export default function ControlPanel({ settings, onChange, warnings }: ControlPanelProps) {
  const update = (patch: Partial<FibSettings>) => onChange({ ...settings, ...patch });

  return (
    <div className="flex h-full w-full flex-col gap-5 overflow-y-auto bg-panel p-4 text-sm">
      <div>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
          Configuration
        </h2>

        <label className="mb-1 block text-gray-300">Timeframe</label>
        <select
          className="mb-3 w-full rounded border border-border bg-panelAlt px-2 py-1.5 text-gray-100"
          value={settings.timeframeKey}
          onChange={(e) => update({ timeframeKey: e.target.value })}
        >
          {HTF_OPTIONS.map((o) => (
            <option key={o.key} value={o.key}>
              {o.label}
            </option>
          ))}
        </select>

        <label className="mb-1 block text-gray-300">
          Reference <span className="text-gray-500">(bars back)</span>
        </label>
        <input
          type="number"
          min={0}
          max={30}
          value={settings.reference}
          onChange={(e) => update({ reference: Math.max(0, Number(e.target.value) || 0) })}
          className="mb-3 w-full rounded border border-border bg-panelAlt px-2 py-1.5 text-gray-100"
        />

        <label className="mb-1 block text-gray-300">Scale</label>
        <select
          className="mb-3 w-full rounded border border-border bg-panelAlt px-2 py-1.5 text-gray-100"
          value={settings.scale}
          onChange={(e) => update({ scale: e.target.value as ScaleMode })}
        >
          <option value="Linear">Linear</option>
          <option value="Logarithmic">Logarithmic</option>
        </select>

        <Toggle
          label="Avoid Repaint"
          checked={settings.avoidRepaint}
          onChange={(v) => update({ avoidRepaint: v })}
          tooltip="Anchors level lines to the swing extreme's own bar time instead of the timeframe boundary."
        />
      </div>

      {warnings.length > 0 && (
        <div className="rounded border border-amber-700/50 bg-amber-950/30 p-3 text-xs text-amber-300">
          {warnings.map((w, i) => (
            <p key={i} className={i > 0 ? "mt-2" : ""}>
              {w}
            </p>
          ))}
        </div>
      )}

      <div>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
          Display
        </h2>
        <Toggle label="Trend" checked={settings.showTrend} onChange={(v) => update({ showTrend: v })} />
        <Toggle
          label="Extend Line"
          checked={settings.extendRight}
          onChange={(v) => update({ extendRight: v })}
        />

        <label className="mb-1 mt-2 block text-gray-300">Line Width</label>
        <input
          type="range"
          min={1}
          max={4}
          value={settings.lineWidth}
          onChange={(e) => update({ lineWidth: Number(e.target.value) })}
          className="mb-3 w-full"
        />

        <label className="mb-1 block text-gray-300">Line Style</label>
        <select
          className="mb-1 w-full rounded border border-border bg-panelAlt px-2 py-1.5 text-gray-100"
          value={settings.lineStyle}
          onChange={(e) => update({ lineStyle: e.target.value as LineStyleOption })}
        >
          <option value="Solid">Solid</option>
          <option value="Dashed">Dashed</option>
          <option value="Dotted">Dotted</option>
        </select>
      </div>

      <div>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
          Levels
        </h2>
        <div className="flex flex-col gap-1.5">
          {settings.levels.map((level, i) => (
            <div key={level.key} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={level.enabled}
                onChange={(e) => {
                  const levels = [...settings.levels];
                  levels[i] = { ...level, enabled: e.target.checked };
                  update({ levels });
                }}
                className="h-4 w-4 accent-blue-500"
              />
              <input
                type="color"
                value={level.color}
                onChange={(e) => {
                  const levels = [...settings.levels];
                  levels[i] = { ...level, color: e.target.value };
                  update({ levels });
                }}
                className="h-6 w-6 shrink-0 cursor-pointer rounded border border-border bg-transparent"
              />
              <input
                type="number"
                step={0.001}
                value={level.ratio}
                onChange={(e) => {
                  const ratio = Number(e.target.value);
                  const levels = [...settings.levels];
                  levels[i] = { ...level, ratio, label: ratio.toFixed(3) };
                  update({ levels });
                }}
                className="w-full rounded border border-border bg-panelAlt px-2 py-1 text-gray-100"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
