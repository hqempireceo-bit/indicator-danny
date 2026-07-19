# Fibonacci Retracement MTF/LOG — Live Trading Terminal

An interactive browser preview of the **Fibonacci Retracement MTF/LOG**
TradingView indicator, rebuilt in Next.js + [lightweight-charts](https://tradingview.github.io/lightweight-charts/),
now driven by a real live EUR/USD feed and extended with a paper-trading
order ticket (Buy/Sell, TP1/TP2, Stop Loss).

Pine Script only runs inside TradingView, so this app is a separate
reimplementation of the same swing-detection and retracement math, applied
to real intraday forex prices via a server-side API route.

## What it does

- Fetches live EUR/USD quotes and 1-minute candles from
  [TwelveData](https://twelvedata.com) through server-side API routes
  (`app/api/quote`, `app/api/candles`), so the API key never reaches the
  browser.
- Aggregates candles into a selectable higher timeframe (30M / 1H / 4H /
  12H / 1D / 2D / 3D / 1W) and tracks the running swing high/low within
  each anchor period, same as the original `f_ret()` function.
- Detects trend direction from which extreme (swing high or swing low)
  occurred first within the anchor period.
- Computes each Fibonacci level using either the **linear** formula
  (`y1*k + y2*(1-k)`) or the **logarithmic** formula
  (`y2 * exp(ln(y1/y2)*k)`), matching the original script.
- Renders the level lines, an optional dashed trend line, and anchor (⚓)
  markers on a live candlestick chart.
- **Order ticket**: place simulated Buy/Sell orders against the live bid/ask
  with lot size, TP1, TP2, and Stop Loss (in pips). TP1 closes half the
  position and moves the stop to breakeven; TP2 closes the rest; the stop
  loss closes everything. Entry/TP/SL are drawn as price lines on the
  chart, and open positions, floating P&L, equity, and a trade log are all
  shown live in the sidebar.
- This is **paper trading only** — no real broker account or real money is
  involved. Buy/Sell simulate fills against the real live price; nothing is
  ever sent to a broker.

## Live data setup (TwelveData)

1. Create a free account at [twelvedata.com](https://twelvedata.com) and
   copy your API key from the dashboard.
2. Locally: copy `.env.local.example` to `.env.local` and paste the key
   into `TWELVEDATA_API_KEY`.
3. On Vercel: **Project → Settings → Environment Variables**, add
   `TWELVEDATA_API_KEY` with your key, then redeploy.

Without a key configured (or if TwelveData is unreachable), the app
automatically falls back to synthetic demo data and shows a **"DEMO DATA"**
badge in the header instead of **"● LIVE"** — it never breaks, it just
tells you plainly which one you're looking at.

**Free-tier rate limits**: TwelveData's free plan allows ~800 requests/day
and 8/minute. This app polls the quote endpoint every 15s and resyncs
candles every 90s (~5 requests/min), which comfortably fits the per-minute
limit but will exhaust the daily quota after a few hours of continuous
viewing. That's intentional — it's tuned for demoing/previewing, not for
leaving a tab open all day. Adjust `QUOTE_INTERVAL_MS` /
`CANDLES_RESYNC_MS` in `lib/useLiveFeed.ts` if you're on a paid plan.

## Running locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Project layout

- `app/api/quote/route.ts` — server route proxying TwelveData's live quote
  endpoint, with an in-memory throttle cache and a deterministic mock
  fallback.
- `app/api/candles/route.ts` — server route proxying TwelveData's 1-minute
  `time_series` endpoint, with the same fallback behavior.
- `lib/useLiveFeed.ts` — client hook that polls both routes and stitches
  live ticks into a "forming" candle on top of the last closed bar.
- `lib/trading.ts` — paper-trading hook: order placement, TP1/TP2/SL
  execution, floating P&L, equity, margin.
- `lib/mockData.ts` — deterministic seeded random-walk generator used only
  as the demo-data fallback.
- `lib/fibonacci.ts` — port of the indicator's swing-detection and
  retracement math to TypeScript (data-source agnostic).
- `lib/timeframes.ts` — higher-timeframe bucket alignment helpers (base
  resolution: 1-minute bars, matching the live feed).
- `components/Chart.tsx` — lightweight-charts wiring (candles, fib level
  lines, trend line, anchor markers, and open-position entry/TP/SL lines).
- `components/ControlPanel.tsx` — the Fibonacci settings panel.
- `components/OrderTicket.tsx`, `PositionsPanel.tsx`, `AccountPanel.tsx`,
  `TradeLog.tsx` — the trading sidebar.
- `pinescript/fibonacci-retracement-mtf-log.pine` — the original indicator
  source, cleaned up for TradingView (see note below).

## Note on the original Pine Script

The `.pine` source in this repo has been de-duplicated: the version
originally supplied had the function body, the plot/alert block, and the
`// Info` variables pasted in twice in a row, which would fail to compile
in TradingView (duplicate variable/plot declarations). The file here is
the single, valid version, unaltered otherwise.

## Known simplifications vs. the original indicator

This is a **preview/demo**, not a pixel-perfect port:

- "MTF" here means an adjustable higher-timeframe bucket over the live
  1-minute feed, not multiple independently-configured chart timeframes.
- Trading is simulated (paper trading) against the real live price; no
  broker integration, no real money.
- The "Label Position" bar-offset input isn't replicated — level prices
  are shown as price-axis tags via lightweight-charts' built-in price
  line labels instead.
- No PineScreener/alertcondition equivalents (this isn't a TradingView
  script).

## Deploying

Standard Next.js app — deploy with `vercel deploy` or via the Vercel
dashboard. Remember to set `TWELVEDATA_API_KEY` in the project's
Environment Variables for live data (see above).
