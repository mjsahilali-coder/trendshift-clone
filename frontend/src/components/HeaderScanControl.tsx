import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type {
  SecurityScanOverviewRepository,
  SecurityScanOverviewResponse,
} from "@/types/trendshift";
import { getSecurityScanOverview, startAllRepositorySecurityScans } from "@/services/api";
import { useAppState } from "./AppStateProvider";

function repositoryStatus(repository: SecurityScanOverviewRepository): {
  label: string;
  className: string;
} {
  const scan = repository.scan;
  if (!scan) {
    return { label: "Not scanned", className: "bg-resting text-muted-foreground" };
  }
  if (scan.status === "queued") {
    return { label: "Queued", className: "bg-primary/10 text-primary" };
  }
  if (scan.status === "running") {
    return { label: "Scanning…", className: "bg-primary/10 text-primary" };
  }
  if (scan.status === "failed") {
    return {
      label: "Failed",
      className: "bg-red-500/10 text-red-700 dark:text-red-300",
    };
  }
  if (scan.overall_status === "secure") {
    return {
      label: `Secure · ${scan.score ?? "—"}`,
      className: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
    };
  }
  if (scan.overall_status === "critical") {
    return {
      label: `Critical · ${scan.score ?? "—"}`,
      className: "bg-red-500/12 text-red-700 dark:text-red-300",
    };
  }
  return {
    label: `Warning · ${scan.score ?? "—"}`,
    className: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  };
}

