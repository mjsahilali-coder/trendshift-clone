import React from "react";
import { Link } from "@/components/AppLink";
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

export default function TrendingDevelopersPage() {
  useDocumentTitle("GitHub trending developers | Trendshift");

  const { data: developers, error, loading, retry } = useAsyncData(
    (signal) => getTrendingDevelopers(signal),
    []
  );

  return (
    <Shell>
      {developers ? (
        <div className="bg-card text-card-foreground border-border overflow-hidden rounded-lg border">
          <div>
            <div className="flex items-start justify-between gap-4 p-4">
              <div>
                <h1 className="text-title md:text-headline mb-1.5">
                  GitHub trending developers
                </h1>
                <div className="text-muted-foreground text-sm">
                  Developers who have continued to trend on GitHub Trending
                </div>
              </div>
            </div>
            <div className="mb-4 px-4">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Time range"
                  defaultValue="all"
                  className="focus-ring border-input bg-background text-foreground hover:border-primary/40 h-8 w-full rounded-md border px-3 text-sm transition-colors outline-none sm:w-[180px]"
                >
                  <option value="all">All days</option>
                  <option value="daily">Today</option>
                  <option value="weekly">This week</option>
                  <option value="monthly">This month</option>
                </select>
                <select
                  aria-label="Language"
                  defaultValue="all"
                  className="focus-ring border-input bg-background text-foreground hover:border-primary/40 h-8 w-full rounded-md border px-3 text-sm transition-colors outline-none sm:w-[180px]"
                >
                  <option value="all">All languages</option>
                  <option value="typescript">TypeScript</option>
                  <option value="python">Python</option>
                  <option value="rust">Rust</option>
                  <option value="go">Go</option>
                </select>
                <select
                  aria-label="Developer type"
                  defaultValue="all"
                  className="focus-ring border-input bg-background text-foreground hover:border-primary/40 h-8 w-full rounded-md border px-3 text-sm transition-colors outline-none sm:w-[180px]"
                >
                  <option value="all">All types</option>
                  <option value="user">Users</option>
                  <option value="org">Organizations</option>
                </select>
              </div>
            </div>
          </div>

          <div className="divide-border divide-y">
            {developers.length === 0 ? (
              <div className="text-muted-foreground px-4 py-12 text-center text-sm">
                No trending developers available right now.
              </div>
            ) : (
              developers.map((dev, i) => (
                <React.Fragment key={dev.id ?? dev.username}>
                  <div className="hover:bg-accent group relative flex items-center gap-3 px-4 py-3.5 transition-colors">
                    <img
                      src={dev.avatarUrl}
                      alt={dev.username}
                      width={35}
                      height={35}
                      className="border-primary shrink-0 rounded-full border-2"
                    />
                    <div className="min-w-0 flex-1">
                      <Link
                        href={
                          dev.id ? `/developers/${dev.id}` : `/trending/developers`
                        }
                        className="text-foreground group-hover:text-primary after:absolute after:inset-0 after:content-[''] text-sm font-medium break-all"
                      >
                        {dev.username}
                      </Link>
                      <div className="text-muted-foreground text-xs">
                        Featured on GitHub Trending{" "}
                        <span className="text-primary group relative font-semibold">
                          {dev.featuredCount ?? 0}
                        </span>{" "}
                        times of all days
                      </div>
                    </div>
                  </div>
                  {i === 3 && <InlineSponsorCard sponsor={INLINE_SPONSOR} />}
                </React.Fragment>
              ))
            )}
          </div>
        </div>
      ) : loading ? (
        <PageLoading label="Loading trending developers..." />
      ) : (
        <PageError message={error ?? "Failed to load trending developers"} onRetry={retry} />
      )}
    </Shell>
  );
}
