"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import ControlPanel from "@/components/ControlPanel";
import OrderTicket from "@/components/OrderTicket";
import PositionsPanel from "@/components/PositionsPanel";
import AccountPanel from "@/components/AccountPanel";
import TradeLog from "@/components/TradeLog";
import { useLiveFeed } from "@/lib/useLiveFeed";
import { useTrading } from "@/lib/trading";
import { computeFibonacci } from "@/lib/fibonacci";
import { DEFAULT_SETTINGS } from "@/lib/defaultSettings";
import { FibSettings } from "@/lib/types";

const Chart = dynamic(() => import("@/components/Chart"), { ssr: false });

export default function Home() {
  const [settings, setSettings] = useState<FibSettings>(DEFAULT_SETTINGS);
  const feed = useLiveFeed();
  const trading = useTrading(feed.bid, feed.ask);
  const fib = useMemo(() => computeFibonacci(feed.candles, settings), [feed.candles, settings]);

  const isLive = feed.source === "live";
  const isLoading = feed.source === "loading";

  return (
    <main className="flex h-screen w-screen flex-col bg-[#0b0d0f] text-gray-100">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="text-base font-semibold">EUR/USD</h1>
            {feed.price != null && <span className="font-mono text-xl font-semibold">{feed.price.toFixed(5)}</span>}
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide ${
                isLive ? "bg-buy/15 text-buy" : isLoading ? "bg-border text-gray-400" : "bg-accent/15 text-accent"
              }`}
            >
              {isLive ? "● LIVE" : isLoading ? "CONNECTING…" : "DEMO DATA"}
            </span>
          </div>
          <p className="text-xs text-gray-500">
            Fibonacci Retracement MTF/LOG &mdash; multi-timeframe retracement with live paper trading
          </p>
        </div>
        {feed.bid != null && feed.ask != null && (
          <div className="flex gap-4 font-mono text-xs text-gray-400">
            <span>
              Bid <b className="text-gray-100">{feed.bid.toFixed(5)}</b>
            </span>
            <span>
              Ask <b className="text-gray-100">{feed.ask.toFixed(5)}</b>
            </span>
          </div>
        )}
      </header>

      {feed.source === "mock" && (
        <div className="border-b border-amber-700/40 bg-amber-950/30 px-4 py-1.5 text-xs text-amber-300">
          {feed.error
            ? `Live feed unavailable (${feed.error}) — showing demo data.`
            : "No TWELVEDATA_API_KEY configured — showing demo data. Add the key in your Vercel project settings to enable live EUR/USD prices."}
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1">
          <Chart
            candles={feed.candles}
            fib={fib}
            positions={trading.positions}
            lineWidth={settings.lineWidth}
            lineStyle={settings.lineStyle}
          />
        </div>
        <aside className="flex w-80 shrink-0 flex-col divide-y divide-border overflow-y-auto border-l border-border bg-panel">
          <div className="p-4">
            <ControlPanel settings={settings} onChange={setSettings} warnings={fib.warnings} />
          </div>
          <div className="p-4">
            <OrderTicket bid={feed.bid} ask={feed.ask} onOrder={trading.placeOrder} />
          </div>
          <div className="p-4">
            <AccountPanel
              balance={trading.balance}
              floatingPnl={trading.floatingPnl}
              equity={trading.equity}
              marginUsed={trading.marginUsed}
            />
          </div>
          <div className="p-4">
            <PositionsPanel
              positions={trading.positions}
              bid={feed.bid}
              ask={feed.ask}
              onClose={(id, side) => {
                const fill = side === "buy" ? feed.bid : feed.ask;
                if (fill != null) trading.closePosition(id, 1, "Manual close", fill);
              }}
            />
          </div>
          <div className="p-4">
            <TradeLog history={trading.history} />
          </div>
        </aside>
      </div>
    </main>
  );
}
