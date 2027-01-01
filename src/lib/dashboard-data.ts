import "server-only";

import { db } from "@/lib/db";
import type { DerivedRoundTrip } from "@/lib/engine/round-trip";
import { buildRoundTrips } from "@/lib/engine/round-trip";

export async function getDashboardData(accountId?: string) {
  if (!accountId) {
    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    accountId = cookieStore.get("ledger-account")?.value;
  }
  const account =
    (accountId
      ? await db.account.findUnique({ where: { id: accountId } })
      : await db.account.findFirst({ orderBy: { createdAt: "asc" } })) ??
    null;

  if (!account) {
    return { account: null, executions: [], roundTrips: [] as DerivedRoundTrip[] };
  }

  const executions = await db.execution.findMany({
    where: { accountId: account.id },
    orderBy: [{ symbol: "asc" }, { executedAt: "asc" }],
  });
  const roundTrips = buildRoundTrips(
    executions.map((execution) => ({
      symbol: execution.symbol,
      side: execution.side,
      quantity: execution.quantity,
      price: execution.price,
      commission: execution.commission,
      executedAt: execution.executedAt,
    })),
  );

  return { account, executions, roundTrips };
}
