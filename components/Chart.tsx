"use client";

import { useEffect, useRef } from "react";
import {
  createChart,
  IChartApi,
  ISeriesApi,
  LineStyle,
  UTCTimestamp,
  SeriesMarker,
  Time,
} from "lightweight-charts";
import { Candle, FibResult, FibSettings } from "@/lib/types";

interface ChartProps {
  candles: Candle[];
  settings: FibSettings;
  fib: FibResult;
}

const STYLE_MAP: Record<FibSettings["lineStyle"], LineStyle> = {
  solid: LineStyle.Solid,
  dashed: LineStyle.Dashed,
  dotted: LineStyle.Dotted,
};

interface LabelInfo {
  key: string;
  time: number;
  price: number;
  text: string;
  color: string;
}

export default function Chart({ candles, settings, fib }: ChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelsLayerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const levelSeriesRef = useRef<Record<string, ISeriesApi<"Line">>>({});
  const trendSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const labelsRef = useRef<LabelInfo[]>([]);

  // Create chart once.
  useEffect(() => {
    if (!containerRef.current) return;
    const chart = createChart(containerRef.current, {
      layout: {
        background: { color: "#0b0d12" },
        textColor: "#c7cbd6",
      },
      grid: {
        vertLines: { color: "#171b24" },
        horzLines: { color: "#171b24" },
      },
      rightPriceScale: { borderColor: "#262b38" },
      timeScale: { borderColor: "#262b38", timeVisible: true, secondsVisible: false },
      crosshair: { mode: 0 },
      autoSize: true,
    });
    chartRef.current = chart;
    candleSeriesRef.current = chart.addCandlestickSeries({
      upColor: "#26a69a",
      downColor: "#ef5350",
      borderVisible: false,
      wickUpColor: "#26a69a",
      wickDownColor: "#ef5350",
    });
    trendSeriesRef.current = chart.addLineSeries({
      color: "rgba(180,185,200,0.35)",
      lineWidth: 1,
      lineStyle: LineStyle.Dashed,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    const reposition = () => renderLabels();
    chart.timeScale().subscribeVisibleTimeRangeChange(reposition);
    window.addEventListener("resize", reposition);

    return () => {
      chart.timeScale().unsubscribeVisibleTimeRangeChange(reposition);
      window.removeEventListener("resize", reposition);
      chart.remove();
      chartRef.current = null;
      levelSeriesRef.current = {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function renderLabels() {
    const chart = chartRef.current;
    const series = candleSeriesRef.current;
    const layer = labelsLayerRef.current;
    if (!chart || !series || !layer) return;
    layer.innerHTML = "";
    for (const l of labelsRef.current) {
      const x = chart.timeScale().timeToCoordinate(l.time as Time);
      const y = series.priceToCoordinate(l.price);
      if (x === null || y === null) continue;
      const div = document.createElement("div");
      div.textContent = l.text;
      div.style.position = "absolute";
      div.style.left = `${x + 6}px`;
      div.style.top = `${y - 8}px`;
      div.style.fontSize = "11px";
      div.style.fontFamily = "ui-monospace, monospace";
      div.style.color = l.color;
      div.style.background = "rgba(10,12,18,0.6)";
      div.style.padding = "1px 4px";
      div.style.borderRadius = "3px";
      div.style.whiteSpace = "nowrap";
      div.style.pointerEvents = "none";
      layer.appendChild(div);
    }
  }

  // Update candle data.
  useEffect(() => {
    if (!candleSeriesRef.current || !chartRef.current) return;
    const data = candles.map((c) => ({
      time: c.time as UTCTimestamp,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));
    candleSeriesRef.current.setData(data);

    const markers: SeriesMarker<Time>[] = fib.anchoredBars.map((t) => ({
      time: t as UTCTimestamp,
      position: "aboveBar",
      color: "#8a8f9c",
      shape: "arrowDown",
      text: "⚓",
    }));
    candleSeriesRef.current.setMarkers(markers);
    chartRef.current.timeScale().fitContent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candles]);

  // Update trend + level overlay lines whenever fib/settings change.
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    // Trend (swing) line.
    if (settings.showTrend && trendSeriesRef.current) {
      if (fib.dir !== 0 && fib.x1 !== null && fib.x2 !== null && fib.y1 !== null && fib.y2 !== null) {
        trendSeriesRef.current.setData(
          [
            { time: fib.x1 as UTCTimestamp, value: fib.y1 },
            { time: fib.x2 as UTCTimestamp, value: fib.y2 },
          ].sort((a, b) => (a.time as number) - (b.time as number))
        );
      } else {
        trendSeriesRef.current.setData([]);
      }
    } else if (trendSeriesRef.current) {
      trendSeriesRef.current.setData([]);
    }

    // Reconcile level series (add/remove as level list toggles).
    const existingKeys = new Set(Object.keys(levelSeriesRef.current));
    const wantedKeys = new Set(settings.levels.map((l) => l.key));

    for (const key of existingKeys) {
      if (!wantedKeys.has(key)) {
        chart.removeSeries(levelSeriesRef.current[key]);
        delete levelSeriesRef.current[key];
      }
    }

    const lastTime = candles.length ? candles[candles.length - 1].time : null;
    const labels: LabelInfo[] = [];

    for (const level of settings.levels) {
      if (!level.show) {
        if (levelSeriesRef.current[level.key]) {
          chart.removeSeries(levelSeriesRef.current[level.key]);
          delete levelSeriesRef.current[level.key];
        }
        continue;
      }
      if (!levelSeriesRef.current[level.key]) {
        levelSeriesRef.current[level.key] = chart.addLineSeries({
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
        });
      }
      const series = levelSeriesRef.current[level.key];
      series.applyOptions({
        color: level.color,
        lineWidth: settings.lineWidth as 1 | 2 | 3 | 4,
        lineStyle: STYLE_MAP[settings.lineStyle],
      });

      const price = fib.levelValues[level.key];
      const start = fib.lineStart;
      let end = fib.lineEnd;
      if (settings.extendLine && lastTime !== null) end = lastTime;

      if (price === null || start === null || end === null || start === end) {
        series.setData([]);
        continue;
      }

      const points = [
        { time: start as UTCTimestamp, value: price },
        { time: end as UTCTimestamp, value: price },
      ].sort((a, b) => (a.time as number) - (b.time as number));
      series.setData(points);

      labels.push({
        key: level.key,
        time: end,
        price,
        text: `[${level.k.toFixed(3)}] (${price.toFixed(5)})`,
        color: level.color,
      });
    }

    labelsRef.current = labels;
    renderLabels();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fib, settings, candles]);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />
      <div ref={labelsLayerRef} className="pointer-events-none absolute inset-0" />
    </div>
  );
}
