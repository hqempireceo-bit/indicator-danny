"use client";

import { ClosedTrade } from "@/lib/types";

export default function TradeLog({ history }: { history: ClosedTrade[] }) {
  return (
    <section>
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Trade Log</h2>
      {history.length === 0 ? (
        <p className="text-xs text-gray-500">No closed trades yet.</p>
      ) : (
        <div className="flex max-h-56 flex-col gap-1.5 overflow-y-auto">
          {history.map((h, i) => (
            <div
              key={i}
              className="flex items-center justify-between rounded border border-border bg-panelAlt px-2 py-1 font-mono text-[11px]"
            >
              <span className="text-gray-500">
                {h.side.toUpperCase()} {h.lots.toFixed(2)} &middot; {h.reason}
              </span>
              <span className={h.pnl >= 0 ? "font-bold text-buy" : "font-bold text-sell"}>
                {h.pnl >= 0 ? "+" : "-"}${Math.abs(h.pnl).toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
