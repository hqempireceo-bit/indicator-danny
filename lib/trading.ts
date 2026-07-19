"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ClosedTrade, OrderSide, Position } from "./types";

export const PIP = 0.0001;
export const CONTRACT = 100000;
export const LEVERAGE = 100;

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function pipsToPrice(entry: number, pips: number, side: OrderSide, kind: "tp" | "sl"): number {
  const delta = pips * PIP;
  if (kind === "tp") return side === "buy" ? entry + delta : entry - delta;
  return side === "buy" ? entry - delta : entry + delta;
}

export function useTrading(bid: number | null, ask: number | null) {
  const [balance, setBalance] = useState(10000);
  const [positions, setPositions] = useState<Position[]>([]);
  const [history, setHistory] = useState<ClosedTrade[]>([]);
  const nextId = useRef(1);

  const placeOrder = useCallback(
    (side: OrderSide, lots: number, tp1Pips: number, tp2Pips: number, slPips: number) => {
      if (bid == null || ask == null) return;
      const entry = side === "buy" ? ask : bid;
      const pos: Position = {
        id: nextId.current++,
        side,
        entry,
        lots,
        tp1: tp1Pips > 0 ? pipsToPrice(entry, tp1Pips, side, "tp") : null,
        tp2: tp2Pips > 0 ? pipsToPrice(entry, tp2Pips, side, "tp") : null,
        sl: slPips > 0 ? pipsToPrice(entry, slPips, side, "sl") : null,
        tp1Hit: false,
        openedAt: Date.now(),
      };
      setPositions((prev) => [...prev, pos]);
    },
    [bid, ask]
  );

  const closePosition = useCallback((id: number, fraction: number, reason: string, fillPrice: number) => {
    setPositions((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      if (idx === -1) return prev;
      const pos = prev[idx];
      const closeLots = fraction >= 1 ? pos.lots : round2(pos.lots * fraction);
      if (closeLots <= 0) return prev;

      const dirMul = pos.side === "buy" ? 1 : -1;
      const pnl = (fillPrice - pos.entry) * dirMul * CONTRACT * closeLots;
      setBalance((b) => b + pnl);
      setHistory((h) =>
        [{ side: pos.side, lots: closeLots, entry: pos.entry, exit: fillPrice, pnl, reason, t: Date.now() }, ...h].slice(0, 30)
      );

      const remaining = round2(pos.lots - closeLots);
      if (remaining <= 0.0001) {
        return prev.filter((p) => p.id !== id);
      }
      const next = [...prev];
      const tp1JustHit = reason === "TP1 hit";
      next[idx] = {
        ...pos,
        lots: remaining,
        tp1Hit: tp1JustHit ? true : pos.tp1Hit,
        sl: tp1JustHit ? pos.entry : pos.sl, // move to breakeven after TP1
      };
      return next;
    });
  }, []);

  // Check every open position against the latest bid/ask for TP1/TP2/SL hits.
  useEffect(() => {
    if (bid == null || ask == null) return;
    positions.forEach((pos) => {
      if (pos.sl != null) {
        const slHit = pos.side === "buy" ? bid <= pos.sl : ask >= pos.sl;
        if (slHit) {
          closePosition(pos.id, 1, "Stop loss", pos.sl);
          return;
        }
      }
      if (!pos.tp1Hit && pos.tp1 != null) {
        const tp1Hit = pos.side === "buy" ? bid >= pos.tp1 : ask <= pos.tp1;
        if (tp1Hit) {
          closePosition(pos.id, 0.5, "TP1 hit", pos.tp1);
          return;
        }
      }
      if (pos.tp2 != null) {
        const tp2Hit = pos.side === "buy" ? bid >= pos.tp2 : ask <= pos.tp2;
        if (tp2Hit) closePosition(pos.id, 1, "TP2 hit", pos.tp2);
      }
    });
    // Only re-check when the price actually moves; `positions`/`closePosition`
    // are read from the latest render closure each time this does run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bid, ask]);

  const floatingPnl = positions.reduce((sum, pos) => {
    if (bid == null || ask == null) return sum;
    const cp = pos.side === "buy" ? bid : ask;
    const dirMul = pos.side === "buy" ? 1 : -1;
    return sum + (cp - pos.entry) * dirMul * CONTRACT * pos.lots;
  }, 0);
  const equity = balance + floatingPnl;
  const marginUsed = positions.reduce((sum, pos) => sum + (pos.lots * CONTRACT * (bid ?? 1)) / LEVERAGE, 0);

  return { balance, positions, history, placeOrder, closePosition, floatingPnl, equity, marginUsed };
}
