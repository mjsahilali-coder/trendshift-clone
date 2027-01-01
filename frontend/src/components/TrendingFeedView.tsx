import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "@/components/AppLink";
import {
  CalendarDays,
  ChevronDown,
  Flame,
  Languages,
  Plus,
  Star,
} from "lucide-react";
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

const SELECT_CLASS =
  "focus-ring border-border/70 bg-background/75 text-foreground hover:border-primary/40 hover:bg-card h-10 w-full appearance-none rounded-xl border py-2 pr-8 pl-3 text-[13px] font-medium transition-all outline-none backdrop-blur-sm";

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
      const fresh = await getTrendingFeed(data.tier, { topicSlug });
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
    }, 300_000);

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

  const headingWords = heading.trim().split(/\s+/);
  const accentWord = headingWords.length > 1 ? headingWords[headingWords.length - 1] : "";
  const leadHeading =
    headingWords.length > 1 ? headingWords.slice(0, -1).join(" ") : heading;

  return (
    <section className="text-card-foreground border-border/70 overflow-hidden rounded-[1.75rem] border bg-card shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_32px_80px_-56px_hsl(var(--scrim)/0.45)]">
      <div className="hero-mesh relative overflow-hidden border-b border-border/60 px-5 py-6 sm:px-7 sm:py-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-16 size-56 rounded-full bg-primary/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 size-48 rounded-full bg-amber-400/10 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card/75 px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] text-primary uppercase shadow-sm backdrop-blur">
              <Flame className="size-3.5 fill-current" />
              Live feed
              {data.repositories.length > 0 && (
                <span
                  aria-hidden="true"
                  title="Live feed active"
                  className="inline-flex h-3 w-4 shrink-0 items-end justify-center gap-[2px]"
                >
                  <span
                    className="live-eq-bar block h-2.5 w-[2.5px] rounded-full bg-current"
                    style={{ animationDelay: "0s" }}
                  />
                  <span
                    className="live-eq-bar block h-2.5 w-[2.5px] rounded-full bg-current"
                    style={{ animationDelay: "0.18s" }}
                  />
                  <span
                    className="live-eq-bar block h-2.5 w-[2.5px] rounded-full bg-current"
                    style={{ animationDelay: "0.42s" }}
                  />
                </span>
              )}
            </div>
            <h1 className="text-balance text-3xl leading-[1.08] font-bold tracking-[-0.045em] sm:text-4xl lg:text-[2.6rem]">
              {leadHeading}
              {accentWord && (
                <>
                  {" "}
                  <span className="font-display text-primary font-normal tracking-[-0.01em] italic">
                    {accentWord}
                  </span>
                </>
              )}
            </h1>
            <p className="text-muted-foreground mt-3 max-w-xl text-sm leading-6 sm:text-[15px]">
              {subtitle}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="rounded-2xl border border-border/70 bg-card/70 px-4 py-3 shadow-sm backdrop-blur">
              <span className="text-muted-foreground block text-[10px] font-bold tracking-[0.16em] uppercase">
                Tracked now
              </span>
              <span className="mt-0.5 flex items-baseline gap-1.5">
                <span className="font-display text-primary text-3xl leading-none font-normal">
                  {mergedRepos.length}
                </span>
                <span className="text-muted-foreground text-xs font-medium">
                  repositories
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 py-4 sm:px-6 sm:py-5">
        {!hideTierTabs && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <nav
              aria-label="Trending tier"
              className="border-border/70 bg-resting/70 inline-flex items-center gap-1 rounded-2xl border p-1 shadow-inner"
            >
              {TIERS.map((t) => {
                const active = data.tier === t.id;
                return (
                  <Link
                    key={t.id}
                    href={t.href}
                    aria-current={active ? "page" : undefined}
                    className={`focus-ring inline-flex h-9 items-center rounded-xl px-4 text-[13px] font-semibold transition-all outline-none ${
                      active
                        ? "bg-card text-foreground ring-border/60 shadow-[0_4px_14px_-8px_hsl(var(--scrim)/0.4)] ring-1"
                        : "text-muted-foreground hover:bg-card/60 hover:text-foreground"
                    }`}
                  >
                    {t.label}
                  </Link>
                );
              })}
            </nav>
            <span className="text-muted-foreground hidden items-center gap-1.5 text-[11px] font-medium sm:inline-flex">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/60" />
                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
              </span>
              Refreshes automatically
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <div className="relative min-w-0 sm:min-w-[150px] sm:shrink-0">
            <CalendarDays className="text-primary pointer-events-none absolute top-1/2 left-3 z-10 size-3.5 -translate-y-1/2" />
            <select
              aria-label="Time window"
              value={periodFilter}
              onChange={(e) =>
                setPeriodFilter(e.target.value as "today" | "new2026")
              }
              className={`${SELECT_CLASS} pl-9`}
            >
              <option value="today">
                {PERIOD_LABELS[data.tier]} (UTC)
              </option>
              <option value="new2026">Created in 2026</option>
            </select>
            <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
          </div>

          <div className="relative min-w-0 sm:min-w-[150px] sm:shrink-0">
            <Languages className="text-primary pointer-events-none absolute top-1/2 left-3 z-10 size-3.5 -translate-y-1/2" />
            <select
              aria-label="Filter by language"
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className={`${SELECT_CLASS} pl-9`}
            >
              <option value="all">Language</option>
              {data.languages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
            <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
          </div>

          <div className="relative col-span-2 min-w-0 sm:col-span-1 sm:min-w-[128px] sm:shrink-0">
            <Star className="text-primary pointer-events-none absolute top-1/2 left-3 z-10 size-3.5 -translate-y-1/2" />
            <select
              aria-label="Filter by stars"
              value={starFilter}
              onChange={(e) => setStarFilter(e.target.value)}
              className={`${SELECT_CLASS} pl-9`}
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
            <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
          </div>

          {starFilter === "custom" && (
            <div className="col-span-2 flex items-center gap-1.5 sm:col-span-1">
              <input
                type="number"
                min={0}
                placeholder="Min stars"
                aria-label="Minimum stars"
                value={customMinStars}
                onChange={(e) => setCustomMinStars(e.target.value)}
                className="focus-ring border-border/70 bg-background/75 text-foreground placeholder:text-muted-foreground/70 h-10 w-full min-w-0 flex-1 rounded-xl border px-3 text-[13px] tabular-nums outline-none transition-colors focus:border-primary/45 sm:w-24 sm:flex-none"
              />
              <span className="text-muted-foreground text-xs">–</span>
              <input
                type="number"
                min={0}
                placeholder="Max (opt)"
                aria-label="Maximum stars"
                value={customMaxStars}
                onChange={(e) => setCustomMaxStars(e.target.value)}
                className="focus-ring border-border/70 bg-background/75 text-foreground placeholder:text-muted-foreground/70 h-10 w-full min-w-0 flex-1 rounded-xl border px-3 text-[13px] tabular-nums outline-none transition-colors focus:border-primary/45 sm:w-24 sm:flex-none"
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => setSubmitOpen(true)}
            className="btn-primary focus-ring col-span-2 inline-flex h-10 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-[13px] font-semibold outline-none sm:col-span-1 sm:ml-auto sm:w-auto"
          >
            <Plus className="size-4" strokeWidth={2.5} />
            <span>Submit repository</span>
          </button>
        </div>
      </div>

      <div className="border-border/60 bg-resting/25 border-t p-3 sm:p-4">
        {mergedRepos.length === 0 ? (
          <div className="text-muted-foreground rounded-2xl border border-dashed border-border/80 bg-card/50 px-4 py-14 text-center text-sm">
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
              className="text-primary font-semibold underline decoration-primary/40 underline-offset-4 hover:decoration-primary"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {mergedRepos.map((repo) => {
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
            })}
          </div>
        )}
      </div>
    </section>
  );
}
