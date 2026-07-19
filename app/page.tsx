"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { DEFAULT_SETTINGS } from "@/lib/defaults";
import { FibSettings, Candle } from "@/lib/types";
import { computeFibonacci } from "@/lib/fibonacci";
import SettingsPanel from "@/components/SettingsPanel";

const Chart = dynamic(() => import("@/components/Chart"), { ssr: false });

export default function Page() {
  const [settings, setSettings] = useState<FibSettings>(DEFAULT_SETTINGS);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [source, setSource] = useState<"live" | "simulated" | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/forex?symbol=${encodeURIComponent(settings.symbol)}&interval=${settings.chartInterval}`
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to load data");
      setCandles(json.candles);
      setSource(json.source);
      if (json.source === "simulated") {
        setError(json.liveError ?? "Live feed unavailable, showing simulated data.");
      }
    } catch (e: any) {
      setError(e.message ?? "Failed to load data");
      setCandles([]);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.symbol, settings.chartInterval]);

  useEffect(() => {
    load();
    const id = setInterval(load, 60_000);
    return () => clearInterval(id);
  }, [load]);

  const fib = useMemo(() => {
    if (candles.length === 0) return null;
    return computeFibonacci(
      candles,
      settings.tf,
      settings.reference,
      settings.scale,
      settings.avoidRepaint,
      settings.chartInterval,
      settings.levels
    );
  }, [candles, settings]);

  return (
    <main className="flex h-screen w-screen flex-col bg-[#0b0d12]">
      <header className="flex items-center justify-between border-b border-border bg-panel px-4 py-3">
        <div>
          <h1 className="text-sm font-semibold text-gray-100">
            Fibonacci Retracement MTF/LOG
          </h1>
          <p className="text-xs text-gray-500">
            Forex multi-timeframe / logarithmic retracement indicator — preview build
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          {source && (
            <span
              className={`rounded-full px-2 py-1 font-medium ${
                source === "live"
                  ? "bg-emerald-900/50 text-emerald-300"
                  : "bg-amber-900/50 text-amber-300"
              }`}
            >
              {source === "live" ? "Live data" : "Simulated data"}
            </span>
          )}
          <button
            onClick={load}
            className="rounded-md border border-border px-3 py-1.5 text-gray-300 hover:bg-panel2"
          >
            Refresh
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <div className="relative min-w-0 flex-1">
          {loading && candles.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-gray-500">
              Loading forex data…
            </div>
          ) : candles.length > 0 && fib ? (
            <>
              <Chart candles={candles} settings={settings} fib={fib} />
              <InfoOverlay settings={settings} fib={fib} />
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-red-400">
              {error ?? "No data"}
            </div>
          )}
          {error && candles.length > 0 && (
            <div className="absolute bottom-3 left-3 rounded-md border border-amber-700/50 bg-amber-950/70 px-3 py-1.5 text-xs text-amber-300">
              {error}
            </div>
          )}
        </div>
        <aside className="w-[320px] shrink-0 border-l border-border bg-panel">
          <SettingsPanel settings={settings} onChange={setSettings} />
        </aside>
      </div>
    </main>
  );
}

function InfoOverlay({
  settings,
  fib,
}: {
  settings: FibSettings;
  fib: ReturnType<typeof computeFibonacci>;
}) {
  const msgs: string[] = [];
  if (fib.warnings.timeframeTooSmall) {
    msgs.push(`The requested timeframe '${settings.tf}' is too small. Select a higher timeframe.`);
  }
  if (fib.warnings.timeframeTooBig) {
    const start = fib.firstBarTime
      ? new Date(fib.firstBarTime * 1000).toISOString().slice(0, 16).replace("T", " ")
      : "n/a";
    msgs.push(
      `The requested timeframe '${settings.tf}' is too big. Select a lower timeframe. The chart starts from: ${start}`
    );
  }
  if (fib.warnings.referenceTooBig) {
    msgs.push(
      `The requested Reference '${settings.tf}[${settings.reference}]' is too big. Select a lower reference. Max: ${fib.warnings.maxReference}`
    );
  }
  if (msgs.length === 0) return null;
  return (
    <div className="absolute right-3 top-3 max-w-xs rounded-md border border-border bg-panel/95 p-3 text-[11px] leading-snug text-gray-300 shadow-lg">
      {msgs.map((m, i) => (
        <p key={i} className={i > 0 ? "mt-2" : ""}>
          {m}
        </p>
      ))}
    </div>
  );
}
