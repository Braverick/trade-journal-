"use client";

import dynamic from "next/dynamic";

import type { Candle } from "./CandleChart";

const CandleChart = dynamic(
  () => import("./CandleChart").then((mod) => mod.CandleChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-80 animate-pulse rounded-xl bg-muted/40" />
    ),
  },
);

export type CandleChartClientProps = {
  symbol: string;
  entryTime: Date;
  exitTime: Date | null;
  entryPrice: number;
  exitPrice: number | null;
  direction: "LONG" | "SHORT";
  candles?: Candle[];
};

export function CandleChartClient(props: CandleChartClientProps) {
  return <CandleChart {...props} />;
}
