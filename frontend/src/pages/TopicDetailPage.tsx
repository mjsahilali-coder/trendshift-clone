import React from "react";
import { useParams } from "react-router-dom";
import { ArrowLeft, Hash } from "lucide-react";
import { Link } from "@/components/AppLink";
import { Shell } from "@/components/Shell";
import { RepoCard } from "@/components/RepoCard";
import { TopicDirectory } from "@/components/TopicDirectory";
import { PageError, PageLoading } from "@/components/PageStatus";
import { getTopicsList, getTrendingFeed } from "@/services/api";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

function toLabel(slug: string) {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export default function TopicDetailPage() {
  const { slug = "" } = useParams<{ slug: string }>();

  const { data, error, loading, retry } = useAsyncData(
    async (signal) => {
      const [topics, feed] = await Promise.all([
        getTopicsList(signal),
        getTrendingFeed("daily", { topicSlug: slug }, signal),
      ]);
      return { topics, feed };
    },
    [slug]
  );

  const label = data?.topics.find((t) => t.slug === slug)?.name ?? toLabel(slug);
  useDocumentTitle(`Top ${label} open-source projects (2026) | Trendshift`);

  const repos = data?.feed.repositories ?? [];
  const topics = data?.topics ?? [];

  return (
    <Shell>
      {data ? (
        <div className="animate-fade-in flex flex-col gap-8">
          <section className="mb-0">
            <div className="border-border/70 bg-card text-card-foreground overflow-hidden rounded-[1.75rem] border shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_32px_80px_-56px_hsl(var(--scrim)/0.45)]">
              <div className="hero-mesh border-border/60 relative overflow-hidden border-b px-5 py-6 sm:px-7 sm:py-8">
                <div
                  aria-hidden="true"
                  className="bg-primary/10 pointer-events-none absolute -top-24 -right-16 size-56 rounded-full blur-3xl"
                />
                <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div className="min-w-0">
                    <div className="border-primary/20 bg-card/75 text-primary mb-3.5 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase shadow-sm backdrop-blur">
                      <Hash className="size-3.5" />
                      Topic
                    </div>
                    <h1 className="text-3xl leading-[1.08] font-bold tracking-[-0.045em] break-words sm:text-4xl">
                      {label}
                    </h1>
                    <p className="text-muted-foreground mt-2.5 text-sm leading-6 sm:text-[15px]">
                      Trending open-source repositories tagged with{" "}
                      <span className="text-primary font-medium">#{slug}</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      href="/topics"
                      className="btn-ghost focus-ring h-9 rounded-xl px-3.5 text-xs outline-none"
                    >
                      <ArrowLeft className="size-3.5" />
                      All topics
                    </Link>
                  </div>
                </div>
              </div>

              <div className="bg-resting/25 p-3 sm:p-4">
                {repos.length === 0 ? (
                  <div className="text-muted-foreground rounded-2xl border border-dashed border-border/80 bg-card/50 px-4 py-14 text-center text-sm">
                    No repositories found for this topic right now.
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {repos.map((repo) => (
                      <RepoCard
                        key={`${repo.id}-${repo.fullName}`}
                        repo={repo}
                        showRank={false}
                        showGained={false}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="mb-0">
            <div className="mb-4 flex items-end justify-between gap-4 px-1">
              <div>
                <h2 className="text-2xl leading-tight font-bold tracking-[-0.035em]">
                  Other topics
                </h2>
                <p className="text-muted-foreground mt-1 text-sm">
                  Browse other topics on Trendshift
                </p>
              </div>
            </div>
            <TopicDirectory topics={topics} excludeSlug={slug} />
          </section>
        </div>
      ) : loading ? (
        <PageLoading label="Loading topic repositories..." />
      ) : (
        <PageError message={error ?? "Failed to load topic repositories"} onRetry={retry} />
      )}
    </Shell>
  );
}
