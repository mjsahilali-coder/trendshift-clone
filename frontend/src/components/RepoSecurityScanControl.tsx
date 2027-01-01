import React, { useEffect, useState } from "react";
import {
  History,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import type {
  RepositorySecurityScanPayload,
  SecurityOverallStatus,
} from "@/types/trendshift";
import { getRepositorySecurityScan } from "@/services/api";
import { useAppState } from "./AppStateProvider";

const MAIN_BUTTON_CLASSES =
  "btn-primary focus-ring inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap outline-none";

const SECONDARY_BUTTON_CLASSES =
  "focus-ring border-border/70 bg-card text-foreground hover:border-primary/35 inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap shadow-sm transition-all outline-none hover:-translate-y-px";

const STATUS_BADGE_CLASSES: Record<SecurityOverallStatus, string> = {
  secure:
    "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  warning:
    "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  critical: "border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300",
};

const STATUS_LABEL: Record<SecurityOverallStatus, string> = {
  secure: "Secure",
  warning: "Warning",
  critical: "Critical",
};

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function RepoSecurityScanControl({
  repositoryId,
  repositoryFullName,
}: {
  repositoryId: string;
  repositoryFullName: string;
}) {
  const { openScanner, scannerTarget } = useAppState();
  const [payload, setPayload] = useState<RepositorySecurityScanPayload | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let pollTimer: number | null = null;
    let controller: AbortController | null = null;

    setPayload((previous) =>
      previous && previous.repository.id === repositoryId ? previous : null
    );
    setError(null);
    setLoading(true);

    async function load(showLoading: boolean) {
      controller?.abort();
      controller = new AbortController();
      if (showLoading) setLoading(true);
      try {
        const result = await getRepositorySecurityScan(
          repositoryId,
          controller.signal
        );
        if (cancelled) return;
        setPayload(result);
        setError(null);
        const status = result.latest?.status;
        if (status === "queued" || status === "running") {
          pollTimer = window.setTimeout(() => {
            void load(false);
          }, 2000);
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(
          err instanceof Error ? err.message : "Failed to load scan status"
        );
      } finally {
        if (!cancelled && showLoading) setLoading(false);
      }
    }

    void load(true);

    return () => {
      cancelled = true;
      controller?.abort();
      if (pollTimer !== null) window.clearTimeout(pollTimer);
    };
  }, [repositoryId, scannerTarget]);

  const latest = payload?.latest ?? null;
  const history = payload?.history ?? [];
  const isActive =
    latest?.status === "queued" || latest?.status === "running";

  function openTarget(startNew = false) {
    openScanner({
      id: repositoryId,
      fullName: repositoryFullName,
      startNew,
    });
  }

  let statusContent: React.ReactNode;
  if (!payload && loading) {
    statusContent = (
      <span className="text-muted-foreground border-border bg-resting/60 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs">
        <Loader2 className="size-3.5 animate-spin" />
        Checking scan status…
      </span>
    );
  } else if (!payload && error) {
    statusContent = (
      <span
        title={error}
        className="text-muted-foreground border-border bg-resting/60 inline-flex items-center rounded-full border px-2.5 py-1.5 text-xs"
      >
        Status unavailable
      </span>
    );
  } else if (!latest) {
    statusContent = (
      <span className="text-muted-foreground border-border bg-resting/60 inline-flex items-center rounded-full border px-2.5 py-1.5 text-xs">
        Not scanned yet
      </span>
    );
  } else if (isActive) {
    statusContent = (
      <>
        <span
          role="status"
          aria-live="polite"
          className="border-primary/35 bg-primary/10 text-primary inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium"
        >
          <Loader2 className="size-3.5 animate-spin" />
          {latest.status === "running" ? "Scanning…" : "Scan queued"}
        </span>
        <span className="text-muted-foreground text-xs">
          Results update automatically
        </span>
      </>
    );
  } else if (latest.status === "failed") {
    statusContent = (
      <>
        <span
          role="status"
          aria-live="polite"
          title={latest.error_message ?? undefined}
          className="inline-flex items-center gap-1.5 rounded-md border border-red-500/35 bg-red-500/10 px-2.5 py-1.5 text-xs font-medium text-red-700 dark:text-red-300"
        >
          <span className="size-1.5 rounded-full bg-red-500" />
          Scan failed
        </span>
        <span className="text-muted-foreground text-xs">
          {formatDateTime(latest.scanned_at ?? latest.created_at)}
        </span>
      </>
    );
  } else {
    const overall = (latest.overall_status ?? "warning") as SecurityOverallStatus;
    statusContent = (
      <>
        <span
          role="status"
          aria-live="polite"
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium ${
            STATUS_BADGE_CLASSES[overall]
          }`}
        >
          <span className="size-1.5 rounded-full bg-current" />
          {STATUS_LABEL[overall]} · {latest.score ?? "—"}/100
        </span>
        <span className="text-muted-foreground text-xs">
          {latest.total_findings} finding
          {latest.total_findings === 1 ? "" : "s"} · Last scanned{" "}
          {formatDateTime(latest.scanned_at ?? latest.created_at)}
        </span>
      </>
    );
  }

  return (
    <div
      data-repo-security-scan-control="true"
      className="mt-4 flex flex-wrap items-center gap-2"
    >
      <button
        type="button"
        onClick={() => openTarget(false)}
        aria-label={`Open Security Scan for ${repositoryFullName}`}
        className={MAIN_BUTTON_CLASSES}
      >
        <ShieldCheck className="size-3.5 shrink-0" />
        Security Scan
      </button>

      {statusContent}

      {latest && !isActive && (
        <button
          type="button"
          onClick={() => openTarget(true)}
          aria-label={`Start a new security scan for ${repositoryFullName}`}
          className={SECONDARY_BUTTON_CLASSES}
        >
          <RefreshCw className="size-3.5 shrink-0" />
          Scan Again
        </button>
      )}

      {history.length > 0 && (
        <button
          type="button"
          onClick={() => openTarget(false)}
          aria-label={`View scan history for ${repositoryFullName}`}
          className={SECONDARY_BUTTON_CLASSES}
        >
          <History className="size-3.5 shrink-0" />
          History{history.length > 1 ? ` (${history.length})` : ""}
        </button>
      )}
    </div>
  );
}
