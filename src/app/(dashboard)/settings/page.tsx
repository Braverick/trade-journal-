import { PageTransition } from "@/components/motion/PageTransition";
import { ExportButtons } from "@/components/ExportButtons";
import { createAccount, deleteAccount } from "@/lib/actions/core-actions";
import { importExecutions } from "@/lib/actions/import-executions";
import { db } from "@/lib/db";
import { cookies } from "next/headers";
import { ArrowDownToLine, Database, Plus, Settings2, Upload } from "lucide-react";

export default async function SettingsPage() {
  const accounts = await db.account.findMany({ orderBy: { createdAt: "asc" } });
  const cookieStore = await cookies();
  const selectedId = cookieStore.get("ledger-account")?.value;
  const activeAccount =
    accounts.find((account) => account.id === selectedId) ?? accounts[0];

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="page-heading">
          <div>
            <p className="eyebrow">Personalize your workspace</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Settings &amp; data</h1>
            <p className="mt-2 text-sm text-muted-foreground">Manage accounts and move your trading data in or out.</p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-xs text-muted-foreground">
            <Database className="size-4 text-accent" /> Local-first storage
          </div>
        </div>

        <section className="glass-card overflow-hidden">
          <div className="panel-heading">
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-xl bg-accent/[0.09] text-accent"><Settings2 className="size-4" /></span>
              <div>
                <h2 className="text-sm font-semibold">Trading accounts</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">{accounts.length} configured</p>
              </div>
            </div>
          </div>
          <div className="space-y-2 p-5">
            {accounts.map((account) => (
              <div
                key={account.id}
                className="group flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5 transition-colors hover:border-white/[0.12] hover:bg-white/[0.035]"
              >
                <div>
                  <p className="font-medium">{account.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {account.broker || "No broker"} · {account.currency}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="num text-sm">${account.initialBalance.toFixed(2)}</p>
                  <form action={deleteAccount}>
                    <input type="hidden" name="id" value={account.id} />
                    <button
                      type="submit"
                      className="text-xs text-muted-foreground hover:text-destructive"
                    >
                      Delete
                    </button>
                  </form>
                </div>
              </div>
            ))}
            {accounts.length === 0 && (
              <p className="text-sm text-muted-foreground">No accounts yet</p>
            )}
          </div>

          <form action={createAccount} className="grid gap-3 border-t border-white/[0.06] bg-white/[0.015] p-5 md:grid-cols-2">
            <input
              name="name"
              required
              placeholder="Account name"
              className="h-11 rounded-xl border border-input/80 bg-background/60 px-3"
            />
            <input
              name="broker"
              placeholder="Broker"
              className="h-11 rounded-xl border border-input/80 bg-background/60 px-3"
            />
            <input
              name="currency"
              defaultValue="USD"
              maxLength={3}
              className="h-11 rounded-xl border border-input/80 bg-background/60 px-3"
            />
            <input
              name="initialBalance"
              type="number"
              step="0.01"
              defaultValue="0"
              className="h-11 rounded-xl border border-input/80 bg-background/60 px-3"
            />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="isPropFirm" />
              Prop-firm account
            </label>
            <button
              type="submit"
              className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              <Plus className="mr-2 inline size-4" /> Add account
            </button>
          </form>
        </section>

        {activeAccount && (
          <section className="glass-card overflow-hidden">
            <div className="panel-heading">
              <div className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-xl bg-sky-400/[0.1] text-sky-400"><Upload className="size-4" /></span>
                <div>
                  <h2 className="text-sm font-semibold">Import executions</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">Bring in broker fills from a CSV file.</p>
                </div>
              </div>
            </div>
            <form action={importExecutions} className="flex flex-wrap items-center gap-3 p-5">
              <input type="hidden" name="accountId" value={activeAccount.id} />
              <input
                type="file"
                name="csv"
                accept=".csv,text/csv"
                required
                className="block min-w-0 flex-1 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-white/[0.06] file:px-3 file:py-2 file:text-xs file:font-medium file:text-foreground"
              />
              <button
                type="submit"
                className="h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground"
              >
                <ArrowDownToLine className="mr-2 inline size-4" /> Import CSV
              </button>
            </form>
          </section>
        )}

        {activeAccount && (
          <section className="glass-card overflow-hidden">
            <div className="panel-heading">
              <div className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-xl bg-violet-400/[0.1] text-violet-400"><ArrowDownToLine className="size-4 rotate-180" /></span>
                <div>
                  <h2 className="text-sm font-semibold">Export &amp; backup</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">Download your records and keep a local backup.</p>
                </div>
              </div>
            </div>
            <div className="p-5">
              <ExportButtons accountId={activeAccount.id} />
            </div>
          </section>
        )}
      </div>
    </PageTransition>
  );
}
