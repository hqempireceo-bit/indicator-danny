"use client";

import { OrderSide, Position } from "@/lib/types";
import { CONTRACT } from "@/lib/trading";

interface PositionsPanelProps {
  positions: Position[];
  bid: number | null;
  ask: number | null;
  onClose: (id: number, side: OrderSide) => void;
}

export default function PositionsPanel({ positions, bid, ask, onClose }: PositionsPanelProps) {
  return (
    <section>
      <h2 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
        Open Positions
        <span className="rounded-full bg-panelAlt px-1.5 text-[10px] font-bold text-gray-400">{positions.length}</span>
      </h2>
      {positions.length === 0 ? (
        <p className="text-xs text-gray-500">No open positions — place an order above.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {positions.map((p) => {
            const cp = p.side === "buy" ? bid : ask;
            const dirMul = p.side === "buy" ? 1 : -1;
            const pnl = cp != null ? (cp - p.entry) * dirMul * CONTRACT * p.lots : 0;
            return (
              <div key={p.id} className="rounded-lg border border-border bg-panelAlt p-2.5 text-xs">
                <div className="mb-1.5 flex items-center justify-between">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      p.side === "buy" ? "bg-buy/15 text-buy" : "bg-sell/15 text-sell"
                    }`}
                  >
                    {p.side.toUpperCase()} #{p.id}
                  </span>
                  <span className={`font-mono font-bold ${pnl >= 0 ? "text-buy" : "text-sell"}`}>
                    {pnl >= 0 ? "+" : "-"}${Math.abs(pnl).toFixed(2)}
                  </span>
                </div>
                <div className="mb-2 grid grid-cols-2 gap-x-3 gap-y-0.5 font-mono text-gray-400">
                  <span>
                    Lots <b className="text-gray-200">{p.lots.toFixed(2)}</b>
                  </span>
                  <span>
                    Entry <b className="text-gray-200">{p.entry.toFixed(5)}</b>
                  </span>
                  <span>
                    TP1{" "}
                    <b className={p.tp1Hit ? "text-accent" : "text-gray-200"}>
                      {p.tp1 != null ? p.tp1.toFixed(5) + (p.tp1Hit ? " ✓" : "") : "—"}
                    </b>
                  </span>
                  <span>
                    TP2 <b className="text-gray-200">{p.tp2 != null ? p.tp2.toFixed(5) : "—"}</b>
                  </span>
                  <span>
                    SL <b className="text-gray-200">{p.sl != null ? p.sl.toFixed(5) : "—"}</b>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onClose(p.id, p.side)}
                  className="w-full rounded border border-border py-1 text-[11px] text-gray-400 transition hover:border-sell hover:text-sell"
                >
                  Close position
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
