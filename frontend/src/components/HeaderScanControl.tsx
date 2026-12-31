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
        className="bg-primary text-primary-foreground hover:bg-primary-hover focus-ring inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-medium whitespace-nowrap transition-colors"
      >
        <ShieldCheck className="size-3.5 shrink-0" />
        <span>Scan</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Project scan filter"
          className="bg-card border-border shadow-overlay absolute top-full right-0 z-50 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] rounded-xl border p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-foreground text-sm font-semibold">Scan inside project</p>
              <p className="text-muted-foreground text-[11px]">
                Filter a repository or scan the whole project
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadOverview(true)}
              disabled={loading}
              aria-label="Refresh project scan status"
              className="text-muted-foreground hover:bg-accent hover:text-foreground focus-ring inline-flex size-7 items-center justify-center rounded-md transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>

          {summary && (
            <div className="bg-resting/60 mt-2.5 flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[11px]">
              <span className="text-foreground font-medium">
                {summary.scanned} / {summary.total_repositories} scanned
              </span>
              <span className="text-muted-foreground flex items-center gap-1">
                {active ? (
                  <>
                    <Loader2 className="text-primary size-3 animate-spin" />
                    {summary.running} running · {summary.queued} queued
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-3 text-emerald-600" />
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
            className="bg-primary text-primary-foreground hover:bg-primary-hover focus-ring mt-2.5 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md px-3 text-xs font-semibold transition-colors disabled:pointer-events-none disabled:opacity-60"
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

          <div className="relative mt-2.5">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
            <input
              ref={inputRef}
              type="search"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Filter repositories in this project..."
              aria-label="Filter repositories in this project"
              className="focus-ring border-border bg-background text-foreground placeholder:text-muted-foreground flex h-8 w-full rounded-md border pr-2.5 pl-7 text-xs outline-none"
            />
          </div>

          {error && (
            <p className="mt-2 flex items-start gap-1.5 text-[11px] text-red-600 dark:text-red-400">
              <AlertTriangle className="mt-0.5 size-3 shrink-0" />
              {error}
            </p>
          )}

          <ul className="divide-border/70 mt-2 max-h-64 divide-y overflow-y-auto rounded-lg border">
            {loading && !overview ? (
              <li className="text-muted-foreground flex items-center justify-center gap-2 px-3 py-6 text-xs">
                <Loader2 className="size-3.5 animate-spin" />
                Loading project repositories...
              </li>
            ) : filteredRepositories.length === 0 ? (
              <li className="text-muted-foreground px-3 py-6 text-center text-xs">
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
                      className="focus-ring hover:bg-accent/60 flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left transition-colors"
                    >
                      <span className="min-w-0">
                        <span className="text-foreground block truncate text-xs font-medium">
                          {repository.full_name}
                        </span>
                        <span className="text-muted-foreground mt-0.5 flex items-center gap-1 text-[10px]">
                          <Clock className="size-2.5" />
                          Open report &amp; scan
                        </span>
                      </span>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${status.className}`}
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
            <div className="text-muted-foreground mt-2 flex items-center justify-between text-[10px]">
              <span>
                Showing {filteredRepositories.length} of {overview.repositories.length} repositories
              </span>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  openScanner();
                }}
                className="text-primary font-semibold hover:underline"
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