export function HeaderScanControl({ compact = false }: { compact?: boolean }) {
  const { openScanner } = useAppState();
  const [open, setOpen] = useState(false);
  const [overview, setOverview] = useState<SecurityScanOverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [startingAll, setStartingAll] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const loadOverview = useCallback(async (showLoading: boolean) => {
    if (showLoading) setLoading(true);
    try {
      const result = await getSecurityScanOverview();
      setOverview(result);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load project scan status"
      );
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setFilter("");
    setError(null);
    void loadOverview(true);
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 40);

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, loadOverview]);

  const summary = overview?.summary ?? null;
  const active = Boolean(summary && (summary.queued > 0 || summary.running > 0));

  useEffect(() => {
    if (!open || !active) return;
    const timer = window.setTimeout(() => {
      void loadOverview(false);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [open, active, overview, loadOverview]);

  const filteredRepositories = useMemo(() => {
    const repositories = overview?.repositories ?? [];
    const query = filter.trim().toLowerCase();
    const seen = new Set<string>();
    const unique = repositories.filter((repository) => {
      const key = repository.full_name.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (!query) return unique.slice(0, 12);
    return unique
      .filter(
        (repository) =>
          repository.full_name.toLowerCase().includes(query) ||
          (repository.language ?? "").toLowerCase().includes(query)
      )
      .slice(0, 20);
  }, [overview, filter]);

  async function handleScanAll() {
    setStartingAll(true);
    setError(null);
    try {
      await startAllRepositorySecurityScans();
      setOpen(false);
      openScanner();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to start project scan"
      );
    } finally {
      setStartingAll(false);
    }
  }

  function handleOpenRepository(repository: SecurityScanOverviewRepository) {
    setOpen(false);
    openScanner({ id: repository.id, fullName: repository.full_name });
  }

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Scan inside project"
        title="Filter and scan repositories in this project"
        className="focus-ring group relative inline-flex h-9 shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-xl bg-[linear-gradient(135deg,#f59e0b,#ea580c_55%,#e11d48)] px-3.5 text-xs font-bold text-white whitespace-nowrap shadow-[0_10px_24px_-12px_rgba(234,88,12,0.8)] transition-all outline-none hover:-translate-y-0.5 hover:brightness-105"
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.28),transparent_45%)]"
        />
        <ShieldCheck className="relative size-3.5 shrink-0" />
        <span className="relative">Scan</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Project scan filter"
          className="surface-card bg-card shadow-overlay absolute top-full right-0 z-50 mt-2.5 w-[23rem] max-w-[calc(100vw-2rem)] rounded-2xl p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[linear-gradient(135deg,#f59e0b,#ea580c_55%,#e11d48)] text-white shadow-[0_8px_18px_-10px_rgba(234,88,12,0.8)]">
                <ShieldCheck className="size-4.5" />
              </span>
              <div>
                <p className="text-foreground text-sm font-semibold tracking-[-0.01em]">
                  Scan inside project
                </p>
                <p className="text-muted-foreground text-[11px]">
                  Filter a repository or scan the whole project
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadOverview(true)}
              disabled={loading}
              aria-label="Refresh project scan status"
              className="text-muted-foreground hover:border-primary/30 hover:bg-accent hover:text-foreground focus-ring inline-flex size-8 items-center justify-center rounded-lg border border-border/70 bg-background/60 transition-all disabled:opacity-60"
            >
              <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>

          {summary && (
            <div className="border-border/60 bg-resting/50 mt-3 flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-[11px]">
              <span className="text-foreground font-semibold">
                {summary.scanned} / {summary.total_repositories} scanned
              </span>
              <span className="text-muted-foreground flex items-center gap-1.5">
                {active ? (
                  <>
                    <Loader2 className="text-primary size-3 animate-spin" />
                    {summary.running} running · {summary.queued} queued
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-3 text-emerald-600 dark:text-emerald-400" />
                    {summary.total_findings} findings
                  </>
                )}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleScanAll()}
            disabled={startingAll || loading || active || !overview}
            className="focus-ring mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#f59e0b,#ea580c_55%,#e11d48)] px-3 text-xs font-bold text-white shadow-[0_12px_26px_-14px_rgba(234,88,12,0.85)] transition-all outline-none hover:-translate-y-0.5 hover:brightness-105 disabled:pointer-events-none disabled:opacity-60"
          >
            {startingAll || active ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="size-3.5" />
            )}
            {startingAll
              ? "Starting scan..."
              : active
                ? "Project scan in progress..."
                : `Scan all project repositories${summary ? ` (${summary.total_repositories})` : ""}`}
          </button>

          <div className="relative mt-3">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2" />
            <input
              ref={inputRef}
              type="search"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Filter repositories in this project..."
              aria-label="Filter repositories in this project"
              className="focus-ring border-border/70 bg-background/70 text-foreground placeholder:text-muted-foreground/75 flex h-9 w-full rounded-xl border pr-3 pl-8 text-xs outline-none transition-colors focus:border-primary/40"
            />
          </div>

          {error && (
            <p className="mt-2 flex items-start gap-1.5 text-[11px] text-red-600 dark:text-red-400">
              <AlertTriangle className="mt-0.5 size-3 shrink-0" />
              {error}
            </p>
          )}

          <ul className="border-border/60 bg-background/40 mt-3 max-h-64 space-y-1 overflow-y-auto rounded-xl border p-1.5">
            {loading && !overview ? (
              <li className="text-muted-foreground flex items-center justify-center gap-2 px-3 py-8 text-xs">
                <Loader2 className="size-3.5 animate-spin" />
                Loading project repositories...
              </li>
            ) : filteredRepositories.length === 0 ? (
              <li className="text-muted-foreground px-3 py-8 text-center text-xs">
                {overview ? "No repository matches this filter." : "No repositories available."}
              </li>
            ) : (
              filteredRepositories.map((repository) => {
                const status = repositoryStatus(repository);
                return (
                  <li key={repository.id}>
                    <button
                      type="button"
                      onClick={() => handleOpenRepository(repository)}
                      className="focus-ring hover:border-primary/20 hover:bg-card flex w-full items-center justify-between gap-2 rounded-lg border border-transparent px-2.5 py-2 text-left transition-all"
                    >
                      <span className="min-w-0">
                        <span className="text-foreground block truncate text-xs font-semibold">
                          {repository.full_name}
                        </span>
                        <span className="text-muted-foreground mt-1 flex items-center gap-1 text-[10px]">
                          <Clock className="size-2.5" />
                          Open report &amp; scan
                        </span>
                      </span>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-current/15 px-2 py-1 text-[10px] font-semibold ${status.className}`}
                      >
                        {repository.scan?.overall_status === "critical" && (
                          <ShieldAlert className="size-2.5" />
                        )}
                        {status.label}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>

          {overview && (
            <div className="text-muted-foreground mt-3 flex items-center justify-between gap-3 text-[10px]">
              <span>
                Showing {filteredRepositories.length} of {overview.repositories.length} repositories
              </span>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  openScanner();
                }}
                className="text-primary shrink-0 font-semibold underline-offset-4 hover:underline"
              >
                Full scan dashboard
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
