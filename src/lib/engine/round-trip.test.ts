import { describe, expect, it } from "vitest";

import { buildRoundTrips } from "./round-trip";

function execution(
  side: "BUY" | "SELL",
  quantity: number,
  price: number,
  minute: number,
  commission = 0,
) {
  return {
    symbol: "AAPL",
    side,
    quantity,
    price,
    commission,
    executedAt: new Date(`2026-01-01T09:${String(minute).padStart(2, "0")}:00Z`),
  };
}

describe("buildRoundTrips", () => {
  it("builds one closed round-trip", () => {
    const trips = buildRoundTrips([
      execution("BUY", 10, 100, 0),
      execution("SELL", 10, 105, 1),
    ]);

    expect(trips).toHaveLength(1);
    expect(trips[0]).toMatchObject({
      direction: "LONG",
      quantity: 10,
      entryPrice: 100,
      exitPrice: 105,
      grossPnl: 50,
      netPnl: 50,
    });
  });

  it("handles two opens with a partial close", () => {
    const trips = buildRoundTrips([
      execution("BUY", 10, 100, 0),
      execution("BUY", 10, 110, 1),
      execution("SELL", 10, 120, 2),
    ]);

    expect(trips).toHaveLength(2);
    expect(trips.filter((trip) => trip.exitTime !== null)).toHaveLength(1);
    expect(trips[0].quantity).toBe(10);
    expect(trips[0].grossPnl).toBe(200);

    const openTrips = buildRoundTrips([
      execution("BUY", 10, 100, 0),
      execution("BUY", 10, 110, 1),
      execution("SELL", 5, 120, 2),
    ]);
    expect(openTrips).toHaveLength(3);
  });

  it("handles one open with two partial closes", () => {
    const trips = buildRoundTrips([
      execution("BUY", 10, 100, 0),
      execution("SELL", 4, 105, 1),
      execution("SELL", 6, 110, 2),
    ]);

    expect(trips).toHaveLength(2);
    expect(trips.map((trip) => trip.quantity)).toEqual([4, 6]);
  });

  it("builds a direct flip", () => {
    const trips = buildRoundTrips([
      execution("BUY", 10, 100, 0),
      execution("SELL", 20, 105, 1),
    ]);

    expect(trips).toHaveLength(2);
    expect(trips[0]).toMatchObject({
      direction: "LONG",
      quantity: 10,
      grossPnl: 50,
    });
    expect(trips[1]).toMatchObject({
      direction: "SHORT",
      quantity: 10,
      exitTime: null,
      entryPrice: 105,
    });
  });

  it("builds a flip after a partial close", () => {
    const trips = buildRoundTrips([
      execution("BUY", 10, 100, 0),
      execution("SELL", 5, 103, 1),
      execution("SELL", 10, 105, 2),
    ]);

    expect(trips).toHaveLength(3);
    expect(trips[0].quantity).toBe(5);
    expect(trips[1].quantity).toBe(5);
    expect(trips[2]).toMatchObject({
      direction: "SHORT",
      quantity: 5,
      entryPrice: 105,
    });
  });

  it("allocates commissions pro rata", () => {
    const trips = buildRoundTrips([
      execution("BUY", 10, 100, 0, 10),
      execution("SELL", 4, 105, 1, 4),
    ]);

    expect(trips).toHaveLength(2);
    expect(trips[0].netPnl).toBeCloseTo(12);
  });

  it("supports average cost scale-ins", () => {
    const trips = buildRoundTrips(
      [
        execution("BUY", 10, 100, 0),
        execution("BUY", 10, 120, 1),
        execution("SELL", 20, 130, 2),
      ],
      "AVERAGE",
    );

    expect(trips).toHaveLength(1);
    expect(trips[0].entryPrice).toBe(110);
    expect(trips[0].grossPnl).toBe(400);
  });
});
