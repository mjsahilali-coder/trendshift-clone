import React from "react";
import { Shell } from "@/components/Shell";
import { RepoCard } from "@/components/RepoCard";
import { PageError, PageLoading } from "@/components/PageStatus";
import { getGithubTrendingRepositories } from "@/services/api";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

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
        <div className="bg-card text-card-foreground border-border overflow-hidden rounded-lg border">
          <div>
            <div className="flex items-start justify-between gap-4 p-4">
              <div>
                <h1 className="text-title md:text-headline mb-1.5">
                  GitHub trending repositories
                </h1>
                <div className="text-muted-foreground text-sm">
                  The repositories have continued to trend on GitHub Trending
                </div>
              </div>
            </div>
          </div>

          <div className="divide-border divide-y">
            {repos.length === 0 ? (
              <div className="text-muted-foreground px-4 py-12 text-center text-sm">
                No repositories available right now.
              </div>
            ) : (
              repos.map((repo) => (
                <RepoCard
                  key={`${repo.id}-${repo.fullName}`}
                  repo={repo}
                  showGained={false}
                  featuredCount={repo.featuredCount}
                />
              ))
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
