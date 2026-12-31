import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Code2,
  ExternalLink,
  FileCode2,
  FileWarning,
  History,
  Info,
  KeyRound,
  Loader2,
  Lock,
  Package,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Wrench,
  X,
} from "lucide-react";
import type {
  RepositorySecurityScanPayload,
  SecurityConfidence,
  SecurityFinding,
  SecurityOverallStatus,
  SecurityScanDifference,
  SecurityScanOverviewHistoryItem,
  SecurityScanOverviewRepository,
  SecurityScanOverviewResponse,
  SecurityScanProjectFinding,
  SecurityScanProjectFindingsSummary,
  SecurityScanReport,
  SecuritySeverity,
} from "@/types/trendshift";
import {
  getProjectSecurityFindings,
  getRepositorySecurityScan,
  getSecurityScan,
  getSecurityScanOverview,
  startAllRepositorySecurityScans,
  startRepositorySecurityScan,
} from "@/services/api";
import { useAppState } from "./AppStateProvider";

const SEVERITY_META: Record<
  SecuritySeverity,
  { label: string; badge: string; cell: string; stripe: string; dot: string }
> = {
  critical: {
    label: "Critical",
    badge: "border-red-500/35 bg-red-500/12 text-red-700 dark:text-red-300",
    cell: "border-red-500/25 bg-red-500/8",
    stripe: "border-l-red-500",
    dot: "bg-red-500",
  },
  high: {
    label: "High",
    badge: "border-orange-500/35 bg-orange-500/12 text-orange-700 dark:text-orange-300",
    cell: "border-orange-500/25 bg-orange-500/8",
    stripe: "border-l-orange-500",
    dot: "bg-orange-500",
  },
  medium: {
    label: "Medium",
    badge: "border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300",
    cell: "border-amber-500/25 bg-amber-500/8",
    stripe: "border-l-amber-500",
    dot: "bg-amber-500",
  },
  low: {
    label: "Low",
    badge: "border-sky-500/35 bg-sky-500/12 text-sky-700 dark:text-sky-300",
    cell: "border-sky-500/25 bg-sky-500/8",
    stripe: "border-l-sky-500",
    dot: "bg-sky-500",
  },
};

const STATUS_META: Record<
  SecurityOverallStatus,
  {
    label: string;
    badge: string;
    color: string;
    hex: string;
    description: string;
  }
> = {
  secure: {
    label: "Secure",
    badge: "border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
    color: "text-emerald-600 dark:text-emerald-400",
    hex: "#10b981",
    description:
      "No critical or high-risk findings were detected in the scanned files and dependencies.",
  },
  warning: {
    label: "Warning",
    badge: "border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300",
    color: "text-amber-600 dark:text-amber-400",
    hex: "#f59e0b",
    description:
      "Review the findings below and apply recommended fixes. Some static findings are potential risks, not confirmed exploits.",
  },
  critical: {
    label: "Critical",
    badge: "border-red-500/35 bg-red-500/12 text-red-700 dark:text-red-300",
    color: "text-red-600 dark:text-red-400",
    hex: "#ef4444",
    description:
      "Confirmed critical vulnerabilities or a high concentration of severe findings require immediate attention.",
  },
};

const CATEGORY_META: Record<
  string,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  secret: { label: "Exposed secret", icon: KeyRound },
  dependency: { label: "Vulnerable dependency", icon: Package },
  dangerous_code: { label: "Dangerous code pattern", icon: Code2 },
  misconfiguration: { label: "Misconfiguration", icon: FileWarning },
  suspicious_file: { label: "Suspicious file", icon: FileCode2 },
};

const SEVERITY_ORDER: SecuritySeverity[] = ["critical", "high", "medium", "low"];

function normalizeRepositoryInput(raw: string): string {
  let value = raw.trim();
  if (!value) return "";
  value = value.replace(/^https?:\/\/(www\.)?github\.com\//i, "");
  value = value.replace(/^github\.com\//i, "");
  value = value.replace(/\.git$/i, "").replace(/\/+$/g, "");
  if (/^\d+$/.test(value)) return value;
  if (/^gh:[^:\s]+:[^:\s]+$/i.test(value)) return value;
  const parts = value.split("/").filter(Boolean);
  if (parts.length >= 2) {
    return `gh:${parts[0]}:${parts[1]}`;
  }
  return value;
}

function isValidRepositoryTarget(value: string): boolean {
  return /^(\d+|gh:[A-Za-z0-9_.-]+:[A-Za-z0-9_.-]+)$/.test(value);
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return "—";
  if (ms < 1000) return `${ms} ms`;
  const seconds = ms / 1000;
  if (seconds < 60) return `${seconds.toFixed(seconds < 10 ? 1 : 0)}s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${Math.round(seconds % 60)}s`;
}

function categoryLabel(category: string): string {
  return CATEGORY_META[category]?.label ?? category.replace(/_/g, " ");
}

function ScoreRing({
  score,
  status,
}: {
  score: number;
  status: SecurityOverallStatus;
}) {
  const meta = STATUS_META[status];
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex size-28 shrink-0 items-center justify-center">
      <svg viewBox="0 0 112 112" className="size-28 -rotate-90" aria-hidden="true">
        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          strokeWidth="8"
          className="stroke-resting"
        />
        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ stroke: meta.hex, transition: "stroke-dashoffset 500ms ease" }}
        />
      </svg>
      <div className="absolute text-center">
        <div className="text-2xl font-bold tabular-nums">{clamped}</div>
        <div className="text-muted-foreground text-[10px] font-medium tracking-wide uppercase">
          / 100
        </div>
      </div>
    </div>
  );
}

