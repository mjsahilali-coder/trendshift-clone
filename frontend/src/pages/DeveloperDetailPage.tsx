import React from "react";
import { useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Link } from "@/components/AppLink";
import { Shell } from "@/components/Shell";
import { RepoCard } from "@/components/RepoCard";
import { PageError, PageLoading } from "@/components/PageStatus";
import { getDeveloper } from "@/services/api";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

export default function DeveloperDetailPage() {
  const { id = "" } = useParams<{ id: string }>();

  const { data, error, loading, retry } = useAsyncData(
    (signal) => getDeveloper(id, signal),
    [id]
  );

  const dev = data?.developer ?? null;
  const repos = data?.repositories ?? [];
  useDocumentTitle(
    `${dev?.username ?? id} | GitHub trending developers | Trendshift`
  );

  return (
    <Shell>
      {loading ? (
        <PageLoading label="Loading developer..." />
      ) : error ? (
        <PageError message={error} onRetry={retry} />
      ) : (
        <div className="animate-fade-in">
          <section className="mb-12">
            <div className="bg-card text-card-foreground border-border overflow-hidden rounded-lg border">
              <div className="flex items-start justify-between gap-4 p-4">
                <div className="flex min-w-0 items-center gap-4">
                  {dev && (
                    <img
                      src={dev.avatarUrl}
                      alt={dev.username}
                      width={56}
                      height={56}
                      className="border-primary size-14 shrink-0 rounded-full border-2"
                    />
                  )}
                  <div className="min-w-0">
                    <h1 className="text-title md:text-headline mb-1.5 break-all">
                      {dev?.username ?? id}
                    </h1>
                    {dev && (
                      <p className="text-muted-foreground text-sm">
                        Featured on GitHub Trending{" "}
                        <span className="text-primary font-semibold">
                          {dev.featuredCount ?? 0}
                        </span>{" "}
                        times of all days
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  {dev && (
                    <a
                      href={dev.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted-foreground hover:text-primary focus-ring inline-flex items-center gap-1 rounded-sm text-xs font-medium outline-none"
                    >
                      GitHub
                      <ArrowUpRight className="size-3" />
                    </a>
                  )}
                  <Link
                    href="/trending/developers"
                    className="text-muted-foreground hover:text-primary focus-ring inline-flex items-center gap-1 rounded-sm text-xs font-medium outline-none"
                  >
                    <ArrowLeft className="size-3.5" />
                    All developers
                  </Link>
                </div>
              </div>

              <div className="divide-border divide-y border-t">
                {repos.length === 0 ? (
                  <div className="text-muted-foreground px-4 py-12 text-center text-sm">
                    No trending repositories tracked for this developer right now.
                  </div>
                ) : (
                  repos.map((repo) => (
                    <RepoCard
                      key={`${repo.id}-${repo.fullName}`}
                      repo={repo}
                      showRank={false}
                    />
                  ))
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </Shell>
  );
}
