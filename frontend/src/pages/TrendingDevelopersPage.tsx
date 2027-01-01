import React, { useState } from "react";
import { Link } from "@/components/AppLink";
import {
  CalendarDays,
  ChevronDown,
  GitBranch,
  Languages,
  Users,
} from "lucide-react";
import { Shell } from "@/components/Shell";
import { InlineSponsorCard } from "@/components/RepoCard";
import { PageError, PageLoading } from "@/components/PageStatus";
import { getTrendingDevelopers } from "@/services/api";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentTitle } from "@/lib/useDocumentTitle";
import type { FeaturedSponsor } from "@/types/trendshift";

const INLINE_SPONSOR: FeaturedSponsor = {
  name: "Busbar",
  tagline: "AI control plane",
  description: "Control what AI can do before it acts.",
  url: "https://github.com/GetBusbar/busbar?utm_source=trendshift.io",
  badgeColor: "sky",
  logoText: "B",
};

const SELECT_CLASS =
  "focus-ring border-border/70 bg-background/75 text-foreground hover:border-primary/40 hover:bg-card h-10 w-full appearance-none rounded-xl border py-2 pr-8 pl-9 text-[13px] font-medium transition-all outline-none backdrop-blur-sm";

function DevAvatar({
  username,
  avatarUrl,
}: {
  username: string;
  avatarUrl?: string;
}) {
  const [failed, setFailed] = useState(false);
  const initials =
    username.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "GH";
  return (
    <span className="border-border/70 from-primary/15 to-amber-300/20 text-primary relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-2xl border bg-gradient-to-br text-sm font-bold shadow-sm">
      <span aria-hidden="true">{initials}</span>
      {avatarUrl && !failed && (
        <img
          src={avatarUrl}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </span>
  );
}

export default function TrendingDevelopersPage() {
  useDocumentTitle("GitHub trending developers | Trendshift");

  const { data: developers, error, loading, retry } = useAsyncData(
    (signal) => getTrendingDevelopers(signal),
    []
  );

  return (
    <Shell>
      {developers ? (
        <div className="animate-fade-in border-border/70 bg-card text-card-foreground overflow-hidden rounded-[1.75rem] border shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_32px_80px_-56px_hsl(var(--scrim)/0.45)]">
          <div className="hero-mesh border-border/60 relative overflow-hidden border-b px-5 py-6 sm:px-7 sm:py-8">
            <div
              aria-hidden="true"
              className="bg-primary/10 pointer-events-none absolute -top-24 -right-16 size-56 rounded-full blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 left-1/3 size-48 rounded-full bg-amber-400/10 blur-3xl"
            />
            <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <div className="border-primary/20 bg-card/75 text-primary mb-3.5 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase shadow-sm backdrop-blur">
                  <GitBranch className="size-3.5" />
                  GitHub trending
                </div>
                <h1 className="text-3xl leading-[1.08] font-bold tracking-[-0.045em] text-balance sm:text-4xl">
                  Trending{" "}
                  <span className="font-display text-primary font-normal tracking-[-0.01em] italic">
                    developers
                  </span>
                </h1>
                <p className="text-muted-foreground mt-3 max-w-xl text-sm leading-6 sm:text-[15px]">
                  Developers who have continued to trend on GitHub Trending
                </p>
              </div>
              <div className="border-border/70 bg-card/70 shrink-0 rounded-2xl border px-4 py-3 shadow-sm backdrop-blur">
                <span className="text-muted-foreground block text-[10px] font-bold tracking-[0.16em] uppercase">
                  Tracked now
                </span>
                <span className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="font-display text-primary text-3xl leading-none font-normal">
                    {developers.length}
                  </span>
                  <span className="text-muted-foreground text-xs font-medium">
                    developers
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="px-4 py-4 sm:px-6 sm:py-5">
            <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
              <div className="relative min-w-0 sm:min-w-[160px] sm:shrink-0">
                <CalendarDays className="text-primary pointer-events-none absolute top-1/2 left-3 z-10 size-3.5 -translate-y-1/2" />
                <select
                  aria-label="Time range"
                  defaultValue="all"
                  className={SELECT_CLASS}
                >
                  <option value="all">All days</option>
                  <option value="daily">Today</option>
                  <option value="weekly">This week</option>
                  <option value="monthly">This month</option>
                </select>
                <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
              </div>
              <div className="relative min-w-0 sm:min-w-[160px] sm:shrink-0">
                <Languages className="text-primary pointer-events-none absolute top-1/2 left-3 z-10 size-3.5 -translate-y-1/2" />
                <select
                  aria-label="Language"
                  defaultValue="all"
                  className={SELECT_CLASS}
                >
                  <option value="all">All languages</option>
                  <option value="typescript">TypeScript</option>
                  <option value="python">Python</option>
                  <option value="rust">Rust</option>
                  <option value="go">Go</option>
                </select>
                <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
              </div>
              <div className="relative min-w-0 sm:min-w-[150px] sm:shrink-0">
                <Users className="text-primary pointer-events-none absolute top-1/2 left-3 z-10 size-3.5 -translate-y-1/2" />
                <select
                  aria-label="Developer type"
                  defaultValue="all"
                  className={SELECT_CLASS}
                >
                  <option value="all">All types</option>
                  <option value="user">Users</option>
                  <option value="org">Organizations</option>
                </select>
                <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
              </div>
            </div>
          </div>

          <div className="border-border/60 bg-resting/25 border-t p-3 sm:p-4">
            {developers.length === 0 ? (
              <div className="text-muted-foreground rounded-2xl border border-dashed border-border/80 bg-card/50 px-4 py-14 text-center text-sm">
                No trending developers available right now.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {developers.map((dev, i) => (
                  <React.Fragment
                    key={`${dev.id ?? dev.username}-${dev.rank}-${i}`}
                  >
                    <div className="group border-border/70 bg-card hover:border-primary/30 relative flex items-center gap-3.5 rounded-2xl border p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-28px_hsl(var(--scrim)/0.55)]">
                      <span
                        className={`border-border/70 flex h-8 min-w-8 shrink-0 items-center justify-center rounded-xl border px-1.5 font-mono text-xs font-bold tabular-nums ${
                          i < 3
                            ? "border-amber-500/30 bg-gradient-to-br from-amber-100 via-amber-50 to-orange-100 text-amber-800 dark:from-amber-400/20 dark:via-amber-400/10 dark:to-orange-400/20 dark:text-amber-200"
                            : "bg-resting/70 text-muted-foreground"
                        }`}
                      >
                        {i + 1}
                      </span>
                      <DevAvatar username={dev.username} avatarUrl={dev.avatarUrl} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <Link
                            href={
                              dev.id
                                ? `/developers/${dev.id}`
                                : `/trending/developers`
                            }
                            className="text-foreground group-hover:text-primary after:absolute after:inset-0 after:content-[''] text-[15px] font-semibold tracking-[-0.015em] transition-colors"
                          >
                            {dev.username}
                          </Link>
                          {dev.name && dev.name !== dev.username && (
                            <span className="text-muted-foreground truncate text-xs">
                              {dev.name}
                            </span>
                          )}
                        </div>
                        <p className="text-muted-foreground mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                          Featured on GitHub Trending
                          <span className="bg-primary/10 text-primary inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums">
                            {dev.featuredCount ?? 0}
                          </span>
                          times of all days
                        </p>
                      </div>
                    </div>
                    {i === 3 && <InlineSponsorCard sponsor={INLINE_SPONSOR} />}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : loading ? (
        <PageLoading label="Loading trending developers..." />
      ) : (
        <PageError
          message={error ?? "Failed to load trending developers"}
          onRetry={retry}
        />
      )}
    </Shell>
  );
}