function SeverityBadge({ severity }: { severity: SecuritySeverity }) {
  const meta = SEVERITY_META[severity] ?? SEVERITY_META.low;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${meta.badge}`}
    >
      <span className={`size-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

function ConfidenceBadge({ confidence }: { confidence: SecurityConfidence }) {
  return confidence === "confirmed" ? (
    <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
      <CheckCircle2 className="size-3" />
      Confirmed vulnerability
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-500/30 bg-slate-500/10 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
      <Info className="size-3" />
      Potential risk
    </span>
  );
}

function FindingCard({ finding }: { finding: SecurityFinding }) {
  const meta = SEVERITY_META[finding.severity] ?? SEVERITY_META.low;
  const category = CATEGORY_META[finding.category];
  const CategoryIcon = category?.icon ?? ShieldAlert;
  const location =
    finding.file_path &&
    `${finding.file_path}${finding.line_number ? `:${finding.line_number}` : ""}`;

  return (
    <article
      className={`bg-card border-border rounded-xl border border-l-4 p-4 shadow-xs sm:p-5 ${meta.stripe}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <SeverityBadge severity={finding.severity} />
        <ConfidenceBadge confidence={finding.confidence} />
        <span className="text-muted-foreground inline-flex items-center gap-1 text-[11px] font-medium">
          <CategoryIcon className="size-3.5" />
          {categoryLabel(finding.category)}
        </span>
      </div>

      <h4 className="text-foreground mt-2.5 text-sm font-semibold break-words sm:text-base">
        {finding.title}
      </h4>

      {(location || finding.package_name || finding.vulnerability_id) && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
          {location && (
            <span className="bg-resting text-foreground inline-flex max-w-full items-center gap-1.5 rounded-md px-2 py-1 font-mono break-all">
              <FileCode2 className="size-3.5 shrink-0" />
              {location}
            </span>
          )}
          {finding.package_name && (
            <span className="bg-resting text-foreground inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono">
              <Package className="size-3.5 shrink-0" />
              {finding.package_name}
              {finding.package_version ? `@${finding.package_version}` : ""}
            </span>
          )}
          {finding.vulnerability_id && (
            <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-1 font-mono font-semibold text-sky-700 dark:text-sky-300">
              {finding.vulnerability_id}
            </span>
          )}
        </div>
      )}

      <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
        {finding.description}
      </p>

      {finding.evidence_redacted && (
        <div className="border-border bg-resting/70 mt-3 rounded-lg border p-3">
          <p className="text-muted-foreground flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase">
            <Lock className="size-3" />
            Evidence — secrets redacted
          </p>
          <p className="text-foreground mt-1.5 font-mono text-xs leading-relaxed break-words">
            {finding.evidence_redacted}
          </p>
        </div>
      )}

      <div className="border-primary/20 bg-primary/5 mt-3 rounded-lg border p-3">
        <p className="text-primary flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase">
          <Wrench className="size-3" />
          Recommended fix
        </p>
        <p className="text-foreground mt-1.5 text-sm leading-relaxed">
          {finding.recommendation}
        </p>
      </div>

      {finding.references.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="text-muted-foreground text-[11px] font-medium">References:</span>
          {finding.references.slice(0, 4).map((reference) => (
            <a
              key={reference}
              href={reference}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary focus-ring inline-flex max-w-full items-center gap-1 text-xs font-medium break-all hover:underline"
            >
              {reference.replace(/^https?:\/\//, "").slice(0, 64)}
              <ExternalLink className="size-3 shrink-0" />
            </a>
          ))}
        </div>
      )}
    </article>
  );
}

function DifferenceCard({ difference }: { difference: SecurityScanDifference }) {
  const scoreImproved = difference.score_delta > 0;
  const scoreWorse = difference.score_delta < 0;
  const hasChanges =
    difference.score_delta !== 0 ||
    difference.new_count > 0 ||
    difference.resolved_count > 0;

  return (
    <section className="border-border bg-card rounded-xl border p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <RefreshCw className="size-4 text-primary" />
          Changes from previous scan (#{difference.previous_scan_id})
        </h3>
        <span className="text-muted-foreground text-[11px]">
          {formatDateTime(difference.previous_scanned_at)}
        </span>
      </div>

      {!hasChanges ? (
        <p className="text-muted-foreground mt-2 text-sm">
          No new or resolved findings compared with the previous scan.
        </p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-semibold ${
                scoreImproved
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : scoreWorse
                    ? "border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300"
                    : "border-border bg-resting text-muted-foreground"
              }`}
            >
              {scoreImproved ? (
                <ArrowUpRight className="size-3.5" />
              ) : scoreWorse ? (
                <ArrowDownRight className="size-3.5" />
              ) : null}
              Score {difference.score_delta > 0 ? "+" : ""}
              {difference.score_delta} points
            </span>
            <span className="border-red-500/30 bg-red-500/8 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-semibold text-red-700 dark:text-red-300">
              {difference.new_count} new
            </span>
            <span className="border-emerald-500/30 bg-emerald-500/8 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-semibold text-emerald-700 dark:text-emerald-300">
              {difference.resolved_count} resolved
            </span>
          </div>

          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {difference.new_findings.length > 0 && (
              <div>
                <p className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
                  New findings
                </p>
                <ul className="mt-1.5 space-y-1 text-xs">
                  {difference.new_findings.slice(0, 5).map((finding) => (
                    <li key={finding.fingerprint} className="flex items-start gap-1.5">
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-red-500" />
                      <span className="text-foreground">{finding.title}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {difference.resolved_findings.length > 0 && (
              <div>
                <p className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
                  Resolved findings
                </p>
                <ul className="mt-1.5 space-y-1 text-xs">
                  {difference.resolved_findings.slice(0, 5).map((finding) => (
                    <li key={finding.fingerprint} className="flex items-start gap-1.5">
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-emerald-500" />
                      <span className="text-foreground">{finding.title}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function ProjectFindingItem({
  finding,
  onOpen,
}: {
  finding: SecurityScanProjectFinding;
  onOpen: (finding: SecurityScanProjectFinding) => void;
}) {
  const meta = SEVERITY_META[finding.severity] ?? SEVERITY_META.low;
  const category = CATEGORY_META[finding.category];
  const CategoryIcon = category?.icon ?? ShieldAlert;
  const location =
    finding.file_path &&
    `${finding.file_path}${finding.line_number ? `:${finding.line_number}` : ""}`;

  return (
    <li className={`border-l-4 px-4 py-4 sm:px-5 ${meta.stripe}`}>
      <div className="flex flex-wrap items-center gap-2">
        <SeverityBadge severity={finding.severity} />
        <ConfidenceBadge confidence={finding.confidence} />
        <span className="text-muted-foreground inline-flex items-center gap-1 text-[11px] font-medium">
          <CategoryIcon className="size-3.5" />
          {categoryLabel(finding.category)}
        </span>
        <button
          type="button"
          onClick={() => onOpen(finding)}
          className="text-primary focus-ring ml-auto inline-flex items-center gap-1 text-xs font-semibold hover:underline"
        >
          Open full report
          <ExternalLink className="size-3" />
        </button>
      </div>

      <h4 className="text-foreground mt-2 text-sm font-semibold break-words">
        {finding.title}
      </h4>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
        <button
          type="button"
          onClick={() => onOpen(finding)}
          className="bg-primary/10 text-primary hover:bg-primary/15 inline-flex max-w-full items-center gap-1.5 rounded-md px-2 py-1 font-mono font-semibold transition-colors"
        >
          {finding.repository_full_name}
        </button>
        {location && (
          <span className="bg-resting text-foreground inline-flex max-w-full items-center gap-1.5 rounded-md px-2 py-1 font-mono break-all">
            <FileCode2 className="size-3.5 shrink-0" />
            {location}
          </span>
        )}
        {finding.package_name && (
          <span className="bg-resting text-foreground inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono">
            <Package className="size-3.5 shrink-0" />
            {finding.package_name}
            {finding.package_version ? `@${finding.package_version}` : ""}
          </span>
        )}
        {finding.vulnerability_id && (
          <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-1 font-mono font-semibold text-sky-700 dark:text-sky-300">
            {finding.vulnerability_id}
          </span>
        )}
        {finding.scanned_at && (
          <span className="text-muted-foreground inline-flex items-center gap-1">
            <Clock className="size-3" />
            {formatDateTime(finding.scanned_at)}
          </span>
        )}
      </div>

      <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
        {finding.description}
      </p>

      {finding.evidence_redacted && (
        <p className="text-muted-foreground bg-resting/70 mt-2 rounded-md px-2.5 py-1.5 font-mono text-[11px] break-words">
          Evidence — {finding.evidence_redacted}
        </p>
      )}

      <p className="text-primary mt-2 text-xs leading-relaxed">
        <span className="font-semibold">Fix: </span>
        {finding.recommendation}
      </p>
    </li>
  );
}

function GlobalScanOverview({
  overview,
  loading,
  error,
  startingAll,
  onRetry,
  onStartAll,
  onOpenRepository,
  onOpenScan,
  onOpenFinding,
  refreshKey,
}: {
  overview: SecurityScanOverviewResponse | null;
  loading: boolean;
  error: string | null;
  startingAll: boolean;
  onRetry: () => void;
  onStartAll: () => void;
  onOpenRepository: (repository: SecurityScanOverviewRepository) => void;
  onOpenScan: (scan: SecurityScanOverviewHistoryItem) => void;
  onOpenFinding: (finding: SecurityScanProjectFinding) => void;
  refreshKey: number;
}) {
  const summary = overview?.summary ?? null;
  const isActive = Boolean(summary && (summary.queued > 0 || summary.running > 0));
  const progress =
    summary && summary.total_repositories > 0
      ? Math.round((summary.scanned / summary.total_repositories) * 100)
      : 0;

  const [projectFindings, setProjectFindings] = useState<SecurityScanProjectFinding[]>([]);
  const [findingsSummary, setFindingsSummary] =
    useState<SecurityScanProjectFindingsSummary | null>(null);
  const [findingsTotal, setFindingsTotal] = useState(0);
  const [findingsHasMore, setFindingsHasMore] = useState(false);
  const [findingsPage, setFindingsPage] = useState(1);
  const [findingsSeverity, setFindingsSeverity] = useState<"all" | SecuritySeverity>("all");
  const [findingsSearchInput, setFindingsSearchInput] = useState("");
  const [findingsSearch, setFindingsSearch] = useState("");
  const [findingsLoading, setFindingsLoading] = useState(false);
  const [findingsMoreLoading, setFindingsMoreLoading] = useState(false);
  const [findingsError, setFindingsError] = useState<string | null>(null);
  const [findingsRetryKey, setFindingsRetryKey] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setFindingsSearch(findingsSearchInput.trim());
    }, 350);
    return () => window.clearTimeout(timer);
  }, [findingsSearchInput]);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    setFindingsLoading(true);
    setFindingsError(null);

    getProjectSecurityFindings(
      {
        page: 1,
        perPage: 50,
        severity: findingsSeverity === "all" ? undefined : findingsSeverity,
        search: findingsSearch || undefined,
      },
      controller.signal
    )
      .then((result) => {
        if (cancelled) return;
        setProjectFindings(result.findings);
        setFindingsSummary(result.summary);
        setFindingsTotal(result.filtered_total);
        setFindingsHasMore(result.has_more);
        setFindingsPage(result.page);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setFindingsError(
          err instanceof Error ? err.message : "Failed to load project scan findings"
        );
      })
      .finally(() => {
        if (!cancelled) setFindingsLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [refreshKey, findingsSeverity, findingsSearch, findingsRetryKey]);

  async function handleLoadMoreFindings() {
    if (findingsLoading || findingsMoreLoading || !findingsHasMore) return;
    setFindingsMoreLoading(true);
    setFindingsError(null);
    try {
      const nextPage = findingsPage + 1;
      const result = await getProjectSecurityFindings({
        page: nextPage,
        perPage: 50,
        severity: findingsSeverity === "all" ? undefined : findingsSeverity,
        search: findingsSearch || undefined,
      });
      setProjectFindings((current) => [...current, ...result.findings]);
      setFindingsSummary(result.summary);
      setFindingsTotal(result.filtered_total);
      setFindingsHasMore(result.has_more);
      setFindingsPage(result.page);
    } catch (err) {
      setFindingsError(
        err instanceof Error ? err.message : "Failed to load more project scan findings"
      );
    } finally {
      setFindingsMoreLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <section className="border-border bg-card relative overflow-hidden rounded-xl border p-5 sm:p-6">
        <div className="from-primary/12 pointer-events-none absolute inset-0 bg-gradient-to-br via-transparent to-emerald-500/10" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <span className="border-primary/30 bg-primary/10 text-primary inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold">
              <ShieldCheck className="size-3.5" />
              Project-wide security scan
            </span>
            <h2 className="mt-3 text-xl font-semibold tracking-tight sm:text-2xl">
              Scan every repository in the project
            </h2>
            <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed">
              Run real security scans across all repositories in the project. Each scan checks
              for exposed secrets, vulnerable dependencies, dangerous code patterns, and
              suspicious executable or script files that could harm the project or a user&apos;s
              device if downloaded or run. Repository code is never downloaded for execution and
              discovered secrets are never displayed.
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-stretch gap-2 sm:flex-row lg:flex-col">
            <button
              type="button"
              onClick={onStartAll}
              disabled={startingAll || loading || !overview || isActive}
              className="bg-primary text-primary-foreground hover:bg-primary-hover focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-60"
            >
              {startingAll || isActive ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ShieldCheck className="size-4" />
              )}
              {startingAll
                ? "Starting scan..."
                : isActive
                  ? "Scanning all repositories..."
                  : "Scan All Repositories"}
            </button>
            <button
              type="button"
              onClick={onRetry}
              disabled={loading}
              className="border-border bg-background text-foreground hover:bg-accent focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium whitespace-nowrap transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
              Refresh status
            </button>
          </div>
        </div>

        {summary && (
          <div className="relative mt-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground font-medium">Scan coverage</span>
              <span className="text-foreground font-semibold tabular-nums">
                {summary.scanned} of {summary.total_repositories} completed · {progress}%
              </span>
            </div>
            <div className="bg-resting mt-2 h-2 overflow-hidden rounded-full">
              <div
                className="bg-primary h-full rounded-full transition-[width] duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            {isActive ? (
              <p className="text-primary mt-2 flex items-center gap-1.5 text-xs font-medium">
                <Loader2 className="size-3.5 animate-spin" />
                {summary.running} running · {summary.queued} queued — results and findings update automatically
              </p>
            ) : summary.scanned > 0 ? (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="size-3.5" />
                Project scan completed — full findings and repository results are shown below.
              </p>
            ) : null}
          </div>
        )}
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/8 p-3 text-sm text-red-700 dark:text-red-300"
        >
          <p className="flex min-w-0 flex-1 items-start gap-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span className="break-words">{error}</span>
          </p>
          <button
            type="button"
            onClick={onRetry}
            disabled={loading}
            className="border-red-500/30 bg-background/70 hover:bg-background focus-ring inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <RefreshCw className="size-3.5" />
            )}
            Try again
          </button>
        </div>
      )}

      {loading && !overview && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-hidden>
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="bg-resting h-20 animate-pulse rounded-xl" />
          ))}
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
          {[
            { label: "Repositories", value: summary.total_repositories },
            {
              label: "Completed",
              value: summary.scanned,
              tone: "text-emerald-600 dark:text-emerald-400",
            },
            {
              label: "In progress",
              value: summary.queued + summary.running,
              tone: "text-primary",
            },
            {
              label: "Not scanned",
              value: summary.unscanned,
            },
            {
              label: "Failed",
              value: summary.failed,
              tone: summary.failed > 0 ? "text-red-600 dark:text-red-400" : undefined,
            },
            {
              label: "Total findings",
              value: summary.total_findings,
              tone: summary.total_findings > 0 ? "text-amber-600 dark:text-amber-400" : undefined,
            },
            { label: "Average score", value: summary.average_score ?? "—" },
          ].map((item) => (
            <div key={item.label} className="border-border bg-card rounded-xl border p-3.5">
              <p className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
                {item.label}
              </p>
              <p className={`mt-1 text-2xl font-bold tabular-nums ${item.tone ?? "text-foreground"}`}>
                {item.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {overview && (
        <section className="border-border bg-card rounded-xl border">
          <div className="border-border/70 flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <ShieldAlert className="size-4 text-primary" />
                Project scan findings
              </h3>
              <p className="text-muted-foreground mt-0.5 text-[11px]">
                Latest completed scan of every repository — {findingsSummary?.total ?? summary?.total_findings ?? 0}{" "}
                total findings
              </p>
            </div>
            {findingsLoading && (
              <span className="text-primary inline-flex items-center gap-1.5 text-[11px] font-medium">
                <Loader2 className="size-3.5 animate-spin" />
                Updating findings…
              </span>
            )}
          </div>

          <div className="border-border/70 flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["all", ...SEVERITY_ORDER] as const).map((severity) => {
                const active = findingsSeverity === severity;
                const count =
                  severity === "all"
                    ? findingsSummary?.total ?? null
                    : findingsSummary?.[severity] ?? null;
                return (
                  <button
                    key={severity}
                    type="button"
                    onClick={() => setFindingsSeverity(severity)}
                    className={`focus-ring inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition-colors ${
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                    }`}
                  >
                    {severity === "all"
                      ? "All"
                      : (SEVERITY_META[severity]?.label ?? severity)}
                    {count !== null && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                          active ? "bg-white/20" : "bg-resting text-foreground"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="relative w-full sm:max-w-xs">
              <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2" />
              <input
                type="search"
                value={findingsSearchInput}
                onChange={(event) => setFindingsSearchInput(event.target.value)}
                placeholder="Search findings, repos, files, packages..."
                aria-label="Search project scan findings"
                className="focus-ring border-border bg-background text-foreground placeholder:text-muted-foreground flex h-8 w-full rounded-md border pr-3 pl-8 text-xs outline-none"
              />
            </div>
          </div>

          {findingsError && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-red-500/20 bg-red-500/8 px-4 py-2.5 text-xs text-red-700 dark:text-red-300 sm:px-5">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="size-3.5 shrink-0" />
                {findingsError}
              </span>
              <button
                type="button"
                onClick={() => {
                  setFindingsError(null);
                  setFindingsRetryKey((key) => key + 1);
                }}
                className="border-red-500/30 bg-background hover:bg-accent inline-flex h-7 items-center gap-1 rounded-md border px-2 font-medium"
              >
                <RefreshCw className="size-3" />
                Retry
              </button>
            </div>
          )}

          {findingsLoading && projectFindings.length === 0 ? (
            <div className="space-y-3 p-4 sm:p-5" aria-hidden>
              <div className="bg-resting h-16 animate-pulse rounded-lg" />
              <div className="bg-resting h-16 animate-pulse rounded-lg" />
              <div className="bg-resting h-16 animate-pulse rounded-lg" />
            </div>
          ) : projectFindings.length === 0 ? (
            <p className="text-muted-foreground px-4 py-8 text-center text-sm">
              {findingsSummary?.total === 0
                ? isActive
                  ? "No findings recorded yet. Completed scan results will appear here automatically."
                  : "No security findings were detected in the latest completed scans."
                : findingsSearch || findingsSeverity !== "all"
                  ? "No findings match the selected filter or search."
                  : "No findings to display yet."}
            </p>
          ) : (
            <ul className="divide-border/70 divide-y">
              {projectFindings.map((finding) => (
                <ProjectFindingItem
                  key={`${finding.security_scan_id}-${finding.id}`}
                  finding={finding}
                  onOpen={onOpenFinding}
                />
              ))}
            </ul>
          )}

          {projectFindings.length > 0 && (
            <div className="border-border/70 flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 sm:px-5">
              <span className="text-muted-foreground text-[11px]">
                Showing {projectFindings.length} of {findingsTotal} matching findings
                {findingsSummary ? ` (${findingsSummary.total} total in project)` : ""}
              </span>
              {findingsHasMore && (
                <button
                  type="button"
                  onClick={() => void handleLoadMoreFindings()}
                  disabled={findingsMoreLoading || findingsLoading}
                  className="border-border bg-background text-foreground hover:bg-accent focus-ring inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors disabled:opacity-60"
                >
                  {findingsMoreLoading && <Loader2 className="size-3.5 animate-spin" />}
                  {findingsMoreLoading ? "Loading..." : "Load more findings"}
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {overview && overview.recent_scans.length > 0 && (
        <section className="border-border bg-card rounded-xl border">
          <div className="border-border/70 flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <History className="size-4 text-primary" />
              Recent scan history
            </h3>
            <span className="text-muted-foreground text-[11px]">
              When scans were run and what they found — click a row to view the full report
            </span>
          </div>
          <ul className="divide-border/70 divide-y">
            {overview.recent_scans.map((scan) => {
              const overall = (scan.overall_status ?? "warning") as SecurityOverallStatus;
              const meta = STATUS_META[overall];
              const triggerLabel =
                scan.trigger_type === "bulk"
                  ? "Scan all"
                  : scan.trigger_type === "rescan"
                    ? "Scan Again"
                    : "Manual scan";

              let badgeClasses = "border-primary/30 bg-primary/10 text-primary";
              let badgeText = "Queued";
              let badgeIcon: React.ReactNode = <Loader2 className="size-3 animate-spin" />;

              if (scan.status === "running") {
                badgeText = "Scanning…";
              } else if (scan.status === "failed") {
                badgeClasses =
                  "border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300";
                badgeText = "Failed";
                badgeIcon = <AlertTriangle className="size-3" />;
              } else if (scan.status === "completed") {
                badgeClasses = meta.badge;
                badgeText = `${meta.label} · ${scan.score ?? "—"}/100`;
                badgeIcon =
                  overall === "secure" ? (
                    <ShieldCheck className="size-3" />
                  ) : overall === "critical" ? (
                    <ShieldAlert className="size-3" />
                  ) : (
                    <AlertTriangle className="size-3" />
                  );
              }

              return (
                <li key={scan.id}>
                  <button
                    type="button"
                    onClick={() => onOpenScan(scan)}
                    className="focus-ring hover:bg-accent/60 flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors sm:px-5"
                  >
                    <span className="min-w-0">
                      <span className="text-foreground flex flex-wrap items-center gap-2 text-sm font-medium">
                        <span className="truncate">{scan.repository_full_name}</span>
                        <span className="text-muted-foreground text-[11px] font-normal">
                          Scan #{scan.id} · {triggerLabel}
                        </span>
                      </span>
                      <span className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3" />
                          {formatDateTime(scan.scanned_at ?? scan.created_at)}
                        </span>
                        {scan.status === "completed" && (
                          <span>
                            {scan.total_findings} finding
                            {scan.total_findings === 1 ? "" : "s"}
                          </span>
                        )}
                        <span>
                          {scan.requested_by
                            ? `by ${scan.requested_by.name}`
                            : "Public / automatic"}
                        </span>
                        {scan.status === "failed" && scan.error_message && (
                          <span className="text-red-600 dark:text-red-400">
                            {scan.error_message}
                          </span>
                        )}
                      </span>
                    </span>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${badgeClasses}`}
                    >
                      {badgeIcon}
                      {badgeText}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {overview && (
        <section className="border-border bg-card rounded-xl border">
          <div className="border-border/70 flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
            <h3 className="text-sm font-semibold">
              All repositories ({overview.repositories.length})
            </h3>
            <span className="text-muted-foreground text-[11px]">
              Click a repository to view its latest security report
            </span>
          </div>
          {overview.repositories.length === 0 ? (
            <p className="text-muted-foreground px-4 py-8 text-center text-sm">
              No repositories are available to scan yet.
            </p>
          ) : (
            <ul className="divide-border/70 divide-y">
              {overview.repositories.map((repository) => {
                const scan = repository.scan;
                let badgeClasses =
                  "border-border bg-resting text-muted-foreground";
                let badgeText = "Not scanned";
                let badgeIcon: React.ReactNode = <Clock className="size-3" />;

                if (scan) {
                  if (scan.status === "queued") {
                    badgeClasses =
                      "border-primary/30 bg-primary/10 text-primary";
                    badgeText = "Queued";
                    badgeIcon = <Loader2 className="size-3 animate-spin" />;
                  } else if (scan.status === "running") {
                    badgeClasses =
                      "border-primary/30 bg-primary/10 text-primary";
                    badgeText = "Scanning…";
                    badgeIcon = <Loader2 className="size-3 animate-spin" />;
                  } else if (scan.status === "failed") {
                    badgeClasses =
                      "border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300";
                    badgeText = "Failed";
                    badgeIcon = <AlertTriangle className="size-3" />;
                  } else {
                    const overall = (scan.overall_status ??
                      "warning") as SecurityOverallStatus;
                    const meta = STATUS_META[overall];
                    badgeClasses = meta.badge;
                    badgeText = `${meta.label} · ${scan.score ?? "—"}/100`;
                    badgeIcon =
                      overall === "secure" ? (
                        <ShieldCheck className="size-3" />
                      ) : overall === "critical" ? (
                        <ShieldAlert className="size-3" />
                      ) : (
                        <AlertTriangle className="size-3" />
                      );
                  }
                }

                return (
                  <li key={`${repository.id}-${repository.full_name}`}>
                    <button
                      type="button"
                      onClick={() => onOpenRepository(repository)}
                      className="focus-ring hover:bg-accent/60 flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors sm:px-5"
                    >
                      <span className="min-w-0">
                        <span className="text-foreground block truncate text-sm font-medium">
                          {repository.full_name}
                        </span>
                        <span className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                          {repository.language && <span>{repository.language}</span>}
                          <span>★ {repository.stars.toLocaleString()}</span>
                          {scan?.status === "completed" && (
                            <span>
                              {scan.total_findings} finding
                              {scan.total_findings === 1 ? "" : "s"} ({scan.counts.critical}C /{" "}
                              {scan.counts.high}H / {scan.counts.medium}M / {scan.counts.low}L) ·{" "}
                              {formatDateTime(scan.scanned_at ?? scan.created_at)}
                            </span>
                          )}
                          {scan?.status === "failed" && (
                            <span className="text-red-600 dark:text-red-400">
                              {scan.error_message || "Scan failed"}
                            </span>
                          )}
                        </span>
                      </span>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${badgeClasses}`}
                      >
                        {badgeIcon}
                        {badgeText}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      <div className="border-border bg-resting/50 text-muted-foreground flex items-start gap-2 rounded-lg border p-3 text-xs leading-relaxed">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        <span>
          Need a single repository? Enter <code className="font-mono">owner/repo</code> or a
          Trendshift repository ID in the search box above to scan just that repository.
        </span>
      </div>
    </div>
  );
}

export function SecurityScannerModal() {
  const { scannerTarget, closeScanner } = useAppState();
  const isOpen = scannerTarget !== null;

  const [repoInput, setRepoInput] = useState("");
  const [activeRepoId, setActiveRepoId] = useState<string | null>(null);
  const [data, setData] = useState<RepositorySecurityScanPayload | null>(null);
  const [viewingScan, setViewingScan] = useState<SecurityScanReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadingHistoryId, setLoadingHistoryId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<"all" | SecuritySeverity>("all");
  const [confidenceFilter, setConfidenceFilter] = useState<"all" | SecurityConfidence>("all");
  const [overview, setOverview] = useState<SecurityScanOverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [overviewRefreshKey, setOverviewRefreshKey] = useState(0);
  const [startingAll, setStartingAll] = useState(false);

  const activeRepoRef = useRef<string | null>(null);
  const requestSeqRef = useRef(0);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const startScan = useCallback(async (repoId: string) => {
    setSubmitting(true);
    setError(null);
    setNotice(null);
    setViewingScan(null);
    try {
      const response = await startRepositorySecurityScan(repoId);
      if (activeRepoRef.current !== repoId) return;
      setData((previous) => {
        if (previous) {
          return { ...previous, latest: response.scan };
        }
        const fullName = response.scan.repository_full_name;
        return {
          repository: {
            id: repoId,
            full_name: fullName,
            github_url: fullName ? `https://github.com/${fullName}` : null,
          },
          latest: response.scan,
          history: [],
        };
      });
      setNotice(
        response.message ??
          (response.started
            ? "Security scan queued. This can take up to a minute; the report updates automatically."
            : "A security scan is already in progress for this repository.")
      );
    } catch (err) {
      if (activeRepoRef.current === repoId) {
        setError(err instanceof Error ? err.message : "Failed to start security scan");
      }
    } finally {
      if (activeRepoRef.current === repoId) {
        setSubmitting(false);
      }
    }
  }, []);

  const loadLatest = useCallback(
    async (
      repoId: string,
      options?: { allowAutoStart?: boolean; forceStart?: boolean; silent?: boolean }
    ): Promise<RepositorySecurityScanPayload | null> => {
      if (!options?.silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const payload = await getRepositorySecurityScan(repoId);
        if (activeRepoRef.current !== repoId) return null;
        setData(payload);
        if (!options?.silent) {
          setViewingScan(null);
        }
        if (
          options?.silent &&
          payload.latest &&
          (payload.latest.status === "completed" || payload.latest.status === "failed")
        ) {
          setNotice(null);
        }
        if ((options?.allowAutoStart && !payload.latest) || options?.forceStart) {
          await startScan(repoId);
        }
        return payload;
      } catch (err) {
        if (activeRepoRef.current !== repoId) return null;
        if (!(err instanceof DOMException && err.name === "AbortError")) {
          setError(err instanceof Error ? err.message : "Failed to load security scan");
        }
        return null;
      } finally {
        if (activeRepoRef.current === repoId) {
          setLoading(false);
        }
      }
    },
    [startScan]
  );

  useEffect(() => {
    if (!isOpen) {
      requestSeqRef.current++;
      activeRepoRef.current = null;
      return;
    }

    const targetId =
      scannerTarget?.id ??
      (scannerTarget?.fullName ? normalizeRepositoryInput(scannerTarget.fullName) : "");
    requestSeqRef.current++;
    setSeverityFilter("all");
    setConfidenceFilter("all");
    setError(null);
    setNotice(null);
    setViewingScan(null);
    setLoadingHistoryId(null);
    setSubmitting(false);

    if (!targetId) {
      activeRepoRef.current = null;
      setActiveRepoId(null);
      setRepoInput("");
      setData(null);
      setLoading(false);
      return;
    }

    activeRepoRef.current = targetId;
    setActiveRepoId(targetId);
    setRepoInput(scannerTarget?.fullName ?? targetId);
    setData(null);
    void loadLatest(targetId, {
      allowAutoStart: true,
      forceStart: Boolean(scannerTarget?.startNew),
    });

    return () => {
      requestSeqRef.current++;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, scannerTarget, loadLatest]);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus({ preventScroll: true });
    }, 0);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeScanner();
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [isOpen, closeScanner]);

  const latest = data?.latest ?? null;
  const isActiveScan = latest?.status === "queued" || latest?.status === "running";

  useEffect(() => {
    if (!isOpen || !activeRepoId || !isActiveScan) return;
    const timer = window.setTimeout(() => {
      void loadLatest(activeRepoId, { silent: true });
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [isOpen, activeRepoId, isActiveScan, submitting, data?.latest, loadLatest]);

  const overviewIsActive = Boolean(
    overview && (overview.summary.queued > 0 || overview.summary.running > 0)
  );

  useEffect(() => {
    if (!isOpen || activeRepoId) return;
    let cancelled = false;
    const controller = new AbortController();

    async function loadOverview(showLoading: boolean) {
      if (showLoading) setOverviewLoading(true);
      setOverviewError(null);
      try {
        const result = await getSecurityScanOverview(controller.signal);
        if (cancelled) return;
        setOverview(result);
        setOverviewError(null);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setOverviewError(
          err instanceof Error ? err.message : "Failed to load security scan overview"
        );
      } finally {
        if (!cancelled && showLoading) setOverviewLoading(false);
      }
    }

    void loadOverview(overview === null);

    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, activeRepoId, overviewRefreshKey]);

  useEffect(() => {
    if (!isOpen || activeRepoId || !overviewIsActive) return;
    const timer = window.setTimeout(() => {
      setOverviewRefreshKey((key) => key + 1);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [isOpen, activeRepoId, overviewIsActive, overviewRefreshKey]);

  const report = viewingScan ?? (latest?.status === "completed" ? latest : null);
  const history = data?.history ?? [];
  const findings = report?.findings ?? [];

  const filteredFindings = useMemo(
    () =>
      findings.filter(
        (finding) =>
          (severityFilter === "all" || finding.severity === severityFilter) &&
          (confidenceFilter === "all" || finding.confidence === confidenceFilter)
      ),
    [findings, severityFilter, confidenceFilter]
  );

  const currentFullName = data?.repository.full_name ?? scannerTarget?.fullName ?? "";
  const normalizedInput = normalizeRepositoryInput(repoInput);
  const sameAsActive =
    Boolean(activeRepoId) &&
    (normalizedInput === normalizeRepositoryInput(currentFullName) ||
      normalizedInput === activeRepoId);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let normalized = normalizeRepositoryInput(repoInput);
    if (activeRepoId && currentFullName && normalized === normalizeRepositoryInput(currentFullName)) {
      normalized = activeRepoId;
    }
    if (!normalized || !isValidRepositoryTarget(normalized)) {
      setError("Enter a GitHub repository as owner/repo or a Trendshift repository ID.");
      return;
    }
    requestSeqRef.current++;
    setError(null);
    setNotice(null);
    setViewingScan(null);
    setSeverityFilter("all");
    setConfidenceFilter("all");
    setLoadingHistoryId(null);
    if (normalized !== activeRepoId) {
      activeRepoRef.current = normalized;
      setActiveRepoId(normalized);
      setData(null);
    }
    await startScan(normalized);
  }

  async function handleViewHistory(scan: SecurityScanReport) {
    if (latest?.status === "completed" && scan.id === latest.id) {
      setViewingScan(null);
      return;
    }
    setLoadingHistoryId(scan.id);
    setError(null);
    try {
      const response = await getSecurityScan(scan.id);
      if (activeRepoRef.current === activeRepoId) {
        setViewingScan(response.scan);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load the previous security report");
    } finally {
      setLoadingHistoryId(null);
    }
  }

  async function handleStartAll() {
    setStartingAll(true);
    setOverviewError(null);
    setError(null);
    try {
      const result = await startAllRepositorySecurityScans();
      setNotice(result.message);
      setOverviewRefreshKey((key) => key + 1);
    } catch (err) {
      setOverviewError(
        err instanceof Error ? err.message : "Failed to start scanning all repositories"
      );
    } finally {
      setStartingAll(false);
    }
  }

  function handleOpenOverviewRepository(repository: SecurityScanOverviewRepository) {
    const targetId = repository.id;
    requestSeqRef.current++;
    activeRepoRef.current = targetId;
    setActiveRepoId(targetId);
    setRepoInput(repository.full_name || targetId);
    setData(null);
    setError(null);
    setNotice(null);
    setViewingScan(null);
    setSeverityFilter("all");
    setConfidenceFilter("all");
    setLoadingHistoryId(null);
    void loadLatest(targetId);
  }

  function handleOpenOverviewFinding(finding: SecurityScanProjectFinding) {
    void handleOpenOverviewScan({
      id: finding.security_scan_id,
      repository_id: finding.repository_id,
      repository_full_name: finding.repository_full_name,
      status: "completed",
      score: null,
      overall_status: null,
      total_findings: 0,
      scanned_at: finding.scanned_at,
      started_at: null,
      created_at: null,
      trigger_type: "bulk",
      error_message: null,
      requested_by: null,
    });
  }

  async function handleOpenOverviewScan(item: SecurityScanOverviewHistoryItem) {
    const targetId = item.repository_id;
    requestSeqRef.current++;
    activeRepoRef.current = targetId;
    setActiveRepoId(targetId);
    setRepoInput(item.repository_full_name || targetId);
    setData(null);
    setError(null);
    setNotice(null);
    setViewingScan(null);
    setSeverityFilter("all");
    setConfidenceFilter("all");
    setLoadingHistoryId(null);

    const payload = await loadLatest(targetId);
    if (activeRepoRef.current !== targetId) return;

    if (payload?.latest?.id === item.id && payload.latest.status === "completed") {
      setViewingScan(null);
      return;
    }

    if (item.status === "completed") {
      setLoadingHistoryId(item.id);
      try {
        const response = await getSecurityScan(item.id);
        if (activeRepoRef.current === targetId) {
          setViewingScan(response.scan);
        }
      } catch (err) {
        if (activeRepoRef.current === targetId) {
          setError(
            err instanceof Error ? err.message : "Failed to load the previous security report"
          );
        }
      } finally {
        setLoadingHistoryId(null);
      }
    }
  }

  if (!isOpen) return null;

  const reportStatus = (report?.overall_status ?? "warning") as SecurityOverallStatus;
  const reportMeta = STATUS_META[reportStatus];
  const displayName =
    report?.repository_full_name ??
    data?.repository.full_name ??
    scannerTarget?.fullName ??
    (activeRepoId ?? "Repository");

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-1.5 sm:p-4 md:p-6">
      <div
        aria-hidden
        className="bg-scrim/75 animate-fade-in-fast absolute inset-0 backdrop-blur-sm"
        onClick={closeScanner}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Repository Security Scanner"
        tabIndex={-1}
        className="bg-field shadow-overlay animate-modal-in border-border relative flex h-[96dvh] max-h-[96dvh] w-[calc(100vw-0.5rem)] flex-col overflow-hidden rounded-xl border outline-none sm:h-[92vh] sm:max-h-[92vh] sm:w-[94vw] md:w-[92vw] md:max-w-[1520px]"
      >
        <header className="bg-field/95 border-border/70 relative z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b px-3 backdrop-blur sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="from-primary to-primary/70 flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-sm">
              <ShieldCheck className="size-4.5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-foreground truncate text-sm font-semibold">
                Repository Security Scanner
              </h2>
              <p className="text-muted-foreground hidden truncate text-[11px] sm:block">
                Real GitHub + OSV.dev data · static analysis only · code is never executed
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-muted-foreground hidden font-mono text-[11px] sm:inline">ESC</span>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeScanner}
              aria-label="Close security scanner"
              className="focus-ring text-muted-foreground hover:bg-accent hover:text-foreground inline-flex size-8 items-center justify-center rounded-md transition-colors outline-none"
            >
              <X className="size-4" />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto max-w-[1400px] space-y-4 px-3 py-4 sm:px-5 sm:py-5">
            <form
              onSubmit={handleSubmit}
              className="border-border bg-card flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center"
            >
              <div className="relative min-w-0 flex-1">
                <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                <input
                  type="text"
                  value={repoInput}
                  onChange={(event) => setRepoInput(event.target.value)}
                  placeholder="owner/repo or Trendshift repository ID"
                  aria-label="Repository to scan"
                  spellCheck={false}
                  autoComplete="off"
                  className="focus-ring border-border bg-background text-foreground placeholder:text-muted-foreground flex h-10 w-full rounded-md border pr-3 pl-9 text-sm outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting || loading}
                className="bg-primary text-primary-foreground hover:bg-primary-hover focus-ring inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <ShieldCheck className="size-4" />
                )}
                {submitting
                  ? "Starting scan..."
                  : sameAsActive && latest?.status === "completed"
                    ? "Scan Again"
                    : "Scan repository"}
              </button>
            </form>

            {error && (
              <div
                role="alert"
                className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/8 p-3 text-sm text-red-700 dark:text-red-300"
              >
                <p className="flex min-w-0 flex-1 items-start gap-2">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                  <span className="break-words">{error}</span>
                </p>
                {activeRepoId && (
                  <button
                    type="button"
                    onClick={() => void loadLatest(activeRepoId)}
                    disabled={loading}
                    className="border-red-500/30 bg-background/70 hover:bg-background focus-ring inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors disabled:opacity-60"
                  >
                    {loading ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="size-3.5" />
                    )}
                    Try again
                  </button>
                )}
              </div>
            )}

            {notice && (
              <div className="border-primary/25 bg-primary/8 text-primary flex items-start gap-2 rounded-lg border p-3 text-xs leading-relaxed">
                <Info className="mt-0.5 size-3.5 shrink-0" />
                <span>{notice}</span>
              </div>
            )}

            {!activeRepoId && (
              <GlobalScanOverview
                overview={overview}
                loading={overviewLoading}
                error={overviewError}
                startingAll={startingAll}
                onRetry={() => setOverviewRefreshKey((key) => key + 1)}
                onStartAll={() => void handleStartAll()}
                onOpenRepository={handleOpenOverviewRepository}
                onOpenScan={(scan) => void handleOpenOverviewScan(scan)}
                onOpenFinding={handleOpenOverviewFinding}
                refreshKey={overviewRefreshKey}
              />
            )}

            {activeRepoId && loading && !data && (
              <div className="space-y-4" role="status" aria-live="polite">
                <span className="sr-only">Loading security scan</span>
                <div className="border-border bg-card animate-pulse rounded-xl border p-5">
                  <div className="flex items-center gap-4">
                    <div className="bg-resting size-28 shrink-0 rounded-full" />
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="bg-resting h-5 w-36 rounded" />
                      <div className="bg-resting h-4 w-56 max-w-full rounded" />
                      <div className="bg-resting h-3 w-72 max-w-full rounded" />
                    </div>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="bg-resting h-28 animate-pulse rounded-xl" />
                  <div className="bg-resting h-28 animate-pulse rounded-xl" />
                </div>
              </div>
            )}

            {activeRepoId && !data && !loading && !error && (
              <div className="border-border bg-card flex flex-col items-center justify-center gap-2 rounded-xl border px-4 py-14 text-center">
                <Loader2 className="text-primary size-6 animate-spin" />
                <p className="text-sm font-medium">Preparing scanner…</p>
              </div>
            )}

            {activeRepoId && (submitting || isActiveScan) && (
              <div
                role="status"
                aria-live="polite"
                className="border-primary/25 bg-card rounded-xl border p-5 sm:p-6"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <span className="bg-primary/10 text-primary inline-flex size-12 shrink-0 items-center justify-center rounded-xl">
                    <Loader2 className="size-6 animate-spin" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-foreground text-sm font-semibold sm:text-base">
                      {latest?.status === "running"
                        ? "Security scan in progress"
                        : "Security scan queued"}
                    </p>
                    <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
                      Fetching the repository tree from GitHub, scanning selected files for
                      secrets and dangerous patterns, and querying OSV.dev advisories for pinned
                      dependencies. Large repositories can take up to a minute.
                    </p>
                    <p className="text-muted-foreground mt-2 font-mono text-xs break-all">
                      {displayName} · {latest?.trigger_type === "rescan" || latest?.previous_scan_id ? "Scan Again" : "First scan"}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeRepoId && latest?.status === "failed" && !report && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/30 bg-red-500/8 p-5 sm:p-6"
              >
                <div className="flex items-start gap-3">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-red-500/15 text-red-600 dark:text-red-400">
                    <AlertTriangle className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                      Security scan failed
                    </p>
                    <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
                      {latest.error_message ||
                        "The scan could not be completed. No fake or partial results were saved."}
                    </p>
                    <p className="text-muted-foreground mt-1 text-xs">
                      Scan #{latest.id} · {formatDateTime(latest.scanned_at ?? latest.created_at)}
                    </p>
                    <button
                      type="button"
                      onClick={() => activeRepoId && void startScan(activeRepoId)}
                      disabled={submitting}
                      className="bg-primary text-primary-foreground hover:bg-primary-hover focus-ring mt-3 inline-flex h-9 items-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors disabled:opacity-60"
                    >
                      {submitting ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <RefreshCw className="size-4" />
                      )}
                      Scan Again
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeRepoId && !latest && !submitting && !loading && data && (
              <div className="border-border bg-card flex flex-col items-center justify-center gap-3 rounded-xl border px-4 py-12 text-center">
                <span className="bg-primary/10 text-primary inline-flex size-12 items-center justify-center rounded-xl">
                  <ShieldQuestion className="size-6" />
                </span>
                <div>
                  <p className="text-sm font-semibold">No security scan saved yet</p>
                  <p className="text-muted-foreground mx-auto mt-1 max-w-lg text-sm leading-relaxed">
                    Run the first scan for {displayName}. Once completed, the report is saved and
                    will load automatically next time without rescanning.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => activeRepoId && void startScan(activeRepoId)}
                  disabled={submitting}
                  className="bg-primary text-primary-foreground hover:bg-primary-hover focus-ring inline-flex h-9 items-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors disabled:opacity-60"
                >
                  <ShieldCheck className="size-4" />
                  Run security scan
                </button>
              </div>
            )}

            {report && (
              <div className="space-y-4">
                {viewingScan && (
                  <div className="border-primary/30 bg-primary/8 flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-xs">
                    <p className="text-primary flex items-center gap-2 font-medium">
                      <History className="size-4" />
                      Viewing historical report #{report.id} from {formatDateTime(report.scanned_at)}
                    </p>
                    <button
                      type="button"
                      onClick={() => setViewingScan(null)}
                      className="border-primary/30 bg-background hover:bg-accent focus-ring inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-xs font-medium"
                    >
                      <ChevronLeft className="size-3.5" />
                      Back to latest
                    </button>
                  </div>
                )}

                <section className="grid gap-3 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
                  <div className="border-border bg-card flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:p-5">
                    <ScoreRing score={report.score ?? 0} status={reportStatus} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${reportMeta.badge}`}
                        >
                          {reportStatus === "secure" ? (
                            <ShieldCheck className="size-3.5" />
                          ) : reportStatus === "critical" ? (
                            <ShieldAlert className="size-3.5" />
                          ) : (
                            <AlertTriangle className="size-3.5" />
                          )}
                          {reportMeta.label}
                        </span>
                        <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
                          <Clock className="size-3.5" />
                          {formatDateTime(report.scanned_at)}
                        </span>
                      </div>
                      <h3 className="mt-3 text-lg font-semibold break-words">
                        {report.repository_full_name}
                      </h3>
                      <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                        {reportMeta.description}
                      </p>
                      <div className="text-muted-foreground mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                        <span>Scan #{report.id}</span>
                        <span>Duration {formatDuration(report.duration_ms)}</span>
                        <span>{report.files_scanned} files scanned</span>
                        <span>{report.dependencies_checked} dependencies checked</span>
                        <span>
                          Initiated by{" "}
                          {report.requested_by
                            ? `${report.requested_by.name}${report.requested_by.is_admin ? " (admin)" : ""}`
                            : "Public / automatic"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="border-border bg-card rounded-xl border p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold">Findings breakdown</h3>
                      <span className="text-muted-foreground text-xs">
                        {report.total_findings} total
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 xl:grid-cols-4">
                      {SEVERITY_ORDER.map((severity) => (
                        <div
                          key={severity}
                          className={`rounded-lg border p-2.5 ${SEVERITY_META[severity].cell}`}
                        >
                          <p className="text-muted-foreground text-[10px] font-semibold tracking-wide uppercase">
                            {SEVERITY_META[severity].label}
                          </p>
                          <p className="mt-1 text-xl font-bold tabular-nums">
                            {report.counts[severity]}
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="text-muted-foreground mt-3 space-y-1 text-[11px] leading-relaxed">
                      <p>
                        <span className="font-semibold text-sky-600 dark:text-sky-400">
                          Confirmed vulnerability
                        </span>{" "}
                        = verified advisory match from OSV.dev.
                      </p>
                      <p>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Potential risk
                        </span>{" "}
                        = static pattern finding; review context before acting.
                      </p>
                    </div>
                  </div>
                </section>

                {report.difference && <DifferenceCard difference={report.difference} />}

                {report.metadata &&
                  ((report.metadata.osv_failed_queries as number | undefined) ?? 0) > 0 && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/8 p-3 text-xs text-amber-800 dark:text-amber-300">
                      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                      <span>
                        {String(report.metadata.osv_failed_queries)} dependency advisory{" "}
                        {Number(report.metadata.osv_failed_queries) === 1 ? "query" : "queries"}{" "}
                        failed during this scan, so dependency results may be incomplete. Run Scan
                        Again later.
                      </span>
                    </div>
                  )}

                <section>
                  <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold">Detailed findings</h3>
                      <p className="text-muted-foreground mt-0.5 text-xs">
                        {filteredFindings.length} of {findings.length} findings shown
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="border-border bg-background flex items-center gap-1 rounded-md border p-1">
                        {(["all", "confirmed", "potential"] as const).map((confidence) => (
                          <button
                            key={confidence}
                            type="button"
                            onClick={() => setConfidenceFilter(confidence)}
                            aria-pressed={confidenceFilter === confidence}
                            className={`focus-ring rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                              confidenceFilter === confidence
                                ? "bg-primary text-primary-foreground"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {confidence === "all"
                              ? "All"
                              : confidence === "confirmed"
                                ? "Confirmed"
                                : "Potential"}
                          </button>
                        ))}
                      </div>
                      <select
                        aria-label="Filter findings by severity"
                        value={severityFilter}
                        onChange={(event) =>
                          setSeverityFilter(event.target.value as "all" | SecuritySeverity)
                        }
                        className="focus-ring border-border bg-background text-foreground h-8 rounded-md border px-2 text-xs outline-none"
                      >
                        <option value="all">All severities</option>
                        {SEVERITY_ORDER.map((severity) => (
                          <option key={severity} value={severity}>
                            {SEVERITY_META[severity].label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {findings.length === 0 ? (
                    <div className="border-border bg-card flex flex-col items-center justify-center gap-2 rounded-xl border px-4 py-10 text-center">
                      <span className="inline-flex size-11 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="size-5" />
                      </span>
                      <p className="text-sm font-semibold">No security findings detected</p>
                      <p className="text-muted-foreground max-w-xl text-xs leading-relaxed">
                        No exposed secrets, vulnerable dependencies, dangerous patterns, or
                        suspicious files were found in the scanned files and pinned dependencies.
                        This scan is limited to the files and manifests selected within scanner
                        limits.
                      </p>
                    </div>
                  ) : filteredFindings.length === 0 ? (
                    <div className="border-border bg-card rounded-xl border px-4 py-8 text-center text-sm text-muted-foreground">
                      No findings match the selected filters.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredFindings.map((finding) => (
                        <FindingCard key={finding.fingerprint} finding={finding} />
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {history.length > 0 && (
              <section className="border-border bg-card rounded-xl border p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <History className="size-4 text-primary" />
                    Scan history
                  </h3>
                  <span className="text-muted-foreground text-[11px]">
                    Complete previous reports are preserved
                  </span>
                </div>
                <ul className="mt-3 divide-y divide-border/70">
                  {history.map((scan) => {
                    const isViewing = viewingScan
                      ? viewingScan.id === scan.id
                      : latest?.status === "completed" && latest.id === scan.id;
                    const scanStatus = STATUS_META[(scan.overall_status ?? "warning") as SecurityOverallStatus];
                    const isLoadingThis = loadingHistoryId === scan.id;
                    return (
                      <li
                        key={scan.id}
                        className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-2 text-xs font-medium">
                            <span className={`inline-flex items-center gap-1 ${scanStatus.color}`}>
                              <span
                                className="size-1.5 rounded-full"
                                style={{ backgroundColor: scanStatus.hex }}
                              />
                              {scanStatus.label}
                            </span>
                            <span className="text-foreground">
                              Score {scan.score ?? "—"}/100
                            </span>
                            <span className="text-muted-foreground">
                              {formatDateTime(scan.scanned_at)}
                            </span>
                            {latest?.status === "completed" && latest.id === scan.id && (
                              <span className="bg-primary/10 text-primary rounded-sm px-1.5 py-0.5 text-[10px] font-semibold">
                                Latest
                              </span>
                            )}
                            {scan.previous_scan_id && (
                              <span className="text-muted-foreground">
                                compared to #{scan.previous_scan_id}
                              </span>
                            )}
                          </p>
                          <p className="text-muted-foreground mt-1 text-[11px]">
                            Scan #{scan.id} · {scan.total_findings} findings ({scan.counts.critical}C /{" "}
                            {scan.counts.high}H / {scan.counts.medium}M / {scan.counts.low}L) ·{" "}
                            {formatDuration(scan.duration_ms)} ·{" "}
                            {scan.requested_by ? scan.requested_by.name : "Public / automatic"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleViewHistory(scan)}
                          disabled={isLoadingThis}
                          className="focus-ring border-border bg-background hover:bg-accent inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors disabled:opacity-60"
                        >
                          {isLoadingThis && <Loader2 className="size-3.5 animate-spin" />}
                          {isViewing ? "Viewing" : "View report"}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
