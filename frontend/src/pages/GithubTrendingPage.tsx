import React from "react";
import { Shell } from "@/components/Shell";
import { RepoCard } from "@/components/RepoCard";
import { PageError, PageLoading } from "@/components/PageStatus";
import { getGithubTrendingRepositories } from "@/services/api";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentTitle } from "@/lib/useDocumentTitle";
import { GitBranch } from "lucide-react";

export default function GithubTrendingPage() {
  useDocumentTitle(
    "GitHub trending history — every repository that ever trended | Trendshift"
  );

  const { data: repos, error, loading, retry } = useAsyncData(
    (signal) => getGithubTrendingRepositories(signal),
    []
  );

  return (
    <Shell>
      {repos ? (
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
                  GitHub trending history
                </div>
                <h1 className="text-3xl leading-[1.08] font-bold tracking-[-0.045em] text-balance sm:text-4xl">
                  GitHub trending{" "}
                  <span className="font-display text-primary font-normal tracking-[-0.01em] italic">
                    repositories
                  </span>
                </h1>
                <p className="text-muted-foreground mt-3 max-w-xl text-sm leading-6 sm:text-[15px]">
                  The repositories that have continued to trend on GitHub
                  Trending
                </p>
              </div>
              <div className="border-border/70 bg-card/70 hidden shrink-0 rounded-2xl border px-4 py-3 shadow-sm backdrop-blur sm:block">
                <span className="text-muted-foreground block text-[10px] font-bold tracking-[0.16em] uppercase">
                  Tracked now
                </span>
                <span className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="font-display text-primary text-3xl leading-none font-normal tabular-nums">
                    {repos.length}
                  </span>
                  <span className="text-muted-foreground text-xs font-medium">
                    repositories
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="bg-resting/25 p-3 sm:p-4">
            {repos.length === 0 ? (
              <div className="text-muted-foreground rounded-2xl border border-dashed border-border/80 bg-card/50 px-4 py-14 text-center text-sm">
                No repositories available right now.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {repos.map((repo) => (
                  <RepoCard
                    key={`${repo.id}-${repo.fullName}`}
                    repo={repo}
                    showGained={false}
                    featuredCount={repo.featuredCount}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      ) : loading ? (
        <PageLoading label="Loading GitHub trending repositories..." />
      ) : (
        <PageError
          message={error ?? "Failed to load GitHub trending repositories"}
          onRetry={retry}
        />
      )}
    </Shell>
  );
}
