"use client";

import { useEffect, useRef } from "react";
import {
  createChart,
  IChartApi,
  ISeriesApi,
  IPriceLine,
  LineStyle,
  LineWidth,
  UTCTimestamp,
  ColorType,
  CrosshairMode,
} from "lightweight-charts";
import { Candle, FibResult, LineStyleOption, Position } from "@/lib/types";

interface ChartProps {
  candles: Candle[];
  fib: FibResult;
  positions: Position[];
  bid: number | null;
  ask: number | null;
  lineWidth: number;
  lineStyle: LineStyleOption;
}

const BLUE = "#2f6fed";

function toLineStyle(style: LineStyleOption): LineStyle {
  switch (style) {
    case "Dashed":
      return LineStyle.Dashed;
    case "Dotted":
      return LineStyle.Dotted;
    default:
      return LineStyle.Solid;
  }
}

export default function Chart({ candles, fib, positions, bid, ask, lineWidth, lineStyle }: ChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const levelSeriesRef = useRef<ISeriesApi<"Line">[]>([]);
  const priceLinesRef = useRef<IPriceLine[]>([]);
  const trendSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const positionLinesRef = useRef<IPriceLine[]>([]);
  const bidLineRef = useRef<IPriceLine | null>(null);
  const askLineRef = useRef<IPriceLine | null>(null);

  // Create the chart + candlestick series once.
  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "#0b0d0f" },
        textColor: "#c7ccd1",
      },
      grid: {
        vertLines: { color: "#181c20" },
        horzLines: { color: "#181c20" },
      },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: "#262b30" },
      timeScale: {
        borderColor: "#262b30",
        timeVisible: true,
        secondsVisible: false,
        minBarSpacing: 0.05,
        rightOffset: 15,
      },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: true },
      handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true },
      autoSize: true,
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: "#26a69a",
      downColor: "#ef5350",
      borderVisible: false,
      wickUpColor: "#26a69a",
      wickDownColor: "#ef5350",
      priceFormat: { type: "price", precision: 5, minMove: 0.00001 },
      lastValueVisible: false,
      priceLineVisible: false,
    });

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;

    return () => {
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
      levelSeriesRef.current = [];
      priceLinesRef.current = [];
      trendSeriesRef.current = null;
      positionLinesRef.current = [];
      bidLineRef.current = null;
      askLineRef.current = null;
    };
  }, []);

  // Load candle data.
  useEffect(() => {
    const series = candleSeriesRef.current;
    if (!series || candles.length === 0) return;
    series.setData(
      candles.map((c) => ({
        time: c.time as UTCTimestamp,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }))
    );
    chartRef.current?.timeScale().fitContent();
  }, [candles]);

  // Draw / redraw the anchored ⚓ markers.
  useEffect(() => {
    const series = candleSeriesRef.current;
    if (!series) return;
    series.setMarkers(
      fib.anchorMarkers.map((t) => ({
        time: t as UTCTimestamp,
        position: "aboveBar" as const,
        color: "#5b6167",
        shape: "circle" as const,
        size: 0.55,
      }))
    );
  }, [fib.anchorMarkers]);

  // Draw / redraw fib level segments + axis price labels.
  useEffect(() => {
    const chart = chartRef.current;
    const candleSeries = candleSeriesRef.current;
    if (!chart || !candleSeries) return;

    levelSeriesRef.current.forEach((s) => chart.removeSeries(s));
    levelSeriesRef.current = [];
    priceLinesRef.current.forEach((pl) => candleSeries.removePriceLine(pl));
    priceLinesRef.current = [];

    for (const level of fib.levels) {
      if (!level.enabled) continue;

      const lineSeries = chart.addLineSeries({
        color: level.color,
        lineWidth: Math.min(Math.max(lineWidth, 1), 4) as LineWidth,
        lineStyle: toLineStyle(lineStyle),
        lastValueVisible: false,
        priceLineVisible: false,
        crosshairMarkerVisible: false,
      });
      lineSeries.setData([
        { time: fib.segmentStart as UTCTimestamp, value: level.price },
        { time: fib.segmentEnd as UTCTimestamp, value: level.price },
      ]);
      levelSeriesRef.current.push(lineSeries);

      const priceLine = candleSeries.createPriceLine({
        price: level.price,
        color: level.color,
        lineWidth: 1,
        lineVisible: false,
        axisLabelVisible: true,
        title: `${level.label}`,
      });
      priceLinesRef.current.push(priceLine);
    }
  }, [fib.levels, fib.segmentStart, fib.segmentEnd, lineWidth, lineStyle]);

  // Draw / redraw the dashed trend (swing) line.
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    if (trendSeriesRef.current) {
      chart.removeSeries(trendSeriesRef.current);
      trendSeriesRef.current = null;
    }

    if (!fib.trend) return;

    const trendSeries = chart.addLineSeries({
      color: "rgba(199, 204, 209, 0.35)",
      lineWidth: 1,
      lineStyle: LineStyle.Dashed,
      lastValueVisible: false,
      priceLineVisible: false,
      crosshairMarkerVisible: false,
    });
    trendSeries.setData([
      { time: fib.trend.x1 as UTCTimestamp, value: fib.trend.y1 },
      { time: fib.trend.x2 as UTCTimestamp, value: fib.trend.y2 },
    ]);
    trendSeriesRef.current = trendSeries;
  }, [fib.trend]);

  // Draw / redraw entry, TP1, TP2 and SL lines for every open position.
  useEffect(() => {
    const candleSeries = candleSeriesRef.current;
    if (!candleSeries) return;

    positionLinesRef.current.forEach((pl) => candleSeries.removePriceLine(pl));
    positionLinesRef.current = [];

    positions.forEach((p) => {
      // "Buyer" / "Seller" entry marker, per the SMC-style reference the
      // user asked to match: a blue badge on the axis + inline tag on the line.
      positionLinesRef.current.push(
        candleSeries.createPriceLine({
          price: p.entry,
          color: BLUE,
          lineWidth: 1,
          lineStyle: LineStyle.Solid,
          axisLabelVisible: true,
          axisLabelColor: BLUE,
          axisLabelTextColor: "#ffffff",
          title: `#${p.id} ${p.side === "buy" ? "Buyer" : "Seller"}`,
        })
      );
      if (p.tp1 != null && !p.tp1Hit) {
        positionLinesRef.current.push(
          candleSeries.createPriceLine({
            price: p.tp1,
            color: "#26b876",
            lineWidth: 2,
            lineStyle: LineStyle.Dashed,
            axisLabelVisible: true,
            axisLabelColor: "#26b876",
            axisLabelTextColor: "#06251a",
            title: "TP 1",
          })
        );
      }
      if (p.tp2 != null) {
        positionLinesRef.current.push(
          candleSeries.createPriceLine({
            price: p.tp2,
            color: "#26b876",
            lineWidth: 2,
            lineStyle: LineStyle.Dashed,
            axisLabelVisible: true,
            axisLabelColor: "#26b876",
            axisLabelTextColor: "#06251a",
            title: "TP 2",
          })
        );
      }
      if (p.sl != null) {
        positionLinesRef.current.push(
          candleSeries.createPriceLine({
            price: p.sl,
            color: "#e5484d",
            lineWidth: 2,
            lineStyle: LineStyle.Dashed,
            axisLabelVisible: true,
            axisLabelColor: "#e5484d",
            axisLabelTextColor: "#ffffff",
            title: "SL",
          })
        );
      }
    });
  }, [positions]);

  // Live Bid / Ask badges pinned to the right price axis, matching the
  // red Ask / blue Bid reference style.
  useEffect(() => {
    const candleSeries = candleSeriesRef.current;
    if (!candleSeries) return;

    if (bid == null) {
      if (bidLineRef.current) {
        candleSeries.removePriceLine(bidLineRef.current);
        bidLineRef.current = null;
      }
    } else if (bidLineRef.current) {
      bidLineRef.current.applyOptions({ price: bid });
    } else {
      bidLineRef.current = candleSeries.createPriceLine({
        price: bid,
        color: BLUE,
        lineWidth: 1,
        lineStyle: LineStyle.Dotted,
        axisLabelVisible: true,
        axisLabelColor: BLUE,
        axisLabelTextColor: "#ffffff",
        title: "Bid",
      });
    }

    if (ask == null) {
      if (askLineRef.current) {
        candleSeries.removePriceLine(askLineRef.current);
        askLineRef.current = null;
      }
    } else if (askLineRef.current) {
      askLineRef.current.applyOptions({ price: ask });
    } else {
      askLineRef.current = candleSeries.createPriceLine({
        price: ask,
        color: "#e5484d",
        lineWidth: 1,
        lineStyle: LineStyle.Dotted,
        axisLabelVisible: true,
        axisLabelColor: "#e5484d",
        axisLabelTextColor: "#ffffff",
        title: "Ask",
      });
    }
  }, [bid, ask]);

  function zoomBy(factor: number) {
    const chart = chartRef.current;
    if (!chart) return;
    const ts = chart.timeScale();
    const range = ts.getVisibleLogicalRange();
    if (!range) return;
    const center = (range.from + range.to) / 2;
    const half = (range.to - range.from) / 2 / factor;
    ts.setVisibleLogicalRange({ from: center - half, to: center + half });
  }

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />
      <div className="absolute right-3 top-3 z-10 flex gap-1 rounded-lg border border-border bg-panel/90 p-1 backdrop-blur">
        <button
          type="button"
          title="Zoom in"
          aria-label="Zoom in"
          onClick={() => zoomBy(1.4)}
          className="h-7 w-7 rounded text-sm font-bold text-gray-300 hover:bg-panelAlt hover:text-gray-100"
        >
          +
        </button>
        <button
          type="button"
          title="Zoom out"
          aria-label="Zoom out"
          onClick={() => zoomBy(1 / 1.4)}
          className="h-7 w-7 rounded text-sm font-bold text-gray-300 hover:bg-panelAlt hover:text-gray-100"
        >
          −
        </button>
        <button
          type="button"
          title="Reset zoom"
          aria-label="Reset zoom"
          onClick={() => chartRef.current?.timeScale().fitContent()}
          className="h-7 w-7 rounded text-xs font-bold text-gray-300 hover:bg-panelAlt hover:text-gray-100"
        >
          ⤢
        </button>
      </div>
    </div>
  );
}
