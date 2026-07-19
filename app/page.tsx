"use client";

import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import { DEFAULT_SETTINGS } from "@/lib/defaults";
import { FibSettings, Candle } from "@/lib/types";
import { computeFibonacci } from "@/lib/fibonacci";
import { tickCandles } from "@/lib/simulate";
import { Trade, openTrade, checkTradeTriggers, decimalsForSymbol } from "@/lib/trade";
import SettingsPanel from "@/components/SettingsPanel";
import TradeTicket from "@/components/TradeTicket";

const Chart = dynamic(() => import("@/components/Chart"), { ssr: false });

export default function Page() {
  const [settings, setSettings] = useState<FibSettings>(DEFAULT_SETTINGS);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [source, setSource] = useState<"live" | "simulated" | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trade, setTrade] = useState<Trade | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setTrade(null);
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
    const id = setInterval(load, 20_000);
    return () => clearInterval(id);
  }, [load]);

  // Simulated feed doesn't come from a real market, so give it a live feel by
  // ticking the last bar every second instead of sitting on a static snapshot.
  useEffect(() => {
    if (source !== "simulated") return;
    const id = setInterval(() => {
      setCandles((prev) => tickCandles(prev, settings.symbol, settings.chartInterval));
    }, 1000);
    return () => clearInterval(id);
  }, [source, settings.symbol, settings.chartInterval]);

  // Check SL/TP3 on every new candle tick and auto-close when hit.
  useEffect(() => {
    if (!trade || candles.length === 0) return;
    const result = checkTradeTriggers(trade, candles);
    if (result.closed) {
      const last = candles[candles.length - 1];
      const d = decimalsForSymbol(settings.symbol);
      const pl = result.updated.side === "buy" ? last.close - result.updated.entryPrice : result.updated.entryPrice - last.close;
      showToast(`${result.reason}: ${pl >= 0 ? "+" : ""}${pl.toFixed(d)} ${pl >= 0 ? "profit" : "loss"}`);
      setTrade(null);
    } else if (result.updated.tp1Hit !== trade.tp1Hit || result.updated.tp2Hit !== trade.tp2Hit) {
      setTrade(result.updated);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candles]);

  const handleBuy = useCallback(() => {
    setTrade((current) => current ?? openTrade(candles, "buy"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candles]);

  const handleSell = useCallback(() => {
    setTrade((current) => current ?? openTrade(candles, "sell"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candles]);

  const handleCloseTrade = useCallback(() => {
    if (!trade || candles.length === 0) return;
    const last = candles[candles.length - 1];
    const d = decimalsForSymbol(settings.symbol);
    const pl = trade.side === "buy" ? last.close - trade.entryPrice : trade.entryPrice - last.close;
    showToast(`Closed manually: ${pl >= 0 ? "+" : ""}${pl.toFixed(d)} ${pl >= 0 ? "profit" : "loss"}`);
    setTrade(null);
  }, [trade, candles, settings.symbol, showToast]);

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
              className={`flex items-center gap-1.5 rounded-full px-2 py-1 font-medium ${
                source === "live"
                  ? "bg-emerald-900/50 text-emerald-300"
                  : "bg-amber-900/50 text-amber-300"
              }`}
            >
              <span className="relative flex h-1.5 w-1.5">
                <span
                  className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                    source === "live" ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                <span
                  className={`relative inline-flex h-1.5 w-1.5 rounded-full ${
                    source === "live" ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
              </span>
              {source === "live" ? "Live data" : "Live (simulated feed)"}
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
              <Chart candles={candles} settings={settings} fib={fib} trade={trade} />
              <InfoOverlay settings={settings} fib={fib} />
              <TradeTicket
                candles={candles}
                symbol={settings.symbol}
                trade={trade}
                onBuy={handleBuy}
                onSell={handleSell}
                onClose={handleCloseTrade}
              />
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-red-400">
              {error ?? "No data"}
            </div>
          )}
          {toast && (
            <div className="absolute bottom-10 left-3 z-10 rounded-md border border-border bg-panel2 px-3 py-1.5 font-mono text-xs text-gray-100 shadow-lg">
              {toast}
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
