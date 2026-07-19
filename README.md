# Fibonacci Retracement MTF/LOG — Web Preview

An interactive browser preview of the **Fibonacci Retracement MTF/LOG**
TradingView indicator, rebuilt in Next.js + [lightweight-charts](https://tradingview.github.io/lightweight-charts/)
so it can be demoed outside of TradingView (e.g. on Vercel).

Pine Script only runs inside TradingView, so this app is a separate
reimplementation of the same swing-detection and retracement math, driven
by generated (mock) EUR/USD-style candles rather than live broker data.

## What it does

- Aggregates the chart's base candles into a selectable higher timeframe
  (4H / 12H / 1D / 2D / 3D / 1W) and tracks the running swing high/low
  within each anchor period, same as the original `f_ret()` function.
- Detects trend direction from which extreme (swing high or swing low)
  occurred first within the anchor period.
- Computes each Fibonacci level using either the **linear** formula
  (`y1*k + y2*(1-k)`) or the **logarithmic** formula
  (`y2 * exp(ln(y1/y2)*k)`), matching the original script.
- Renders the level lines, an optional dashed trend line, and anchor (⚓)
  markers on a live candlestick chart.
- Exposes the same controls as the original inputs: timeframe, reference
  (Nth previous period), scale, avoid‑repaint, trend, extend, line
  width/style, and per‑level enable/color/ratio.

## Running locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Project layout

- `lib/mockData.ts` — deterministic seeded random-walk generator for demo
  OHLC candles (not real market data).
- `lib/fibonacci.ts` — port of the indicator's swing-detection and
  retracement math to TypeScript.
- `lib/timeframes.ts` — higher-timeframe bucket alignment helpers.
- `components/Chart.tsx` — lightweight-charts wiring (candles, fib level
  lines, price-axis labels, trend line, anchor markers).
- `components/ControlPanel.tsx` — the settings panel.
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

- Data is synthetic, generated client-side; it is not a real price feed.
- Higher-timeframe buckets are aligned to UTC epoch boundaries (Monday
  00:00 UTC for weekly), not exchange session time.
- The "Label Position" bar-offset input isn't replicated — level prices
  are shown as price-axis tags via lightweight-charts' built-in price
  line labels instead.
- No PineScreener/alertcondition equivalents (this isn't a TradingView
  script), though the same crossover/crossunder levels are computed and
  could be wired to alerts if this were connected to a live feed.

## Deploying

This is a standard Next.js app — deploy with `vercel deploy` or via the
Vercel dashboard, no special configuration required.
