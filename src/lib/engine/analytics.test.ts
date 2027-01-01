import { describe, expect, it } from "vitest";

import {
  computeDailyPnl,
  computeEquityCurve,
  computeMaeMfe,
  computeRMultipleDistribution,
  computeStats,
  type AnalyticsRoundTrip,
} from "./analytics";

function roundTrip(
  netPnl: number,
  rMultiple: number,
  exitDate: string,
  mae = 2,
  mfe = 5,
): AnalyticsRoundTrip {
  return {
    symbol: "AAPL",
    direction: "LONG",
    entryTime: new Date(`${exitDate}T09:00:00Z`),
    exitTime: new Date(`${exitDate}T10:00:00Z`),
    entryPrice: 100,
    exitPrice: 100 + netPnl,
    quantity: 10,
    grossPnl: netPnl,
    netPnl,
    rMultiple,
    mae,
    mfe,
  };
}

describe("analytics", () => {
  it("computes core trade statistics", () => {
    const stats = computeStats([
      roundTrip(50, 1, "2026-01-01"),
      roundTrip(-25, -0.5, "2026-01-02"),
    ]);

    expect(stats.totalNetPnl).toBe(25);
    expect(stats.winRate).toBe(0.5);
    expect(stats.profitFactor).toBe(2);
    expect(stats.expectancyR).toBe(0.25);
    expect(stats.largestWin).toBe(50);
    expect(stats.largestLoss).toBe(-25);
  });

  it("builds an equity curve and daily P&L", () => {
    const roundTrips = [
      roundTrip(50, 1, "2026-01-01"),
      roundTrip(-25, -0.5, "2026-01-02"),
    ];

    expect(computeEquityCurve(roundTrips)).toEqual([
      { date: "2026-01-01", equity: 50, drawdown: 0 },
      { date: "2026-01-02", equity: 25, drawdown: 25 },
    ]);
    expect(computeDailyPnl(roundTrips)).toEqual({
      "2026-01-01": 50,
      "2026-01-02": -25,
    });
  });

  it("creates R-multiple buckets and MAE/MFE percentages", () => {
    const roundTrips = [
      roundTrip(-30, -3, "2026-01-01"),
      roundTrip(150, 3.5, "2026-01-02"),
    ];
    const distribution = computeRMultipleDistribution(roundTrips);

    expect(distribution.find((item) => item.bucket === "<-2R")?.count).toBe(1);
    expect(distribution.find((item) => item.bucket === ">3R")?.count).toBe(1);
    expect(computeMaeMfe(roundTrips)[0].maePct).toBe(2);
  });
});
