export type AnalyticsRoundTrip = {
  symbol: string;
  direction: "LONG" | "SHORT";
  entryTime: Date;
  exitTime: Date | null;
  entryPrice: number;
  exitPrice: number | null;
  quantity: number;
  grossPnl: number | null;
  netPnl: number | null;
  rMultiple: number | null;
  mae: number | null;
  mfe: number | null;
};

export type TradeStats = {
  totalNetPnl: number;
  winRate: number;
  profitFactor: number;
  expectancyR: number;
  avgWinR: number;
  avgLossR: number;
  largestWin: number;
  largestLoss: number;
  maxDrawdown: number;
  sharpeDaily: number | null;
};

function closedRoundTrips(roundTrips: AnalyticsRoundTrip[]): AnalyticsRoundTrip[] {
  return roundTrips.filter(
    (roundTrip) => roundTrip.exitTime !== null && roundTrip.netPnl !== null,
  );
}

export function computeStats(roundTrips: AnalyticsRoundTrip[]): TradeStats {
  const closed = closedRoundTrips(roundTrips);
  const pnls = closed.map((roundTrip) => roundTrip.netPnl as number);
  const wins = pnls.filter((pnl) => pnl > 0);
  const losses = pnls.filter((pnl) => pnl < 0);
  const grossProfit = wins.reduce((sum, pnl) => sum + pnl, 0);
  const grossLoss = Math.abs(losses.reduce((sum, pnl) => sum + pnl, 0));
  const rMultiples = closed
    .map((roundTrip) => roundTrip.rMultiple)
    .filter((value): value is number => value !== null);
  const winRs = closed
    .filter((roundTrip) => (roundTrip.netPnl ?? 0) > 0)
    .map((roundTrip) => roundTrip.rMultiple)
    .filter((value): value is number => value !== null);
  const lossRs = closed
    .filter((roundTrip) => (roundTrip.netPnl ?? 0) < 0)
    .map((roundTrip) => roundTrip.rMultiple)
    .filter((value): value is number => value !== null);

  const dailyValues = Object.values(computeDailyPnl(closed));
  let sharpeDaily: number | null = null;
  if (dailyValues.length > 1) {
    const mean =
      dailyValues.reduce((sum, value) => sum + value, 0) / dailyValues.length;
    const variance =
      dailyValues.reduce((sum, value) => sum + (value - mean) ** 2, 0) /
      (dailyValues.length - 1);
    const standardDeviation = Math.sqrt(variance);
    sharpeDaily = standardDeviation > 0 ? mean / standardDeviation : null;
  }

  let equity = 0;
  let peak = 0;
  let maxDrawdown = 0;
  for (const pnl of pnls) {
    equity += pnl;
    peak = Math.max(peak, equity);
    maxDrawdown = Math.max(maxDrawdown, peak - equity);
  }

  const average = (values: number[]) =>
    values.length > 0
      ? values.reduce((sum, value) => sum + value, 0) / values.length
      : 0;

  return {
    totalNetPnl: pnls.reduce((sum, pnl) => sum + pnl, 0),
    winRate: pnls.length > 0 ? wins.length / pnls.length : 0,
    profitFactor:
      grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 0 : 0,
    expectancyR: average(rMultiples),
    avgWinR: average(winRs),
    avgLossR: average(lossRs),
    largestWin: wins.length > 0 ? Math.max(...wins) : 0,
    largestLoss: losses.length > 0 ? Math.min(...losses) : 0,
    maxDrawdown,
    sharpeDaily,
  };
}

export function computeEquityCurve(
  roundTrips: AnalyticsRoundTrip[],
): { date: string; equity: number; drawdown: number }[] {
  const dailyPnl = computeDailyPnl(roundTrips);
  let equity = 0;
  let peak = 0;

  return Object.keys(dailyPnl)
    .sort()
    .map((date) => {
      equity += dailyPnl[date];
      peak = Math.max(peak, equity);
      return {
        date,
        equity,
        drawdown: peak - equity,
      };
    });
}

export function computeRMultipleDistribution(
  roundTrips: AnalyticsRoundTrip[],
): { bucket: string; count: number }[] {
  const buckets = [
    "<-2R",
    "-2R..-1R",
    "-1R..0",
    "0..1R",
    "1R..2R",
    "2R..3R",
    ">3R",
  ];
  const counts = Object.fromEntries(buckets.map((bucket) => [bucket, 0]));

  for (const roundTrip of closedRoundTrips(roundTrips)) {
    const r = roundTrip.rMultiple;
    if (r === null) continue;
    if (r < -2) counts["<-2R"]++;
    else if (r < -1) counts["-2R..-1R"]++;
    else if (r < 0) counts["-1R..0"]++;
    else if (r < 1) counts["0..1R"]++;
    else if (r < 2) counts["1R..2R"]++;
    else if (r <= 3) counts["2R..3R"]++;
    else counts[">3R"]++;
  }

  return buckets.map((bucket) => ({ bucket, count: counts[bucket] }));
}

export function computeMaeMfe(
  roundTrips: AnalyticsRoundTrip[],
): { maePct: number; mfePct: number; netPnl: number; symbol: string }[] {
  return closedRoundTrips(roundTrips).map((roundTrip) => {
    const denominator = roundTrip.entryPrice > 0 ? roundTrip.entryPrice : 1;
    return {
      maePct:
        roundTrip.mae === null ? 0 : (roundTrip.mae / denominator) * 100,
      mfePct:
        roundTrip.mfe === null ? 0 : (roundTrip.mfe / denominator) * 100,
      netPnl: roundTrip.netPnl as number,
      symbol: roundTrip.symbol,
    };
  });
}

export function computeDailyPnl(
  roundTrips: AnalyticsRoundTrip[],
): Record<string, number> {
  const result: Record<string, number> = {};

  for (const roundTrip of closedRoundTrips(roundTrips)) {
    if (!roundTrip.exitTime) continue;
    const key = roundTrip.exitTime.toISOString().slice(0, 10);
    result[key] = (result[key] ?? 0) + (roundTrip.netPnl as number);
  }

  return result;
}
