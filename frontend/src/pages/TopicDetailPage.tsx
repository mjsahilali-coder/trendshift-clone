import React from "react";
import { useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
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
        <div className="animate-fade-in">
          <section className="mb-12">
            <div className="bg-card text-card-foreground border-border overflow-hidden rounded-lg border">
              <div>
                <div className="flex items-start justify-between gap-4 p-4">
                  <div>
                    <h1 className="text-title md:text-headline mb-1.5">
                      {label}
                    </h1>
                  </div>
                  <div className="shrink-0">
                    <Link
                      href="/topics"
                      className="text-muted-foreground hover:text-primary focus-ring inline-flex items-center gap-1 rounded-sm text-xs font-medium outline-none"
                    >
                      <ArrowLeft className="size-3.5" />
                      All topics
                    </Link>
                  </div>
                </div>
              </div>

              <div className="divide-border divide-y">
                {repos.length === 0 ? (
                  <div className="text-muted-foreground px-4 py-12 text-center text-sm">
                    No repositories found for this topic right now.
                  </div>
                ) : (
                  repos.map((repo) => (
                    <RepoCard
                      key={`${repo.id}-${repo.fullName}`}
                      repo={repo}
                      showRank={false}
                      showGained={false}
                    />
                  ))
                )}
              </div>
            </div>
          </section>

          <section className="mb-0">
            <h2 className="text-title md:text-headline mb-1.5">Other topics</h2>
            <p className="text-muted-foreground text-sm">
              Browse other topics on Trendshift
            </p>
            <div className="mt-4">
              <TopicDirectory topics={topics} excludeSlug={slug} />
            </div>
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
