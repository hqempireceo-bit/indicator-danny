"use client";

import { useState } from "react";
import { OrderSide } from "@/lib/types";
import { CONTRACT, PIP } from "@/lib/trading";

interface OrderTicketProps {
  bid: number | null;
  ask: number | null;
  onOrder: (side: OrderSide, lots: number, tp1: number, tp2: number, sl: number) => void;
}

export default function OrderTicket({ bid, ask, onOrder }: OrderTicketProps) {
  const [lots, setLots] = useState(0.1);
  const [tp1, setTp1] = useState(15);
  const [tp2, setTp2] = useState(30);
  const [sl, setSl] = useState(20);

  const pipValue = PIP * CONTRACT * lots;

  return (
    <section>
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">New Order</h2>
      <label className="mb-2 block text-xs text-gray-400">
        Lot size
        <input
          type="number"
          step={0.01}
          min={0.01}
          max={20}
          value={lots}
          onChange={(e) => setLots(Math.max(0.01, Number(e.target.value) || 0.01))}
          className="mt-1 w-full rounded border border-border bg-panelAlt px-2 py-1.5 text-sm text-gray-100"
        />
      </label>
      <div className="mb-2 grid grid-cols-3 gap-2">
        <label className="text-xs text-gray-400">
          TP1 (pips)
          <input
            type="number"
            min={0}
            value={tp1}
            onChange={(e) => setTp1(Math.max(0, Number(e.target.value) || 0))}
            className="mt-1 w-full rounded border border-border bg-panelAlt px-2 py-1 text-sm text-gray-100"
          />
        </label>
        <label className="text-xs text-gray-400">
          TP2 (pips)
          <input
            type="number"
            min={0}
            value={tp2}
            onChange={(e) => setTp2(Math.max(0, Number(e.target.value) || 0))}
            className="mt-1 w-full rounded border border-border bg-panelAlt px-2 py-1 text-sm text-gray-100"
          />
        </label>
        <label className="text-xs text-gray-400">
          SL (pips)
          <input
            type="number"
            min={0}
            value={sl}
            onChange={(e) => setSl(Math.max(0, Number(e.target.value) || 0))}
            className="mt-1 w-full rounded border border-border bg-panelAlt px-2 py-1 text-sm text-gray-100"
          />
        </label>
      </div>
      <p className="mb-3 text-[11px] leading-relaxed text-gray-500">
        Pip value <span className="text-gray-300">${pipValue.toFixed(2)}</span> &middot; potential TP1{" "}
        <span className="text-buy">+${(tp1 * pipValue).toFixed(2)}</span> &middot; potential SL{" "}
        <span className="text-sell">-${(sl * pipValue).toFixed(2)}</span>
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={bid == null}
          onClick={() => onOrder("sell", lots, tp1, tp2, sl)}
          className="rounded-lg bg-sell px-2 py-2.5 text-center font-bold text-white transition active:scale-[0.97] disabled:opacity-40"
        >
          <div className="text-xs tracking-wide">SELL</div>
          <div className="font-mono text-sm font-normal opacity-90">{bid != null ? bid.toFixed(5) : "—"}</div>
        </button>
        <button
          type="button"
          disabled={ask == null}
          onClick={() => onOrder("buy", lots, tp1, tp2, sl)}
          className="rounded-lg bg-buy px-2 py-2.5 text-center font-bold text-white transition active:scale-[0.97] disabled:opacity-40"
        >
          <div className="text-xs tracking-wide">BUY</div>
          <div className="font-mono text-sm font-normal opacity-90">{ask != null ? ask.toFixed(5) : "—"}</div>
        </button>
      </div>
    </section>
  );
}
