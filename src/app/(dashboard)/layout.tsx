import { AppShell } from "@/components/app-shell";
import { db } from "@/lib/db";
import { cookies } from "next/headers";

export const instant = false;

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const accounts = await db.account.findMany({ orderBy: { createdAt: "asc" } });
  const cookieStore = await cookies();
  const selectedId = cookieStore.get("ledger-account")?.value;
  const activeAccountId =
    accounts.find((account) => account.id === selectedId)?.id ??
    accounts[0]?.id ??
    "";
  return (
    <AppShell
      accounts={accounts.map(({ id, name, currency }) => ({ id, name, currency }))}
      activeAccountId={activeAccountId}
    >
      {children}
    </AppShell>
  );
}
