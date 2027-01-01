"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  Activity,
  LayoutDashboard,
  Menu,
  NotebookPen,
  Settings,
  TrendingUp,
  X,
} from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";

import { CommandPalette } from "@/components/CommandPalette";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { setActiveAccount } from "@/lib/actions/core-actions";

const navigation = [
  { label: "Overview", href: "/", icon: LayoutDashboard },
  { label: "Trades", href: "/trades", icon: TrendingUp },
  { label: "Journal", href: "/journal", icon: NotebookPen },
  { label: "Prop Firms", href: "/prop-firms", icon: BriefcaseBusiness },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function AppShell({
  children,
  accounts,
  activeAccountId,
}: {
  children: React.ReactNode;
  accounts: { id: string; name: string; currency: string }[];
  activeAccountId: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden"
        />
      )}
      <aside
        className={`app-sidebar fixed inset-y-0 left-0 z-40 flex flex-col border-r border-sidebar-border text-sidebar-foreground transition-all duration-300 ${
          mobileOpen
            ? "w-72 translate-x-0"
            : "-translate-x-full md:translate-x-0"
        } ${collapsed ? "md:w-[76px]" : "md:w-64"}`}
      >
        <div className="flex h-[76px] items-center justify-between border-b border-sidebar-border/70 px-4">
          <Link
            href="/"
            className="flex items-center gap-3 font-semibold focus-visible:outline-none"
            aria-label="Ledger overview"
          >
            <span className="relative grid size-10 place-items-center overflow-hidden rounded-[14px] bg-accent text-accent-foreground shadow-lg shadow-accent/20">
              <span className="absolute inset-0 bg-gradient-to-br from-white/25 to-transparent" />
              <Activity className="relative size-5" strokeWidth={2.5} />
            </span>
            <span className={`${collapsed ? "md:hidden" : ""}`}>
              <span className="block text-[15px] font-semibold tracking-tight">Ledger</span>
              <span className="block text-[10px] font-medium uppercase tracking-[0.19em] text-muted-foreground">Trading journal</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-white/[0.06] md:hidden"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className={`px-4 pb-2 pt-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground ${collapsed ? "md:hidden" : ""}`}>
          Workspace
        </div>
        <nav className="flex-1 space-y-1 px-3 pb-3" aria-label="Primary navigation">
          {navigation.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={active ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                className={`group relative flex h-11 items-center gap-3 overflow-hidden rounded-xl px-3 text-[13px] font-medium transition-all duration-200 ${
                  active
                    ? "bg-accent/[0.12] text-foreground shadow-[inset_0_0_0_1px_hsl(var(--accent)/0.12)]"
                    : "text-muted-foreground hover:bg-white/[0.045] hover:text-foreground"
                }`}
              >
                {active && <span className="absolute inset-y-2 left-0 w-[2px] rounded-full bg-accent shadow-[0_0_12px_hsl(var(--accent)/0.7)]" />}
                <Icon className={`size-[17px] shrink-0 transition-colors ${active ? "text-accent" : "group-hover:text-accent"}`} />
                <span className={collapsed ? "md:hidden" : ""}>{item.label}</span>
                {active && !collapsed && <span className="ml-auto size-1.5 rounded-full bg-accent shadow-[0_0_10px_hsl(var(--accent)/0.8)]" />}
              </Link>
            );
          })}
        </nav>

        <div className={`mx-3 mb-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3 ${collapsed ? "md:hidden" : ""}`}>
          <div className="flex items-center gap-2">
            <span className="relative size-2 rounded-full bg-emerald-400">
              <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/50" />
            </span>
            <span className="text-xs font-medium">Local workspace</span>
          </div>
          <p className="mt-1.5 pl-4 text-[10px] text-muted-foreground">Your trading data stays on this device.</p>
        </div>

        <div className="flex items-center justify-between border-t border-sidebar-border/70 p-3">
          <ThemeToggle />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapsed((value) => !value)}
            className="hidden md:inline-flex"
          >
            {collapsed ? (
              <ChevronRight className="size-4" />
            ) : (
              <ChevronLeft className="size-4" />
            )}
          </Button>
        </div>
      </aside>

      <div
        className={`flex min-w-0 flex-1 flex-col transition-[margin] duration-300 ${
          collapsed ? "md:ml-[76px]" : "md:ml-64"
        }`}
      >
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-border/60 bg-background/75 px-3 backdrop-blur-2xl sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-border/70 bg-white/[0.025] md:hidden"
            >
              <Menu className="size-4" />
            </button>
            <div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
              <span className="text-foreground/80">Workspace</span>
              <span className="text-border">/</span>
              <span className="capitalize">{navigation.find((item) => item.href === pathname || (item.href !== "/" && pathname.startsWith(item.href)))?.label ?? "Overview"}</span>
            </div>
            <Select
              value={activeAccountId || undefined}
              onValueChange={(accountId) => {
                if (!accountId) return;
                const formData = new FormData();
                formData.set("accountId", accountId);
                void setActiveAccount(formData).then(() => router.refresh());
              }}
            >
              <SelectTrigger className="h-9 w-[150px] border-border/70 bg-white/[0.025] text-xs sm:w-48" aria-label="Current account">
                <SelectValue placeholder="Select account" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((account) => (
                  <SelectItem key={account.id} value={account.id}>
                    {account.name} · {account.currency}
                  </SelectItem>
                ))}
                {accounts.length === 0 && (
                  <SelectItem value="none" disabled>No accounts</SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <CommandPalette />
            <span className="mx-1 hidden h-6 w-px bg-border sm:block" />
            <ThemeToggle />
          </div>
        </header>
        <main className="flex-1 px-3 py-5 sm:px-6 sm:py-7">
          <div className="page-content">{children}</div>
        </main>
      </div>
    </div>
  );
}
