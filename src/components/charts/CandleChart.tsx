"use client";

import {
  CandlestickSeries,
  createChart,
  createSeriesMarkers,
  type IChartApi,
  type UTCTimestamp,
} from "lightweight-charts";
import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";

export type Candle = {
  time: UTCTimestamp | number;
  open: number;
  high: number;
  low: number;
  close: number;
};

export type CandleChartProps = {
  symbol: string;
  entryTime: Date;
  exitTime: Date | null;
  entryPrice: number;
  exitPrice: number | null;
  direction: "LONG" | "SHORT";
  candles?: Candle[];
};

export function CandleChart({
  symbol,
  entryTime,
  exitTime,
  entryPrice,
  exitPrice,
  direction,
  candles = [],
}: CandleChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const container = containerRef.current;
    if (!container || candles.length === 0) return;

    const styles = getComputedStyle(document.documentElement);
    const readHsl = (name: string) =>
      `hsl(${styles.getPropertyValue(name).trim()})`;
    const isDark = resolvedTheme === "dark";

    const chart = createChart(container, {
      autoSize: true,
      layout: {
        background: { color: "transparent" },
        textColor: readHsl("--foreground"),
      },
      grid: {
        vertLines: { color: readHsl("--border") },
        horzLines: { color: readHsl("--border") },
      },
      crosshair: {
        vertLine: { labelBackgroundColor: readHsl("--accent") },
        horzLine: { labelBackgroundColor: readHsl("--accent") },
      },
      rightPriceScale: {
        borderColor: readHsl("--border"),
      },
      timeScale: {
        borderColor: readHsl("--border"),
        timeVisible: true,
        secondsVisible: false,
      },
    });
    chartRef.current = chart;

    const series = chart.addSeries(CandlestickSeries, {
      upColor: readHsl("--success"),
      downColor: readHsl("--danger"),
      borderUpColor: readHsl("--success"),
      borderDownColor: readHsl("--danger"),
      wickUpColor: isDark
        ? "rgba(74,222,128,0.9)"
        : "rgba(22,163,74,0.9)",
      wickDownColor: isDark
        ? "rgba(248,113,113,0.9)"
        : "rgba(220,38,38,0.9)",
    });

    series.setData(
      candles
        .map((candle) => ({
          time:
            typeof candle.time === "number"
              ? (Math.floor(candle.time) as UTCTimestamp)
              : candle.time,
          open: candle.open,
          high: candle.high,
          low: candle.low,
          close: candle.close,
        }))
        .sort((left, right) => Number(left.time) - Number(right.time)),
    );

    const entryTimestamp = Math.floor(entryTime.getTime() / 1000) as UTCTimestamp;
    const markers = [
      {
        time: entryTimestamp,
        position: (direction === "LONG" ? "belowBar" : "aboveBar") as
          | "belowBar"
          | "aboveBar",
        shape: (direction === "LONG" ? "arrowUp" : "arrowDown") as
          | "arrowUp"
          | "arrowDown",
        color: readHsl("--success"),
        id: `entry-${symbol}`,
      },
    ];

    if (exitTime && exitPrice !== null) {
      const exitTimestamp = Math.floor(exitTime.getTime() / 1000) as UTCTimestamp;
      markers.push({
        time: exitTimestamp,
        position: direction === "LONG" ? "aboveBar" : "belowBar",
        shape: direction === "LONG" ? "arrowDown" : "arrowUp",
        color: readHsl("--danger"),
        id: `exit-${symbol}`,
      });
    }

    createSeriesMarkers(series, markers);
    chart.timeScale().fitContent();

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) chart.resize(entry.contentRect.width, 320, true);
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [
    candles,
    direction,
    entryPrice,
    entryTime,
    exitPrice,
    exitTime,
    resolvedTheme,
    symbol,
  ]);

  if (candles.length === 0) {
    return (
      <div className="grid h-80 place-items-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
        Load historical data to replay this trade
      </div>
    );
  }

  return <div ref={containerRef} className="h-80 w-full" aria-label={`${symbol} candlestick chart`} />;
}
