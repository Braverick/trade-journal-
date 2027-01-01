import type { AnalyticsRoundTrip } from "./analytics";
import { computeDailyPnl } from "./analytics";

export type PropFirmAccountInput = {
  initialBalance: number;
  profitTarget: number;
  maxDrawdown: number;
  dailyDrawdown: number | null;
  drawdownType: "STATIC" | "TRAILING_EOD" | "TRAILING_INTRADAY" | "LOCKED";
};

export type PropFirmHealth = {
  distanceToTargetPct: number;
  drawdownCushionPct: number;
  cashRoi: number;
  netProfit: number;
};

export function computePropFirmHealth(
  propAccount: PropFirmAccountInput,
  roundTrips: AnalyticsRoundTrip[],
  payouts: number = 0,
): PropFirmHealth {
  const netProfit = roundTrips
    .filter((roundTrip) => roundTrip.netPnl !== null)
    .reduce((sum, roundTrip) => sum + (roundTrip.netPnl as number), 0);
  const currentBalance = propAccount.initialBalance + netProfit;
  const targetBalance = propAccount.initialBalance + propAccount.profitTarget;
  const distanceToTarget =
    propAccount.profitTarget > 0
      ? ((targetBalance - currentBalance) / propAccount.profitTarget) * 100
      : 0;

  let floor = propAccount.initialBalance - propAccount.maxDrawdown;

  if (propAccount.drawdownType === "TRAILING_EOD") {
    const dailyPnl = computeDailyPnl(roundTrips);
    let balance = propAccount.initialBalance;
    let highWaterMark = balance;
    for (const date of Object.keys(dailyPnl).sort()) {
      balance += dailyPnl[date];
      highWaterMark = Math.max(highWaterMark, balance);
    }
    floor = highWaterMark - propAccount.maxDrawdown;
  } else if (propAccount.drawdownType === "TRAILING_INTRADAY") {
    const dailyPnl = computeDailyPnl(roundTrips);
    let balance = propAccount.initialBalance;
    let highWaterMark = balance;
    for (const date of Object.keys(dailyPnl).sort()) {
      const positiveMfe = roundTrips
        .filter(
          (roundTrip) =>
            roundTrip.exitTime?.toISOString().slice(0, 10) === date &&
            roundTrip.mfe !== null,
        )
        .reduce(
          (maximum, roundTrip) =>
            Math.max(maximum, roundTrip.mfe as number),
          0,
        );
      balance += dailyPnl[date];
      highWaterMark = Math.max(highWaterMark, balance + positiveMfe);
    }
    floor = highWaterMark - propAccount.maxDrawdown;
  }

  const allowedLossRemaining = currentBalance - floor;
  const drawdownCushionPct =
    propAccount.maxDrawdown > 0
      ? (allowedLossRemaining / propAccount.maxDrawdown) * 100
      : 0;

  const cashRoi =
    propAccount.initialBalance > 0
      ? (payouts / propAccount.initialBalance) * 100
      : 0;

  return {
    distanceToTargetPct: Math.max(0, distanceToTarget),
    drawdownCushionPct: Math.max(0, drawdownCushionPct),
    cashRoi,
    netProfit,
  };
}
