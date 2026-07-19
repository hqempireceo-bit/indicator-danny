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
  lineWidth: number;
  lineStyle: LineStyleOption;
}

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

export default function Chart({ candles, fib, positions, lineWidth, lineStyle }: ChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const levelSeriesRef = useRef<ISeriesApi<"Line">[]>([]);
  const priceLinesRef = useRef<IPriceLine[]>([]);
  const trendSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const positionLinesRef = useRef<IPriceLine[]>([]);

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
      positionLinesRef.current.push(
        candleSeries.createPriceLine({
          price: p.entry,
          color: "#c7ccd1",
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: true,
          title: `#${p.id} entry`,
        })
      );
      if (p.tp1 != null && !p.tp1Hit) {
        positionLinesRef.current.push(
          candleSeries.createPriceLine({
            price: p.tp1,
            color: "#26b876",
            lineWidth: 1,
            lineStyle: LineStyle.Dotted,
            axisLabelVisible: true,
            title: "TP1",
          })
        );
      }
      if (p.tp2 != null) {
        positionLinesRef.current.push(
          candleSeries.createPriceLine({
            price: p.tp2,
            color: "#26b876",
            lineWidth: 1,
            lineStyle: LineStyle.Dotted,
            axisLabelVisible: true,
            title: "TP2",
          })
        );
      }
      if (p.sl != null) {
        positionLinesRef.current.push(
          candleSeries.createPriceLine({
            price: p.sl,
            color: "#e5484d",
            lineWidth: 1,
            lineStyle: LineStyle.Dotted,
            axisLabelVisible: true,
            title: "SL",
          })
        );
      }
    });
  }, [positions]);

  return <div ref={containerRef} className="h-full w-full" />;
}
