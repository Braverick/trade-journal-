import { Suspense } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";

import { AppShell } from "@/components/app-shell";
import { db } from "@/lib/db";

export const instant = false;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <DashboardContent>{children}</DashboardContent>
    </Suspense>
  );
}

async function DashboardContent({
  children,
}: {
  children: React.ReactNode;
}) {
  await io();

  const accounts = await db.account.findMany({
    orderBy: { createdAt: "asc" },
  });
  const cookieStore = await cookies();
  const selectedId = cookieStore.get("ledger-account")?.value;
  const activeAccountId =
    accounts.find((account) => account.id === selectedId)?.id ??
    accounts[0]?.id ??
    "";

  return (
    <AppShell
      accounts={accounts.map(({ id, name, currency }) => ({
        id,
        name,
        currency,
      }))}
      activeAccountId={activeAccountId}
    >
      {children}
    </AppShell>
  );
}
