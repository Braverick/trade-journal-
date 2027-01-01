import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  CircleDollarSign,
  Percent,
  Target,
  TrendingUp,
} from "lucide-react";
import { PnlCalendar } from "@/components/PnlCalendar";
import {
  EquityChartClient,
  RMultipleChartClient,
} from "@/components/charts/OverviewCharts";
import { PageTransition } from "@/components/motion/PageTransition";
import { getDashboardData } from "@/lib/dashboard-data";
import {
  computeDailyPnl,
  computeEquityCurve,
  computeRMultipleDistribution,
  computeStats,
  type AnalyticsRoundTrip,
} from "@/lib/engine/analytics";

export default async function OverviewPage() {
  const { roundTrips } = await getDashboardData();
  const analytics = roundTrips.map(
    (roundTrip): AnalyticsRoundTrip => ({
      symbol: roundTrip.symbol,
      direction: roundTrip.direction,
      entryTime: roundTrip.entryTime,
      exitTime: roundTrip.exitTime,
      entryPrice: roundTrip.entryPrice,
      exitPrice: roundTrip.exitPrice,
      quantity: roundTrip.quantity,
      grossPnl: roundTrip.grossPnl,
      netPnl: roundTrip.netPnl,
      rMultiple: roundTrip.rMultiple,
      mae: roundTrip.mae,
      mfe: roundTrip.mfe,
    }),
  );
  const stats = computeStats(analytics);
  const equity = computeEquityCurve(analytics);
  const distribution = computeRMultipleDistribution(analytics);
  const dailyPnl = computeDailyPnl(analytics);
  const monthKey =
    Object.keys(dailyPnl).sort().at(-1) ?? "1970-01-01";
  const closedTrades = roundTrips.filter((trade) => trade.netPnl !== null);
  const openTrades = roundTrips.filter((trade) => trade.netPnl === null);

  return (
    <PageTransition>
      <div className="space-y-6 sm:space-y-7">
        <div className="page-heading">
          <div>
            <p className="eyebrow">Your trading command center</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-[2.15rem]">
              Good trading starts with <span className="bg-gradient-to-r from-accent to-sky-400 bg-clip-text text-transparent">good review.</span>
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              A clearer view of your decisions, discipline, and performance.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/journal" className="inline-flex h-10 items-center gap-2 rounded-xl border border-border/80 bg-white/[0.025] px-4 text-sm font-medium transition-colors hover:bg-white/[0.06]">
              <BookOpen className="size-4 text-accent" /> Review journal
            </Link>
            <Link href="/trades" className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground shadow-lg shadow-accent/15 transition-all hover:-translate-y-0.5 hover:shadow-accent/25">
              Explore trades <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Net P&L",
              value: stats.totalNetPnl.toFixed(2),
              icon: CircleDollarSign,
              note: `${closedTrades.length} closed trades`,
              positive: stats.totalNetPnl >= 0,
            },
            {
              label: "Win rate",
              value: `${(stats.winRate * 100).toFixed(1)}%`,
              icon: Percent,
              note: "Winning trades",
            },
            {
              label: "Profit factor",
              value: stats.profitFactor.toFixed(2),
              icon: ChartNoAxesCombined,
              note: "Gross wins / losses",
            },
            {
              label: "Expectancy",
              value: `${stats.expectancyR.toFixed(2)}R`,
              icon: Target,
              note: `${openTrades.length} open positions`,
            },
          ].map(({ label, value, icon: Icon, note, positive }) => (
            <section key={label} className="stat-card">
              <div className="flex items-start justify-between">
                <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
                <span className="grid size-9 place-items-center rounded-xl border border-white/[0.06] bg-white/[0.035] text-accent">
                  <Icon className="size-[17px]" />
                </span>
              </div>
              <p className={`num mt-5 text-[1.8rem] font-semibold tracking-tight ${label === "Net P&L" ? positive ? "text-[hsl(var(--success))]" : "text-[hsl(var(--danger))]" : ""}`}>
                {label === "Net P&L" && stats.totalNetPnl > 0 ? "+" : ""}{value}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{note}</p>
            </section>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Average win", value: `${stats.avgWinR.toFixed(2)}R`, icon: TrendingUp },
            { label: "Average loss", value: `${stats.avgLossR.toFixed(2)}R`, icon: ArrowDownRight },
            { label: "Max drawdown", value: stats.maxDrawdown.toFixed(2), icon: ArrowDownRight },
            { label: "Daily Sharpe", value: stats.sharpeDaily?.toFixed(2) ?? "—", icon: ArrowUpRight },
          ].map(({ label, value, icon: MetricIcon }) => {
            return (
              <div key={label} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                <span className="grid size-8 place-items-center rounded-lg bg-accent/[0.08] text-accent">
                  <MetricIcon className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">{label}</p>
                  <p className="num mt-0.5 truncate text-sm font-semibold">{value}</p>
                </div>
              </div>
            );
          })}
        </div>

        <section className="glass-card overflow-hidden">
          <div className="panel-heading">
            <div>
              <p className="text-sm font-semibold">Equity curve</p>
              <p className="mt-1 text-xs text-muted-foreground">Cumulative realized performance over time</p>
            </div>
            <span className="rounded-full border border-accent/20 bg-accent/[0.08] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-accent">
              {Object.keys(dailyPnl).length} sessions
            </span>
          </div>
          <div className="p-3 sm:p-5">
          <EquityChartClient equity={equity} />
          </div>
        </section>

        <div className="grid gap-6 xl:grid-cols-2">
          <section className="glass-card overflow-hidden">
            <div className="panel-heading">
              <div>
                <p className="text-sm font-semibold">P&amp;L calendar</p>
                <p className="mt-1 text-xs text-muted-foreground">Daily realized results · select a day to inspect trades</p>
              </div>
            </div>
            <div className="p-5">
              <PnlCalendar dailyPnl={dailyPnl} monthKey={monthKey} />
            </div>
          </section>
          <section className="glass-card overflow-hidden">
            <div className="panel-heading">
              <div>
                <p className="text-sm font-semibold">R-multiple distribution</p>
                <p className="mt-1 text-xs text-muted-foreground">How your trades perform relative to risk</p>
              </div>
            </div>
            <div className="p-5">
              <RMultipleChartClient distribution={distribution} />
            </div>
          </section>
        </div>

        <Link href="/prop-firms" className="group flex items-center justify-between rounded-2xl border border-white/[0.07] bg-gradient-to-r from-accent/[0.08] via-white/[0.025] to-transparent p-5 transition-all hover:border-accent/20">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-accent/[0.12] text-accent"><BriefcaseBusiness className="size-5" /></span>
            <div>
              <p className="text-sm font-semibold">Managing a funded account?</p>
              <p className="mt-1 text-xs text-muted-foreground">Track challenge rules, drawdown limits, and payouts.</p>
            </div>
          </div>
          <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-accent" />
        </Link>
      </div>
    </PageTransition>
  );
}
