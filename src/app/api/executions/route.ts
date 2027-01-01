import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db";
import { rebuildRoundTrips } from "@/lib/actions/rebuild-round-trips";

const executionSchema = z.object({
  accountId: z.string().min(1),
  symbol: z.string().trim().min(1).max(32),
  side: z.enum(["BUY", "SELL"]),
  quantity: z.number().positive(),
  price: z.number().nonnegative(),
  commission: z.number().nonnegative().default(0),
  executedAt: z.coerce.date(),
  externalId: z.string().trim().min(1).optional(),
  notes: z.string().optional(),
});

export async function POST(request: Request) {
  const parsed = executionSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid execution", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const input = parsed.data;
  const execution = await db.execution.create({
    data: {
      accountId: input.accountId,
      symbol: input.symbol.toUpperCase(),
      side: input.side,
      quantity: input.quantity,
      price: input.price,
      commission: input.commission,
      executedAt: input.executedAt,
      externalId: input.externalId,
      notes: input.notes,
    },
  });
  await rebuildRoundTrips(input.accountId);

  return NextResponse.json(execution, { status: 201 });
}
