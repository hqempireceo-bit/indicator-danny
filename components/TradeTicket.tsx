"use client";

import { Candle } from "@/lib/types";
import { Trade, getBidAsk, tradePL, decimalsForSymbol } from "@/lib/trade";

interface Props {
  candles: Candle[];
  symbol: string;
  trade: Trade | null;
  onBuy: () => void;
  onSell: () => void;
  onClose: () => void;
}

export default function TradeTicket({ candles, symbol, trade, onBuy, onSell, onClose }: Props) {
  const d = decimalsForSymbol(symbol);
  const ba = getBidAsk(candles);

  if (!trade) {
    return (
      <div className="absolute left-3 top-3 z-10 flex gap-1.5">
        <button
          onClick={onSell}
          disabled={!ba}
          className="flex min-w-[82px] flex-col items-center gap-0.5 rounded-md border border-red-500/45 bg-red-500/15 px-3.5 py-1.5 text-[11.5px] font-bold uppercase tracking-wide text-red-400 hover:bg-red-500/25 disabled:opacity-40"
        >
          Sell
          <span className="font-mono text-xs font-semibold normal-case tracking-normal">
            {ba ? ba.bid.toFixed(d) : "—"}
          </span>
        </button>
        <button
          onClick={onBuy}
          disabled={!ba}
          className="flex min-w-[82px] flex-col items-center gap-0.5 rounded-md border border-emerald-500/45 bg-emerald-500/15 px-3.5 py-1.5 text-[11.5px] font-bold uppercase tracking-wide text-emerald-400 hover:bg-emerald-500/25 disabled:opacity-40"
        >
          Buy
          <span className="font-mono text-xs font-semibold normal-case tracking-normal">
            {ba ? ba.ask.toFixed(d) : "—"}
          </span>
        </button>
      </div>
    );
  }

  const last = candles[candles.length - 1];
  const pl = tradePL(trade, last.close);
  const plPct = (pl / trade.entryPrice) * 100;
  const positive = pl >= 0;

  return (
    <div className="absolute left-3 top-3 z-10 min-w-[210px] rounded-lg border border-border bg-panel2 p-2.5 font-mono text-[11.5px] tabular-nums">
      <div className="mb-1 flex items-center justify-between">
        <span
          className={`rounded px-1.5 py-0.5 font-sans text-[10px] font-bold uppercase ${
            trade.side === "buy" ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
          }`}
        >
          {trade.side}
        </span>
        <span>{trade.entryPrice.toFixed(d)}</span>
      </div>
      <div className="mb-1 flex justify-between">
        <span className="font-sans text-gray-400">P/L</span>
        <span className={positive ? "text-emerald-400" : "text-red-400"}>
          {positive ? "+" : ""}
          {pl.toFixed(d)} ({positive ? "+" : ""}
          {plPct.toFixed(2)}%)
        </span>
      </div>
      <div className="mb-1 flex justify-between">
        <span className="font-sans text-gray-400">SL</span>
        <span>{trade.sl.toFixed(d)}</span>
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="font-sans text-gray-400">TP1 / TP2 / TP3</span>
        <span>
          {trade.tp1.toFixed(d)} / {trade.tp2.toFixed(d)} / {trade.tp3.toFixed(d)}
        </span>
      </div>
      <button
        onClick={onClose}
        className="mt-2 w-full rounded border border-border py-1.5 font-sans text-[11px] text-gray-400 hover:bg-panel hover:text-gray-100"
      >
        Close Position
      </button>
    </div>
  );
}
