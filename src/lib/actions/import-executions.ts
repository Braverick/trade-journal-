"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/lib/db";
import { rebuildRoundTrips } from "@/lib/actions/rebuild-round-trips";

const executionSchema = z.object({
  symbol: z.string().trim().min(1).max(32),
  side: z.enum(["BUY", "SELL"]),
  quantity: z.number().positive(),
  price: z.number().nonnegative(),
  commission: z.number().nonnegative(),
  executedAt: z.date(),
  externalId: z.string().trim().min(1).optional(),
});

function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (character === '"' && text[index + 1] === '"' && quoted) {
      field += '"';
      index++;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === "," && !quoted) {
      row.push(field.trim());
      field = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && text[index + 1] === "\n") index++;
      row.push(field.trim());
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }
  row.push(field.trim());
  if (row.some((value) => value.length > 0)) rows.push(row);

  if (rows.length < 2) return [];
  const headers = rows[0].map((header) => header.trim());
  return rows.slice(1).map((values) =>
    Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""])),
  );
}

function normalizedRow(record: Record<string, string>) {
  const entries = Object.entries(record);
  const find = (patterns: RegExp) => {
    const match = entries.find(([header]) =>
      patterns.test(header.toLowerCase().trim()),
    );
    return match?.[1]?.trim() ?? "";
  };

  const rawSymbol = find(/^(symbol|ticker|instrument)$/);
  const rawSide = find(/^(side|direction|action)$/);
  const rawQuantity = find(/^(qty|quantity|size|shares|contracts)$/);
  const rawPrice = find(/^(price|fill|exec_price)$/);
  const rawCommission = find(/^(commission|fees)$/);
  const rawTime = find(/^(time|executed_at|date)$/);
  const rawId = find(/^(id|exec_id|fill_id)$/);

  const sideInput = rawSide.toUpperCase();
  const side =
    ["BUY", "B", "LONG"].includes(sideInput)
      ? "BUY"
      : ["SELL", "S", "SHORT"].includes(sideInput)
        ? "SELL"
        : null;

  const rawDate = rawTime.replace(" ", "T");
  const date = new Date(rawDate);

  return executionSchema.parse({
    symbol: rawSymbol.toUpperCase(),
    side,
    quantity: Number(rawQuantity),
    price: Number(rawPrice),
    commission: Number(rawCommission || 0),
    executedAt: Number.isNaN(date.getTime()) ? undefined : date,
    externalId: rawId || undefined,
  });
}

export async function importExecutions(formData: FormData) {
  const accountId = z.string().min(1).parse(formData.get("accountId"));
  const file = formData.get("csv");
  if (!(file instanceof File)) throw new Error("A CSV file is required");

  const records = parseCsv(await file.text());
  let imported = 0;
  const affectedSymbols = new Set<string>();

  for (const record of records) {
    const input = normalizedRow(record);
    if (input.externalId) {
      const existing = await db.execution.findUnique({
        where: {
          accountId_externalId: {
            accountId,
            externalId: input.externalId,
          },
        },
        select: { id: true },
      });
      if (existing) continue;
    }

    await db.execution.create({
      data: {
        accountId,
        symbol: input.symbol,
        side: input.side,
        quantity: input.quantity,
        price: input.price,
        commission: input.commission,
        executedAt: input.executedAt,
        externalId: input.externalId,
      },
    });
    imported++;
    affectedSymbols.add(input.symbol);
  }

  await rebuildRoundTrips(accountId);
  revalidatePath("/");
  revalidatePath("/trades");
  void imported;
  void affectedSymbols;
}
