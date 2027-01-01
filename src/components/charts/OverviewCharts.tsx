"use client";

import dynamic from "next/dynamic";

const EquityCurve = dynamic(
  () => import("./EquityCurve").then((mod) => mod.EquityCurve),
  { ssr: false },
);

const RMultipleHistogram = dynamic(
  () =>
    import("./RMultipleHistogram").then((mod) => mod.RMultipleHistogram),
  { ssr: false },
);

export function EquityChartClient({
  equity,
}: {
  equity: { date: string; equity: number; drawdown: number }[];
}) {
  return <EquityCurve data={equity} />;
}

export function RMultipleChartClient({
  distribution,
}: {
  distribution: { bucket: string; count: number }[];
}) {
  return <RMultipleHistogram data={distribution} />;
}
