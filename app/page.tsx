"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import ControlPanel from "@/components/ControlPanel";
import { generateMockCandles } from "@/lib/mockData";
import { computeFibonacci } from "@/lib/fibonacci";
import { DEFAULT_SETTINGS } from "@/lib/defaultSettings";
import { FibSettings } from "@/lib/types";

const Chart = dynamic(() => import("@/components/Chart"), { ssr: false });

export default function Home() {
  const [settings, setSettings] = useState<FibSettings>(DEFAULT_SETTINGS);
  const candles = useMemo(() => generateMockCandles(), []);
  const fib = useMemo(() => computeFibonacci(candles, settings), [candles, settings]);

  return (
    <main className="flex h-screen w-screen flex-col bg-[#0b0d0f] text-gray-100">
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <div>
          <h1 className="text-base font-semibold">Fibonacci Retracement MTF/LOG</h1>
          <p className="text-xs text-gray-500">
            Multi-timeframe Fibonacci retracement with linear/logarithmic scaling &mdash; interactive
            preview on synthetic EUR/USD data
          </p>
        </div>
        <span className="rounded-full border border-border px-3 py-1 text-xs text-gray-400">
          Demo data &middot; not investment advice
        </span>
      </header>

      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1">
          <Chart
            candles={candles}
            fib={fib}
            lineWidth={settings.lineWidth}
            lineStyle={settings.lineStyle}
          />
        </div>
        <div className="w-72 shrink-0 border-l border-border">
          <ControlPanel settings={settings} onChange={setSettings} warnings={fib.warnings} />
        </div>
      </div>
    </main>
  );
}
