"use client";

import { useState } from "react";

import {
  exportExecutionsCsv,
  exportFullBackup,
  exportRoundTripsJson,
} from "@/lib/actions/exports";

type ExportAction = (accountId: string) => Promise<{
  filename: string;
  mime: string;
  content: string;
}>;

export function ExportButtons({ accountId }: { accountId: string }) {
  const [busy, setBusy] = useState(false);

  async function download(action: ExportAction) {
    setBusy(true);
    try {
      const result = await action(accountId);
      const blob = new Blob([result.content], { type: result.mime });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = result.filename;
      anchor.click();
      URL.revokeObjectURL(url);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => void download(exportExecutionsCsv)}
        className="h-10 rounded-lg border border-border px-4 text-sm"
      >
        Export executions (CSV)
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => void download(exportRoundTripsJson)}
        className="h-10 rounded-lg border border-border px-4 text-sm"
      >
        Export round-trips (JSON)
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => void download(exportFullBackup)}
        className="h-10 rounded-lg border border-border px-4 text-sm"
      >
        Export full backup (JSON)
      </button>
    </div>
  );
}
