import { Candle } from "./types";

export type TradeSide = "buy" | "sell";

export interface Trade {
  side: TradeSide;
  entryPrice: number;
  entryTime: number;
  sl: number;
  tp1: number;
  tp2: number;
  tp3: number;
  tp1Hit: boolean;
  tp2Hit: boolean;
}

export function computeATR(candles: Candle[], period = 14): number | null {
  const n = candles.length;
  if (n < 2) return null;
  const trs: number[] = [];
  for (let i = Math.max(1, n - period); i < n; i++) {
    const c = candles[i];
    const p = candles[i - 1];
    trs.push(Math.max(c.high - c.low, Math.abs(c.high - p.close), Math.abs(c.low - p.close)));
  }
  if (trs.length === 0) return null;
  return trs.reduce((a, b) => a + b, 0) / trs.length;
}

export function getBidAsk(candles: Candle[], spreadFactor = 0.00008): { bid: number; ask: number } | null {
  if (candles.length === 0) return null;
  const last = candles[candles.length - 1];
  const spread = last.close * spreadFactor;
  return { bid: last.close - spread / 2, ask: last.close + spread / 2 };
}

export function openTrade(candles: Candle[], side: TradeSide): Trade | null {
  if (candles.length === 0) return null;
  const ba = getBidAsk(candles);
  if (!ba) return null;
  const atr = computeATR(candles, 14) ?? candles[candles.length - 1].close * 0.001;
  const entry = side === "buy" ? ba.ask : ba.bid;
  const entryTime = candles[candles.length - 1].time;
  const sl = side === "buy" ? entry - atr : entry + atr;
  const tp1 = side === "buy" ? entry + atr : entry - atr;
  const tp2 = side === "buy" ? entry + atr * 2 : entry - atr * 2;
  const tp3 = side === "buy" ? entry + atr * 3 : entry - atr * 3;
  return { side, entryPrice: entry, entryTime, sl, tp1, tp2, tp3, tp1Hit: false, tp2Hit: false };
}

export interface TradeTriggerResult {
  closed: boolean;
  reason?: string;
  updated: Trade;
}

export function checkTradeTriggers(trade: Trade, candles: Candle[]): TradeTriggerResult {
  const last = candles[candles.length - 1];
  const t: Trade = { ...trade };
  if (t.side === "buy") {
    if (last.low <= t.sl) return { closed: true, reason: "Stopped out", updated: t };
    if (!t.tp1Hit && last.high >= t.tp1) t.tp1Hit = true;
    if (!t.tp2Hit && last.high >= t.tp2) t.tp2Hit = true;
    if (last.high >= t.tp3) return { closed: true, reason: "TP3 hit", updated: t };
  } else {
    if (last.high >= t.sl) return { closed: true, reason: "Stopped out", updated: t };
    if (!t.tp1Hit && last.low <= t.tp1) t.tp1Hit = true;
    if (!t.tp2Hit && last.low <= t.tp2) t.tp2Hit = true;
    if (last.low <= t.tp3) return { closed: true, reason: "TP3 hit", updated: t };
  }
  return { closed: false, updated: t };
}

export function tradePL(trade: Trade, lastClose: number): number {
  return trade.side === "buy" ? lastClose - trade.entryPrice : trade.entryPrice - lastClose;
}

export function decimalsForSymbol(symbol: string): number {
  return symbol.includes("JPY") ? 3 : 5;
}
