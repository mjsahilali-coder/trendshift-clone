import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "@/components/AppLink";
import { Plus, TrendingUp } from "lucide-react";
import type { TrendingFeedResponse, TrendingTier } from "@/types/trendshift";
import { getTrendingFeed } from "@/services/api";
import { InlineSponsorCard, RepoCard } from "./RepoCard";
import { useAppState } from "./AppStateProvider";

const TIERS: Array<{ id: TrendingTier; label: string; href: string }> = [
  { id: "daily", label: "Daily", href: "/" },
  { id: "weekly", label: "Weekly", href: "/weekly" },
  { id: "monthly", label: "Monthly", href: "/monthly" },
  { id: "yearly", label: "Yearly", href: "/yearly" },
];

const PERIOD_LABELS: Record<TrendingTier, string> = {
  daily: "Today",
  weekly: "This week",
  monthly: "This month",
  yearly: "This year",
};

export function TrendingFeedView({
  initialData,
  heading = "Live trending repositories",
  subtitle = "Live trending repositories caught as they rise, not after they peak. An alternative to GitHub Trending",
  hideTierTabs = false,
  topicSlug,
}: {
  initialData: TrendingFeedResponse;
  heading?: string;
  subtitle?: string;
  hideTierTabs?: boolean;
  topicSlug?: string;
}) {
  const [data, setData] = useState<TrendingFeedResponse>(initialData);
  const [selectedLanguage, setSelectedLanguage] = useState<string>("all");
  const [starFilter, setStarFilter] = useState<string>("all");
  const [customMinStars, setCustomMinStars] = useState<string>("");
  const [customMaxStars, setCustomMaxStars] = useState<string>("");
  const [periodFilter, setPeriodFilter] = useState<"today" | "new2026">("today");

  const { setSubmitOpen, submittedRepos } = useAppState();

  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  const refreshLive = useCallback(async () => {
    try {
      const fresh = await getTrendingFeed(data.tier, { topicSlug, fresh: true });
      if (fresh.repositories?.length > 0) {
        setData(fresh);
      }
    } catch {
      // keep existing live data if transient network error occurs
    }
  }, [data.tier, topicSlug]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshLive();
      }
    }, 45_000);

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void refreshLive();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [refreshLive]);

  const mergedRepos = useMemo(() => {
    const liveNames = new Set(data.repositories.map((r) => r.fullName));
    const base = [
      ...submittedRepos.filter((r) => !liveNames.has(r.fullName)),
      ...data.repositories,
    ];
    const minStars =
      starFilter === "custom"
        ? customMinStars.trim() !== ""
          ? Number(customMinStars)
          : null
        : starFilter !== "all"
          ? Number(starFilter)
          : null;
    const maxStars =
      starFilter === "custom" && customMaxStars.trim() !== ""
        ? Number(customMaxStars)
        : null;

    return base.filter((repo) => {
      if (
        selectedLanguage !== "all" &&
        (repo.language ?? "").toLowerCase() !== selectedLanguage.toLowerCase()
      ) {
        return false;
      }
      if (minStars !== null && Number.isFinite(minStars) && repo.stars < minStars) {
        return false;
      }
      if (maxStars !== null && Number.isFinite(maxStars) && repo.stars > maxStars) {
        return false;
      }
      if (periodFilter === "new2026" && repo.isNewYear !== 2026) {
        return false;
      }
      return true;
    });
  }, [
    data.repositories,
    submittedRepos,
    selectedLanguage,
    starFilter,
    customMinStars,
    customMaxStars,
    periodFilter,
  ]);

  const hasFilters = selectedLanguage !== "all" || starFilter !== "all";

  return (
    <section className="bg-card text-card-foreground border-border overflow-hidden rounded-lg border">
      <div className="flex items-start justify-between gap-4 p-4">
        <div>
          <h1 className="text-title md:text-headline mb-1.5">
            <span className="inline-flex items-baseline gap-2.5">
              <span>{heading}</span>
              {data.repositories.length > 0 && (
                <span
                  aria-hidden="true"
                  title="Live feed active"
                  className="text-foreground inline-flex h-[22px] w-[24px] shrink-0 items-end justify-center gap-[3px]"
                >
                  <span
                    className="live-eq-bar block h-[14px] w-[3px] rounded-[1px] bg-current"
                    style={{ animationDelay: "0s" }}
                  />
                  <span
                    className="live-eq-bar block h-[14px] w-[3px] rounded-[1px] bg-current"
                    style={{ animationDelay: "0.18s" }}
                  />
                  <span
                    className="live-eq-bar block h-[14px] w-[3px] rounded-[1px] bg-current"
                    style={{ animationDelay: "0.42s" }}
                  />
                </span>
              )}
            </span>
          </h1>
          <p className="text-muted-foreground text-sm">{subtitle}</p>
        </div>
      </div>

      <div className="mb-4 px-4">
        <div className="flex flex-col gap-3">
          {!hideTierTabs && (
            <div className="border-border border-b pb-3">
              <nav aria-label="Trending tier" className="inline-flex items-center gap-2">
                {TIERS.map((t) => {
                  const active = data.tier === t.id;
                  return (
                    <Link
                      key={t.id}
                      href={t.href}
                      aria-current={active ? "page" : undefined}
                      className={`inline-flex h-8 items-center rounded-md px-3 text-sm transition-colors ${
                        active
                          ? "bg-primary/10 text-primary font-medium"
                          : "text-muted-foreground hover:bg-primary/5 hover:text-primary"
                      }`}
                    >
                      {t.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            <select
              aria-label="Time window"
              value={periodFilter}
              onChange={(e) =>
                setPeriodFilter(e.target.value as "today" | "new2026")
              }
              className="focus-ring border-border bg-card text-foreground hover:border-primary/40 hover:bg-accent/60 h-8 rounded-md border px-3 py-2 text-sm font-normal transition-colors outline-none sm:min-w-[150px]"
            >
              <option value="today">
                {PERIOD_LABELS[data.tier]} (UTC)
              </option>
              <option value="new2026">Created in 2026</option>
            </select>

            <select
              aria-label="Filter by language"
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="focus-ring border-border bg-card text-foreground hover:border-primary/40 hover:bg-accent/60 group h-8 min-w-0 flex-1 rounded-md border px-3 py-2 text-sm font-normal transition-colors outline-none sm:w-auto sm:min-w-[150px] sm:flex-none"
            >
              <option value="all">Language</option>
              {data.languages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by stars"
              value={starFilter}
              onChange={(e) => setStarFilter(e.target.value)}
              className="focus-ring border-border bg-card text-foreground hover:border-primary/40 hover:bg-accent/60 h-8 rounded-md border px-3 py-2 text-sm font-normal transition-colors outline-none"
            >
              <option value="all">Stars</option>
              <option value="100">100+</option>
              <option value="500">500+</option>
              <option value="1000">1k+</option>
              <option value="2000">2k+</option>
              <option value="5000">5k+</option>
              <option value="10000">10k+</option>
              <option value="custom">Custom stars...</option>
            </select>

            {starFilter === "custom" && (
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  placeholder="Min stars"
                  aria-label="Minimum stars"
                  value={customMinStars}
                  onChange={(e) => setCustomMinStars(e.target.value)}
                  className="focus-ring border-border bg-background text-foreground h-8 w-24 rounded-md border px-2.5 text-sm tabular-nums outline-none"
                />
                <span className="text-muted-foreground text-xs">–</span>
                <input
                  type="number"
                  min={0}
                  placeholder="Max (opt)"
                  aria-label="Maximum stars"
                  value={customMaxStars}
                  onChange={(e) => setCustomMaxStars(e.target.value)}
                  className="focus-ring border-border bg-background text-foreground h-8 w-24 rounded-md border px-2.5 text-sm tabular-nums outline-none"
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => setSubmitOpen(true)}
              className="focus-ring border-border bg-background text-foreground hover:bg-accent ml-auto inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors max-sm:size-8 max-sm:px-0"
            >
              <Plus className="size-4" />
              <span className="sr-only sm:not-sr-only">Submit repository</span>
            </button>
          </div>
        </div>
      </div>

      <div className="divide-border divide-y">
        {mergedRepos.length === 0 ? (
          <div className="text-muted-foreground px-4 py-12 text-center text-sm">
            No repositories match the selected filters.{" "}
            <button
              type="button"
              onClick={() => {
                setSelectedLanguage("all");
                setStarFilter("all");
                setCustomMinStars("");
                setCustomMaxStars("");
                setPeriodFilter("today");
              }}
              className="text-primary underline"
            >
              Reset filters
            </button>
          </div>
        ) : (
          mergedRepos.map((repo) => {
            const sponsorAfter = data.sponsors.find(
              (s) => s.afterRank === repo.rank
            );
            return (
              <React.Fragment key={`${repo.id}-${repo.fullName}`}>
                <RepoCard repo={repo} showGained={data.tier !== "daily"} />
                {sponsorAfter && !hasFilters && (
                  <InlineSponsorCard sponsor={sponsorAfter} />
                )}
              </React.Fragment>
            );
          })
        )}
      </div>
    </section>
  );
}
