import { describe, expect, it } from "vitest";

import type { AnalyticsRoundTrip } from "./analytics";
import { computePropFirmHealth } from "./prop-firm";

describe("computePropFirmHealth", () => {
  it("computes a static drawdown floor and target progress", () => {
    const roundTrip: AnalyticsRoundTrip = {
      symbol: "AAPL",
      direction: "LONG",
      entryTime: new Date("2026-01-01T09:00:00Z"),
      exitTime: new Date("2026-01-01T10:00:00Z"),
      entryPrice: 100,
      exitPrice: 103,
      quantity: 10,
      grossPnl: 30,
      netPnl: 30,
      rMultiple: 1,
      mae: 1,
      mfe: 3,
    };

    const health = computePropFirmHealth(
      {
        initialBalance: 10000,
        profitTarget: 1000,
        maxDrawdown: 500,
        dailyDrawdown: null,
        drawdownType: "STATIC",
      },
      [roundTrip],
      200,
    );

    expect(health.netProfit).toBe(30);
    expect(health.distanceToTargetPct).toBe(97);
    expect(health.drawdownCushionPct).toBeCloseTo(106);
    expect(health.cashRoi).toBe(2);
  });
});
