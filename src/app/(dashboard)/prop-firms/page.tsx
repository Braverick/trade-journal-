import { addPayout, deletePayout, upsertPropFirmAccount } from "@/lib/actions/core-actions";
import { db } from "@/lib/db";
import { PageTransition } from "@/components/motion/PageTransition";
import { BriefcaseBusiness, ShieldCheck } from "lucide-react";

export default async function PropFirmsPage() {
  const accounts = await db.account.findMany({
    where: { isPropFirm: true },
    include: { propAccount: { include: { payouts: true } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="page-heading">
          <div>
            <p className="eyebrow">Risk before reward</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Funding dashboard</h1>
            <p className="mt-2 text-sm text-muted-foreground">Keep challenge rules, drawdown, and payouts in one place.</p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/15 bg-emerald-500/[0.05] px-3 py-2 text-xs font-medium text-emerald-400">
            <ShieldCheck className="size-4" /> Stay inside your rules
          </span>
        </div>

        {accounts.length === 0 ? (
          <div className="glass-card p-5 text-sm text-muted-foreground">
            Mark an account as prop-firm in Settings to add its challenge details.
          </div>
        ) : (
          accounts.map((account) => {
            if (!account.propAccount) {
              return (
                <section key={account.id} className="glass-card overflow-hidden p-5">
                  <div className="mb-4 flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-xl bg-accent/[0.1] text-accent"><BriefcaseBusiness className="size-5" /></span>
                    <div>
                  <h2 className="font-semibold">{account.name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Configure this prop-firm challenge.
                  </p>
                    </div>
                  </div>
                  <form action={upsertPropFirmAccount} className="mt-5 grid gap-3 md:grid-cols-3">
                    <input type="hidden" name="accountId" value={account.id} />
                    <input name="firmName" required placeholder="Firm name" className="h-10 rounded-lg border border-input bg-background px-3" />
                    <select name="phase" defaultValue="EVALUATION" className="h-10 rounded-lg border border-input bg-background px-3">
                      <option value="EVALUATION">Evaluation</option>
                      <option value="VERIFICATION">Verification</option>
                      <option value="FUNDED">Funded</option>
                    </select>
                    <select name="drawdownType" defaultValue="STATIC" className="h-10 rounded-lg border border-input bg-background px-3">
                      <option value="STATIC">Static drawdown</option>
                      <option value="TRAILING_EOD">Trailing EOD</option>
                      <option value="TRAILING_INTRADAY">Trailing intraday</option>
                      <option value="LOCKED">Locked</option>
                    </select>
                    <input name="initialBalance" type="number" step="0.01" required placeholder="Starting balance" className="h-10 rounded-lg border border-input bg-background px-3" />
                    <input name="profitTarget" type="number" step="0.01" required placeholder="Profit target" className="h-10 rounded-lg border border-input bg-background px-3" />
                    <input name="maxDrawdown" type="number" step="0.01" required placeholder="Maximum drawdown" className="h-10 rounded-lg border border-input bg-background px-3" />
                    <input name="dailyDrawdown" type="number" step="0.01" placeholder="Daily drawdown (optional)" className="h-10 rounded-lg border border-input bg-background px-3" />
                    <button type="submit" className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground md:col-span-2">
                      Save challenge
                    </button>
                  </form>
                </section>
              );
            }
            const propAccount = account.propAccount;
            const paid = propAccount.payouts.reduce(
              (sum, payout) => sum + payout.amount,
              0,
            );
            return (
              <section key={propAccount.id} className="glass-card overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/[0.06] bg-gradient-to-r from-accent/[0.07] to-transparent p-5">
                  <div>
                    <p className="text-lg font-semibold tracking-tight">{propAccount.firmName}</p>
                    <p className="text-sm text-muted-foreground">
                      {account.name} · {propAccount.phase}
                    </p>
                  </div>
                  <p className="num text-lg font-semibold">${paid.toFixed(2)} paid</p>
                </div>

                <form action={addPayout} className="grid gap-3 p-5 md:grid-cols-4">
                  <input type="hidden" name="propAccountId" value={propAccount.id} />
                  <input
                    name="amount"
                    type="number"
                    step="0.01"
                    required
                    placeholder="Payout amount"
                    className="h-11 rounded-xl border border-input/80 bg-background/60 px-3"
                  />
                  <input
                    name="paidAt"
                    type="date"
                    required
                    className="h-11 rounded-xl border border-input/80 bg-background/60 px-3"
                  />
                  <input
                    name="profitSplit"
                    type="number"
                    min="0"
                    max="100"
                    required
                    placeholder="Profit split %"
                    className="h-11 rounded-xl border border-input/80 bg-background/60 px-3"
                  />
                  <button
                    type="submit"
                    className="h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground shadow-lg shadow-accent/10"
                  >
                    Add payout
                  </button>
                </form>

                <div className="grid gap-3 px-5 sm:grid-cols-3">
                  <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                    <p className="text-xs text-muted-foreground">Starting balance</p>
                    <p className="num mt-1 font-semibold">${propAccount.initialBalance.toFixed(2)}</p>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                    <p className="text-xs text-muted-foreground">Profit target</p>
                    <p className="num mt-1 font-semibold">${propAccount.profitTarget.toFixed(2)}</p>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                    <p className="text-xs text-muted-foreground">Max drawdown</p>
                    <p className="num mt-1 font-semibold">${propAccount.maxDrawdown.toFixed(2)}</p>
                  </div>
                </div>

                {propAccount.payouts.length > 0 && (
                  <div className="mt-5 space-y-2 px-5 pb-5">
                    <p className="text-sm font-medium">Payout history</p>
                    {propAccount.payouts.map((payout) => (
                      <div key={payout.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
                        <span>
                          {payout.paidAt.toLocaleDateString()} · {payout.profitSplit}% split
                        </span>
                        <div className="flex items-center gap-3">
                          <span className="num font-medium">${payout.amount.toFixed(2)}</span>
                          <form action={deletePayout}>
                            <input type="hidden" name="id" value={payout.id} />
                            <button type="submit" className="text-xs text-muted-foreground hover:text-destructive">
                              Remove
                            </button>
                          </form>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })
        )}
      </div>
    </PageTransition>
  );
}
