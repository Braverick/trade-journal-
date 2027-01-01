import { notFound } from "next/navigation";

import { PageTransition } from "@/components/motion/PageTransition";
import { CandleChartClient } from "@/components/charts/CandleChartClient";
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

export default async function TradeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { roundTrips, executions } = await getDashboardData();
  const pieces = decodeURIComponent(id).split("-");
  const index = Number(pieces[0]);
  const roundTrip = roundTrips[index];
  if (!roundTrip || !Number.isInteger(index)) notFound();

  const fills = executions.filter(
    (execution) => execution.symbol === roundTrip.symbol,
  );

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <Badge variant="outline">{roundTrip.direction}</Badge>
            <h1 className="mt-2 text-3xl font-semibold">{roundTrip.symbol}</h1>
          </div>
          <p
            className={`num text-3xl font-semibold ${
              (roundTrip.netPnl ?? 0) >= 0
                ? "text-[hsl(var(--success))]"
                : "text-[hsl(var(--danger))]"
            }`}
          >
            {roundTrip.netPnl !== null
              ? `${roundTrip.netPnl >= 0 ? "+" : ""}${roundTrip.netPnl.toFixed(2)}`
              : "Open"}
          </p>
        </div>

        <section className="glass-card grid gap-4 p-5 md:grid-cols-4">
          {[
            ["Entry", roundTrip.entryPrice.toFixed(2)],
            ["Exit", roundTrip.exitPrice?.toFixed(2) ?? "—"],
            ["Quantity", roundTrip.quantity.toFixed(2)],
            ["R-multiple", roundTrip.rMultiple?.toFixed(2) ?? "—"],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-sm text-muted-foreground">{label}</p>
              <p className="num mt-1 text-lg font-medium">{value}</p>
            </div>
          ))}
        </section>

        <section className="glass-card p-5">
          <h2 className="mb-4 font-semibold">Price replay</h2>
          <CandleChartClient
            symbol={roundTrip.symbol}
            entryTime={roundTrip.entryTime}
            exitTime={roundTrip.exitTime}
            entryPrice={roundTrip.entryPrice}
            exitPrice={roundTrip.exitPrice}
            direction={roundTrip.direction}
          />
        </section>

        <section className="glass-card p-5">
          <h2 className="mb-4 font-semibold">Underlying executions</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Side</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Commission</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fills.map((execution) => (
                <TableRow key={execution.id}>
                  <TableCell>{execution.executedAt.toISOString()}</TableCell>
                  <TableCell>{execution.side}</TableCell>
                  <TableCell className="num">{execution.quantity}</TableCell>
                  <TableCell className="num">{execution.price}</TableCell>
                  <TableCell className="num">{execution.commission}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      </div>
    </PageTransition>
  );
}
