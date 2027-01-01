"use client";

import Link from "next/link";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, addMonths, subMonths } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

export function PnlCalendar({
  dailyPnl,
  monthKey = "1970-01-01",
}: {
  dailyPnl: Record<string, number>;
  monthKey?: string;
}) {
  const [month, setMonth] = useState(new Date(`${monthKey}T12:00:00Z`));
  const days = eachDayOfInterval({
    start: startOfMonth(month),
    end: endOfMonth(month),
  });

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="font-medium">{format(month, "MMMM yyyy")}</p>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setMonth((current) => subMonths(current, 1))}
            className="grid size-8 place-items-center rounded-lg border border-border"
            aria-label="Previous month"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setMonth((current) => addMonths(current, 1))}
            className="grid size-8 place-items-center rounded-lg border border-border"
            aria-label="Next month"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-2">
        {days.map((day) => {
          const key = format(day, "yyyy-MM-dd");
          const pnl = dailyPnl[key] ?? 0;
          const tone =
            pnl > 0
              ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
              : pnl < 0
                ? "border-red-500/30 bg-red-500/15 text-red-300"
                : "border-border bg-card";

          return (
            <Link
              key={key}
              href={`/trades?date=${key}`}
              className={`min-h-16 rounded-xl border p-2 text-xs transition-colors hover:border-accent ${tone}`}
            >
              <span className="num block">{format(day, "d")}</span>
              {pnl !== 0 && (
                <span className="num mt-2 block font-medium">
                  {pnl > 0 ? "+" : ""}
                  {pnl.toFixed(0)}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
