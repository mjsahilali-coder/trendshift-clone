import React from "react";
import { Link } from "@/components/AppLink";
import {
  Bookmark,
  Clock,
  GitFork,
  Heart,
  Loader2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Star,
} from "lucide-react";
import type {
  FeaturedSponsor,
  SecurityScanOverviewScan,
  TrendingRepo,
} from "@/types/trendshift";
import {
  HackerNewsIcon,
  RankMedal,
  RedditIcon,
  XPlatformIcon,
} from "./Icons";
import { useAppState } from "./AppStateProvider";

const SCAN_BADGE_BASE =
  "inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] leading-none font-semibold";

function RepoScanBadge({
  scan,
  loaded,
}: {
  scan: SecurityScanOverviewScan | null;
  loaded: boolean;
}) {
  if (!scan) {
    if (!loaded) {
      return (
        <span
          title="Loading security scan status"
          className={`${SCAN_BADGE_BASE} border-border bg-resting text-muted-foreground`}
        >
          <Loader2 className="size-2.5 animate-spin" />
          Checking scan…
        </span>
      );
    }
    return (
      <span
        title="No security scan has been run for this repository yet"
        className={`${SCAN_BADGE_BASE} border-border bg-resting text-muted-foreground`}
      >
        <Shield className="size-2.5" />
        Not scanned
      </span>
    );
  }

  if (scan.status === "queued") {
    return (
      <span
        title="Security scan is queued"
        className={`${SCAN_BADGE_BASE} border-primary/20 bg-primary/10 text-primary`}
      >
        <Clock className="size-2.5" />
        Scan queued
      </span>
    );
  }

  if (scan.status === "running") {
    return (
      <span
        title="Security scan is running"
        className={`${SCAN_BADGE_BASE} border-primary/20 bg-primary/10 text-primary`}
      >
        <Loader2 className="size-2.5 animate-spin" />
        Scanning…
      </span>
    );
  }

  if (scan.status === "failed") {
    return (
      <span
        title={scan.error_message ?? "Last security scan failed"}
        className={`${SCAN_BADGE_BASE} border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-300`}
      >
        <ShieldAlert className="size-2.5" />
        Scan failed
      </span>
    );
  }

  const scoreLabel = scan.score !== null ? `${scan.score}/100` : null;

  if (scan.overall_status === "secure") {
    return (
      <span
        title={`Security scan score ${scoreLabel ?? "unavailable"} — Secure`}
        className={`${SCAN_BADGE_BASE} border-emerald-500/20 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300`}
      >
        <ShieldCheck className="size-2.5" />
        Secure{scoreLabel ? ` · ${scoreLabel}` : ""}
      </span>
    );
  }

  if (scan.overall_status === "critical") {
    return (
      <span
        title={`Security scan score ${scoreLabel ?? "unavailable"} — Critical`}
        className={`${SCAN_BADGE_BASE} border-red-500/20 bg-red-500/12 text-red-700 dark:text-red-300`}
      >
        <ShieldAlert className="size-2.5" />
        Critical{scoreLabel ? ` · ${scoreLabel}` : ""}
      </span>
    );
  }

  if (scan.overall_status === "warning") {
    return (
      <span
        title={`Security scan score ${scoreLabel ?? "unavailable"} — Warning`}
        className={`${SCAN_BADGE_BASE} border-amber-500/20 bg-amber-500/12 text-amber-700 dark:text-amber-300`}
      >
        <ShieldAlert className="size-2.5" />
        Warning{scoreLabel ? ` · ${scoreLabel}` : ""}
      </span>
    );
  }

  return (
    <span
      title={`Security scan score ${scoreLabel ?? "unavailable"}`}
      className={`${SCAN_BADGE_BASE} border-border bg-resting text-muted-foreground`}
    >
      <ShieldCheck className="size-2.5" />
      {scoreLabel ? `Score ${scoreLabel}` : "Scanned"}
    </span>
  );
}

