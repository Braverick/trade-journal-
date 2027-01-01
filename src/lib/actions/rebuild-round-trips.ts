"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { buildRoundTrips } from "@/lib/engine/round-trip";

export async function rebuildRoundTrips(accountId: string): Promise<void> {
  if (!accountId) throw new Error("Account ID is required");

  const executions = await db.execution.findMany({
    where: { accountId },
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

  await db.$transaction(async (tx) => {
    await tx.roundTrip.deleteMany({ where: { accountId } });
    if (roundTrips.length === 0) return;
    await tx.roundTrip.createMany({
      data: roundTrips.map((roundTrip) => ({
        accountId,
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
        strategy: roundTrip.strategy,
        notes: roundTrip.notes,
      })),
    });
  });

  revalidatePath("/");
  revalidatePath("/trades");
  revalidatePath("/settings");
}
