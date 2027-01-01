import Link from "next/link";
import { ArrowDownUp, Search, SlidersHorizontal } from "lucide-react";

import { PageTransition } from "@/components/motion/PageTransition";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getDashboardData } from "@/lib/dashboard-data";

export default async function TradesPage({
  searchParams,
}: {
  searchParams: Promise<{ symbol?: string; date?: string; direction?: string }>;
}) {
  const filters = await searchParams;
  const { roundTrips } = await getDashboardData();
  const filtered = roundTrips.filter((roundTrip) => {
    const symbolMatches =
      !filters.symbol ||
      roundTrip.symbol.toLowerCase().includes(filters.symbol.toLowerCase());
    const dateMatches =
      !filters.date ||
      roundTrip.exitTime?.toISOString().slice(0, 10) === filters.date;
    const directionMatches =
      !filters.direction ||
      filters.direction === "ALL" ||
      roundTrip.direction === filters.direction;
    return symbolMatches && dateMatches && directionMatches;
  });
  const closed = filtered.filter((trade) => trade.netPnl !== null);
  const wins = closed.filter((trade) => (trade.netPnl ?? 0) > 0).length;
  const netPnl = closed.reduce((sum, trade) => sum + (trade.netPnl ?? 0), 0);

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="page-heading">
          <div>
            <p className="eyebrow">Execution-derived</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Trade history</h1>
            <p className="mt-2 text-sm text-muted-foreground">Review every position, filter your sessions, and learn from the numbers.</p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-xs text-muted-foreground">
            <span className="size-2 rounded-full bg-accent shadow-[0_0_10px_hsl(var(--accent)/0.6)]" />
            {filtered.length} {filtered.length === 1 ? "result" : "results"}
          </div>
        </div>

        <section className="glass-card p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium">
            <SlidersHorizontal className="size-4 text-accent" />
            Refine results
          </div>
          <form className="grid gap-3 md:grid-cols-[1fr_180px_180px_auto]">
            <label className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                name="symbol"
                defaultValue={filters.symbol}
                placeholder="Search symbol"
                className="h-11 w-full rounded-xl border border-input/80 bg-background/60 pl-9 pr-3 text-sm"
              />
            </label>
            <input
              name="date"
              type="date"
              defaultValue={filters.date}
              className="h-11 rounded-xl border border-input/80 bg-background/60 px-3 text-sm"
            />
            <select
              name="direction"
              defaultValue={filters.direction ?? "ALL"}
              className="h-11 rounded-xl border border-input/80 bg-background/60 px-3 text-sm"
            >
              <option value="ALL">All directions</option>
              <option value="LONG">Long</option>
              <option value="SHORT">Short</option>
            </select>
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-lg shadow-accent/10 transition-all hover:-translate-y-0.5"
            >
              <ArrowDownUp className="size-4" />
              Filter
            </button>
          </form>
          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/[0.06] pt-4 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Closed trades</p>
              <b className="mt-1 block text-base font-semibold">{closed.length}</b>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Win rate</p>
              <b className="mt-1 block text-base font-semibold">
                {closed.length ? `${((wins / closed.length) * 100).toFixed(1)}%` : "—"}
              </b>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Net P&amp;L</p>
              <b className={`num mt-1 block text-base font-semibold ${netPnl >= 0 ? "text-[hsl(var(--success))]" : "text-[hsl(var(--danger))]"}`}>
                {netPnl >= 0 ? "+" : ""}{netPnl.toFixed(2)}
              </b>
            </div>
          </div>
        </section>

        <div className="glass-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Symbol</TableHead>
                <TableHead>Direction</TableHead>
                <TableHead>Entry</TableHead>
                <TableHead>Exit</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead className="text-right">Net P&amp;L</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((roundTrip) => {
                const index = roundTrips.indexOf(roundTrip);
                const tradeId = encodeURIComponent(
                  `${index}-${roundTrip.symbol}-${roundTrip.entryTime.toISOString()}`,
                );
                return (
                  <TableRow key={tradeId} className="group transition-colors hover:bg-white/[0.025]">
                    <TableCell className="py-4">
                      <Link
                        href={`/trades/${tradeId}`}
                        className="inline-flex items-center gap-2 font-semibold transition-colors hover:text-accent"
                      >
                        <span className="grid size-8 place-items-center rounded-lg border border-white/[0.06] bg-white/[0.03] text-[10px] font-bold text-muted-foreground transition-colors group-hover:text-accent">
                          {roundTrip.symbol.slice(0, 2)}
                        </span>
                        {roundTrip.symbol}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={roundTrip.direction === "LONG" ? "border-emerald-500/20 bg-emerald-500/[0.06] text-emerald-400" : "border-rose-500/20 bg-rose-500/[0.06] text-rose-400"}>{roundTrip.direction}</Badge>
                    </TableCell>
                    <TableCell className="num">
                      {roundTrip.entryPrice.toFixed(2)}
                    </TableCell>
                    <TableCell className="num">
                      {roundTrip.exitPrice?.toFixed(2) ?? "Open"}
                    </TableCell>
                    <TableCell className="num">{roundTrip.quantity}</TableCell>
                    <TableCell
                      className={`num text-right ${
                        (roundTrip.netPnl ?? 0) >= 0
                          ? "text-[hsl(var(--success))]"
                          : "text-[hsl(var(--danger))]"
                      }`}
                    >
                      {roundTrip.netPnl?.toFixed(2) ?? "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    No trades found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </PageTransition>
  );
}
