"use server";

import { db } from "@/lib/db";

type ExportResult = {
  filename: string;
  mime: string;
  content: string;
};

export async function exportExecutionsCsv(accountId: string): Promise<ExportResult> {
  const executions = await db.execution.findMany({
    where: { accountId },
    orderBy: { executedAt: "asc" },
  });
  const header = "symbol,side,quantity,price,commission,executedAt,id";
  const rows = executions.map((execution) =>
    [
      execution.symbol,
      execution.side,
      execution.quantity,
      execution.price,
      execution.commission,
      execution.executedAt.toISOString(),
      execution.externalId ?? execution.id,
    ].join(","),
  );

  return {
    filename: "ledger-executions.csv",
    mime: "text/csv;charset=utf-8",
    content: [header, ...rows].join("\n"),
  };
}

export async function exportRoundTripsJson(accountId: string): Promise<ExportResult> {
  const roundTrips = await db.roundTrip.findMany({
    where: { accountId },
    orderBy: { entryTime: "asc" },
  });

  return {
    filename: "ledger-round-trips.json",
    mime: "application/json",
    content: JSON.stringify(roundTrips, null, 2),
  };
}

export async function exportFullBackup(accountId: string): Promise<ExportResult> {
  const account = await db.account.findUnique({
    where: { id: accountId },
    include: {
      executions: true,
      roundTrips: true,
      propAccount: { include: { payouts: true } },
    },
  });

  return {
    filename: "ledger-backup.json",
    mime: "application/json",
    content: JSON.stringify(account, null, 2),
  };
}
