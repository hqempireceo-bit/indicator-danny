"use client";

import { useEffect, useRef, useState } from "react";
import { Candle } from "./types";
import { CHART_TIMEFRAME_SECONDS } from "./timeframes";

const QUOTE_INTERVAL_MS = 15000;
const CANDLES_RESYNC_MS = 90000;
const SPREAD_PIPS = 1.2;
const MAX_CANDLES = 400;

export interface LiveFeedState {
  candles: Candle[];
  price: number | null;
  bid: number | null;
  ask: number | null;
  source: "live" | "mock" | "loading";
  error: string | null;
  lastUpdated: number | null;
}

/**
 * Polls the /api/quote and /api/candles routes (which proxy TwelveData
 * server-side) and stitches the latest tick into a live "forming" bar on
 * top of the last officially closed candle, the same way a real trading
 * platform builds its current in-progress bar between feed updates.
 */
export function useLiveFeed(): LiveFeedState {
  const [state, setState] = useState<LiveFeedState>({
    candles: [],
    price: null,
    bid: null,
    ask: null,
    source: "loading",
    error: null,
    lastUpdated: null,
  });
  const formingRef = useRef<Candle | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadCandles() {
      try {
        const res = await fetch("/api/candles", { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;
        const nowBucket = Math.floor(Date.now() / 1000 / CHART_TIMEFRAME_SECONDS) * CHART_TIMEFRAME_SECONDS;
        // The feed's most recent bar may represent the still-open current
        // bucket rather than a fully closed one — drop it and let the live
        // quote poll build the current bar instead, so timestamps stay
        // strictly increasing (a duplicate/out-of-order bucket crashes the
        // candlestick renderer).
        const candles: Candle[] = (data.candles ?? []).filter((c: Candle) => c.time < nowBucket);
        const last = candles[candles.length - 1];
        formingRef.current = last
          ? { time: nowBucket, open: last.close, high: last.close, low: last.close, close: last.close }
          : null;
        setState((s) => ({ ...s, candles, source: data.source, error: data.error ?? null }));
      } catch {
        // Keep whatever candles we already have on a network failure.
      }
    }

    async function loadQuote() {
      try {
        const res = await fetch("/api/quote", { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;
        const price: number = data.price;
        const spread = SPREAD_PIPS * 0.0001;
        const bid = Math.round((price - spread / 2) * 100000) / 100000;
        const ask = Math.round((price + spread / 2) * 100000) / 100000;
        const nowBucket = Math.floor(Date.now() / 1000 / CHART_TIMEFRAME_SECONDS) * CHART_TIMEFRAME_SECONDS;

        setState((s) => {
          let candles = s.candles;
          let forming = formingRef.current;
          if (!forming || forming.time !== nowBucket) {
            if (forming) candles = [...candles.slice(-MAX_CANDLES), forming];
            forming = { time: nowBucket, open: price, high: price, low: price, close: price };
          } else {
            forming = {
              ...forming,
              close: price,
              high: Math.max(forming.high, price),
              low: Math.min(forming.low, price),
            };
          }
          formingRef.current = forming;
          return { ...s, candles, price, bid, ask, source: data.source, error: data.error ?? null, lastUpdated: Date.now() };
        });
      } catch {
        // Keep the previous price on a network failure.
      }
    }

    loadCandles().then(loadQuote);
    const quoteTimer = setInterval(loadQuote, QUOTE_INTERVAL_MS);
    const candlesTimer = setInterval(loadCandles, CANDLES_RESYNC_MS);
    return () => {
      cancelled = true;
      clearInterval(quoteTimer);
      clearInterval(candlesTimer);
    };
  }, []);

  const candlesWithForming = formingRef.current ? [...state.candles, formingRef.current] : state.candles;
  return { ...state, candles: candlesWithForming };
}
