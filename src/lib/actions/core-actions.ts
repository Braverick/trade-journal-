"use server";

import { revalidatePath } from "next/cache";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { z } from "zod";

import { db } from "@/lib/db";

const accountSchema = z.object({
  name: z.string().trim().min(1).max(100),
  broker: z.string().trim().max(100).optional().or(z.literal("")),
  currency: z.string().trim().length(3).default("USD"),
  initialBalance: z.coerce.number().min(0).default(0),
  isPropFirm: z.coerce.boolean().default(false),
});

export async function createAccount(formData: FormData) {
  const input = accountSchema.parse({
    name: formData.get("name"),
    broker: formData.get("broker") || undefined,
    currency: formData.get("currency"),
    initialBalance: formData.get("initialBalance"),
    isPropFirm: formData.get("isPropFirm") === "on",
  });

  await db.account.create({
    data: {
      name: input.name,
      broker: input.broker || null,
      currency: input.currency,
      initialBalance: input.initialBalance,
      isPropFirm: input.isPropFirm,
    },
  });
  revalidatePath("/settings");
  revalidatePath("/");
}

const journalSchema = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string(),
  mood: z.string().trim().max(50).optional(),
  tags: z.array(z.string()).default([]),
});

export async function upsertJournalEntry(formData: FormData) {
  const input = journalSchema.parse({
    title: formData.get("title"),
    content: formData.get("content"),
    mood: formData.get("mood") || undefined,
    tags: JSON.parse(String(formData.get("tags") || "[]")) as string[],
  });

  const id = String(formData.get("id") || "");
  const requestedDate = String(formData.get("date") || "");
  const date = requestedDate ? new Date(`${requestedDate}T12:00:00`) : new Date();
  date.setHours(0, 0, 0, 0);

  const existing = id
    ? await db.journalEntry.findUnique({ where: { id }, select: { imagePaths: true } })
    : null;
  const existingImages = JSON.parse(existing?.imagePaths || "[]") as string[];
  const removedImages = JSON.parse(
    String(formData.get("removedImagePaths") || "[]"),
  ) as string[];
  const retainedImages = existingImages.filter(
    (imagePath) => !removedImages.includes(imagePath),
  );
  const uploadedImages: string[] = [];
  const allowedTypes = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
  ]);

  for (const value of formData.getAll("images")) {
    if (!(value instanceof File) || value.size === 0) continue;
    if (!allowedTypes.has(value.type)) {
      throw new Error("Only JPEG, PNG, WebP, and GIF images are supported");
    }
    if (value.size > 10 * 1024 * 1024) {
      throw new Error("Each journal image must be 10 MB or smaller");
    }

    const extension =
      value.type === "image/jpeg"
        ? "jpg"
        : value.type === "image/png"
          ? "png"
          : value.type === "image/webp"
            ? "webp"
            : "gif";
    const uploadDirectory = path.join(process.cwd(), "public", "uploads", "journal");
    await mkdir(uploadDirectory, { recursive: true });
    const filename = `${randomUUID()}.${extension}`;
    await writeFile(
      path.join(uploadDirectory, filename),
      Buffer.from(await value.arrayBuffer()),
    );
    uploadedImages.push(`/uploads/journal/${filename}`);
  }

  const imagePaths = [...retainedImages, ...uploadedImages];

  await db.journalEntry.upsert({
    where: id ? { id } : { date },
    create: {
      date,
      title: input.title,
      content: input.content,
      mood: input.mood,
      tags: JSON.stringify(input.tags),
      imagePaths: JSON.stringify(imagePaths),
    },
    update: {
      title: input.title,
      content: input.content,
      mood: input.mood,
      tags: JSON.stringify(input.tags),
      imagePaths: JSON.stringify(imagePaths),
    },
  });

  for (const removedPath of removedImages) {
    if (!removedPath.startsWith("/uploads/journal/")) continue;
    await unlink(path.join(process.cwd(), "public", removedPath)).catch(() => undefined);
  }
  revalidatePath("/journal");
}

export async function deleteJournalEntry(formData: FormData) {
  const id = z.string().min(1).parse(formData.get("id"));
  const entry = await db.journalEntry.findUnique({
    where: { id },
    select: { imagePaths: true },
  });
  await db.journalEntry.delete({ where: { id } });
  for (const imagePath of JSON.parse(entry?.imagePaths || "[]") as string[]) {
    if (!imagePath.startsWith("/uploads/journal/")) continue;
    await unlink(path.join(process.cwd(), "public", imagePath)).catch(() => undefined);
  }
  revalidatePath("/journal");
}

export async function setActiveAccount(formData: FormData) {
  const accountId = z.string().min(1).parse(formData.get("accountId"));
  await db.account.findUniqueOrThrow({ where: { id: accountId } });
  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();
  cookieStore.set("ledger-account", accountId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  revalidatePath("/");
  revalidatePath("/trades");
  revalidatePath("/settings");
  revalidatePath("/prop-firms");
  revalidatePath("/journal");
}

export async function deleteAccount(formData: FormData) {
  const id = z.string().min(1).parse(formData.get("id"));
  await db.account.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/trades");
  revalidatePath("/settings");
  revalidatePath("/prop-firms");
}

export async function upsertPropFirmAccount(formData: FormData) {
  const input = z.object({
    accountId: z.string().min(1),
    firmName: z.string().trim().min(1).max(100),
    phase: z.enum(["EVALUATION", "VERIFICATION", "FUNDED"]),
    initialBalance: z.coerce.number().min(0),
    profitTarget: z.coerce.number().min(0),
    maxDrawdown: z.coerce.number().min(0),
    dailyDrawdown: z.coerce.number().min(0).optional(),
    drawdownType: z.enum(["STATIC", "TRAILING_EOD", "TRAILING_INTRADAY", "LOCKED"]),
  }).parse({
    accountId: formData.get("accountId"),
    firmName: formData.get("firmName"),
    phase: formData.get("phase"),
    initialBalance: formData.get("initialBalance"),
    profitTarget: formData.get("profitTarget"),
    maxDrawdown: formData.get("maxDrawdown"),
    dailyDrawdown: formData.get("dailyDrawdown") || undefined,
    drawdownType: formData.get("drawdownType"),
  });

  await db.propFirmAccount.upsert({
    where: { accountId: input.accountId },
    create: input,
    update: {
      firmName: input.firmName,
      phase: input.phase,
      initialBalance: input.initialBalance,
      profitTarget: input.profitTarget,
      maxDrawdown: input.maxDrawdown,
      dailyDrawdown: input.dailyDrawdown,
      drawdownType: input.drawdownType,
    },
  });
  revalidatePath("/prop-firms");
  revalidatePath("/settings");
}

const payoutSchema = z.object({
  propAccountId: z.string().min(1),
  amount: z.coerce.number(),
  paidAt: z.coerce.date(),
  profitSplit: z.coerce.number().min(0).max(100),
});

export async function addPayout(formData: FormData) {
  const input = payoutSchema.parse({
    propAccountId: formData.get("propAccountId"),
    amount: formData.get("amount"),
    paidAt: formData.get("paidAt"),
    profitSplit: formData.get("profitSplit"),
  });

  await db.payout.create({
    data: {
      propAccountId: input.propAccountId,
      amount: input.amount,
      paidAt: input.paidAt,
      profitSplit: input.profitSplit,
    },
  });
  revalidatePath("/prop-firms");
}

export async function deletePayout(formData: FormData) {
  const id = z.string().min(1).parse(formData.get("id"));
  await db.payout.delete({ where: { id } });
  revalidatePath("/prop-firms");
}