export function RepoCard({
  repo,
  showRank = true,
  showGained = false,
  featuredCount,
  bottom,
}: {
  repo: TrendingRepo;
  showRank?: boolean;
  showGained?: boolean;
  featuredCount?: number;
  bottom?: React.ReactNode;
}) {
  const {
    likedIds,
    bookmarkedRepos,
    toggleLike,
    toggleBookmark,
    repositoryScans,
    scanOverviewLoaded,
  } = useAppState();
  const isLiked = Boolean(likedIds[repo.id]);
  const isBookmarked = Boolean(bookmarkedRepos[repo.id]);
  const displayLikes = repo.likes + (isLiked ? 1 : 0);
  const displayBookmarks = repo.bookmarks + (isBookmarked ? 1 : 0);
  const repoScan =
    repositoryScans[String(repo.id)] ??
    repositoryScans[repo.fullName.toLowerCase()] ??
    null;

  return (
    <article className="hover:bg-accent group relative flex flex-col gap-1.5 px-4 py-6 transition-colors">
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
          {showRank && repo.rank > 0 && (
            <div className="flex w-6 shrink-0 items-center justify-center text-base">
              <RankMedal rank={repo.rank} />
            </div>
          )}
          <Link
            href={`/repositories/${repo.id}`}
            className="text-foreground group-hover:text-primary after:absolute after:inset-0 after:content-[''] min-w-0 text-base font-medium break-all transition-colors"
          >
            {repo.fullName}
          </Link>
          <RepoScanBadge scan={repoScan} loaded={scanOverviewLoaded} />
        </div>

        <div className="flex shrink-0 flex-col items-end gap-0.5 text-sm">
          <div className="text-muted-foreground flex items-center gap-3 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Star className="size-3.5 fill-current" />
              <span className="text-foreground font-medium">
                {repo.starsFormatted}
              </span>
            </span>
            {repo.forksFormatted && (
              <span className="hidden items-center gap-1 sm:inline-flex">
                <GitFork className="size-3.5" />
                <span>{repo.forksFormatted}</span>
              </span>
            )}
          </div>
          {showGained && repo.gainedLabel && (
            <span className="text-muted-foreground text-xs">
              {repo.gainedLabel}
            </span>
          )}
        </div>
      </div>

      {typeof featuredCount === "number" && (
        <div className="text-muted-foreground text-xs">
          Featured on GitHub Trending{" "}
          <span className="text-primary group relative font-semibold">
            {featuredCount}
          </span>{" "}
          times of all days
        </div>
      )}

      {(repo.isNewYear || repo.mentions.length > 0) && (
        <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          {repo.isNewYear && (
            <span
              role="status"
              aria-label={`Repository created in ${repo.isNewYear}`}
              className="text-primary text-label shrink-0"
            >
              New {repo.isNewYear}
            </span>
          )}

          {repo.mentions.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-muted-foreground text-label shrink-0">
                Mentioned on
              </span>
              <Link
                href={`/repositories/${repo.id}`}
                aria-label={`Mentioned on ${repo.mentions
                  .map((m) => (m.platform === "hn" ? "Hacker News" : m.platform === "x" ? "X" : "Reddit"))
                  .join(", ")}`}
                className="relative z-10 flex items-center gap-1.5 transition-opacity hover:opacity-70"
              >
                {repo.mentions.map((m) => {
                  if (m.platform === "x")
                    return (
                      <XPlatformIcon key="x" className="size-3.5 text-foreground" />
                    );
                  if (m.platform === "hn")
                    return <HackerNewsIcon key="hn" className="size-3.5" />;
                  return <RedditIcon key="reddit" className="size-3.5" />;
                })}
              </Link>
            </div>
          )}
        </div>
      )}

      {repo.description && (
        <p className="text-muted-foreground text-sm leading-5">
          {repo.description}
        </p>
      )}

      <div className="relative z-10 mt-3 flex w-fit flex-wrap items-center gap-x-2 gap-y-2 text-xs">
        <button
          type="button"
          aria-pressed={isLiked}
          onClick={() => toggleLike(repo.id)}
          className={`focus-ring relative z-10 inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium tabular-nums transition-colors outline-none [&_svg]:size-3.5 ${
            isLiked
              ? "border-like/45 bg-like/10 text-like"
              : "border-border bg-background text-muted-foreground hover:border-like/45 hover:bg-like/10 hover:text-like dark:border-border"
          }`}
        >
          <span aria-hidden="true" className="inline-flex">
            <Heart className={isLiked ? "fill-current" : ""} />
          </span>
          <span className="sr-only">
            Like {repo.fullName}, {displayLikes} likes
          </span>
          <span aria-hidden="true" className="min-w-[2ch] text-left">
            {displayLikes}
          </span>
        </button>

        <button
          type="button"
          aria-pressed={isBookmarked}
          onClick={() => toggleBookmark(repo)}
          className={`focus-ring relative z-10 inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium tabular-nums transition-colors outline-none [&_svg]:size-3.5 ${
            isBookmarked
              ? "border-primary/50 bg-primary/10 text-mark-on"
              : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:bg-primary/10 hover:text-mark-on dark:border-border"
          }`}
        >
          <span aria-hidden="true" className="inline-flex">
            <Bookmark className={isBookmarked ? "fill-current" : ""} />
          </span>
          <span className="sr-only">
            Bookmark {repo.fullName}, {displayBookmarks} bookmarks
          </span>
          <span aria-hidden="true" className="min-w-[2ch] text-left">
            {displayBookmarks}
          </span>
        </button>

        {repo.topics.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 md:gap-x-3">
            {repo.topics.map((topic) => (
              <Link
                key={topic.slug}
                href={`/topics/${topic.slug}`}
                className="focus-ring border-primary/15 text-muted-foreground hover:bg-primary/5 hover:text-primary hover:border-primary/25 flex items-center gap-1 rounded-md border px-2 py-1 text-xs transition-colors outline-none"
              >
                <span className="text-primary text-xs font-semibold">#</span>
                {topic.label}
              </Link>
            ))}
          </div>
        )}
      </div>

      {bottom}
    </article>
  );
}

const SPONSOR_LOGOS: Record<string, string> = {
  Busbar: "/sponsors/busbar.png",
  Bifrost: "/sponsors/bifrost.png",
};

export function InlineSponsorCard({ sponsor }: { sponsor: FeaturedSponsor }) {
  const logo = SPONSOR_LOGOS[sponsor.name];
  return (
    <a
      href={sponsor.url}
      target="_blank"
      rel="sponsored noreferrer"
      className="bg-accent group relative flex items-center gap-3 px-4 py-7 transition-colors after:absolute after:inset-0 after:content-[''] sm:gap-4"
    >
      <span className="bg-background ring-border/60 flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg ring-1">
        {logo ? (
          <img
            src={logo}
            alt=""
            width={28}
            height={28}
            className="h-7 w-7 object-contain"
          />
        ) : (
          <span className="text-primary text-sm font-bold">
            {sponsor.logoText}
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="text-foreground text-base font-medium group-hover:text-primary">
            {sponsor.name}
          </span>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            className="text-muted-foreground size-3"
            aria-hidden="true"
          >
            <path d="M7 17 17 7M7 7h10v10" />
          </svg>
          <span className="text-label text-primary ml-auto shrink-0">
            Featured
          </span>
        </span>
        <span className="text-muted-foreground mt-0.5 block text-sm leading-5">
          {sponsor.description}
        </span>
      </span>
    </a>
  );
}
