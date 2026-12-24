import React from "react";
import { ArrowUpRight } from "lucide-react";
import { Shell } from "@/components/Shell";
import { RepoCard } from "@/components/RepoCard";
import { PageError, PageLoading } from "@/components/PageStatus";
import { getLiveMentionCards, getLiveMentions } from "@/services/api";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentTitle } from "@/lib/useDocumentTitle";
import type { LiveMentionCard } from "@/types/trendshift";

const PLATFORM_STYLES: Record<
  NonNullable<LiveMentionCard["platform"]>,
  { box: string; link: string; label: string }
> = {
  hn: {
    box: "border-platform-hackernews/25 bg-platform-hackernews/5",
    link: "bg-platform-hackernews/15",
    label: "Hacker News",
  },
  reddit: {
    box: "border-orange-500/25 bg-orange-500/5",
    link: "bg-orange-500/15",
    label: "Reddit",
  },
  x: {
    box: "border-primary/20 bg-primary/5",
    link: "bg-primary/10",
    label: "X",
  },
};

export default function LiveMentionsPage() {
  useDocumentTitle("Live mentions | Trendshift");

  const { data, error, loading, retry } = useAsyncData(
    (signal) =>
      Promise.all([getLiveMentionCards(signal), getLiveMentions(signal)]),
    []
  );

  const cards = data?.[0] ?? [];
  const fallbackMentions = data?.[1].items ?? [];

  return (
    <Shell>
      {data ? (
        <div className="bg-card text-card-foreground border-border overflow-hidden rounded-lg border">
          <div className="px-4 pt-5 pb-4">
            <div className="flex items-baseline gap-2.5">
              <h1 className="text-foreground text-title md:text-headline">
                Live mentions
              </h1>
              <div
                aria-hidden="true"
                className="text-foreground flex h-[22px] w-[24px] shrink-0 items-end justify-center gap-[3px]"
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
              </div>
            </div>
            <p className="text-muted-foreground mt-2 text-sm">
              Real-time mentions from X plus the latest from Reddit and Hacker
              News. Updated every 10 minutes
            </p>
          </div>

          <div className="divide-border divide-y">
            {cards.length === 0 ? (
              fallbackMentions.map((item) => (
                <div key={item.id} className="px-4 py-6">
                  <a
                    href={item.url}
                    target={item.url.startsWith("/") ? undefined : "_blank"}
                    rel="noopener noreferrer"
                    className="text-foreground hover:text-primary inline-flex items-center gap-1.5 text-sm font-medium"
                  >
                    {item.title}
                    {!item.url.startsWith("/") && (
                      <ArrowUpRight className="size-3" />
                    )}
                  </a>
                  {item.snippet && (
                    <p className="text-muted-foreground mt-1 text-sm leading-5">
                      {item.snippet}
                    </p>
                  )}
                  <p className="text-muted-foreground mt-2 text-xs">
                    by {item.author} · {item.score} · {item.timeAgo}
                  </p>
                </div>
              ))
            ) : (
              cards.map((card) => {
                const style = PLATFORM_STYLES[card.platform];
                return (
                  <RepoCard
                    key={card.repo.id}
                    repo={card.repo}
                    showRank={false}
                    showGained={false}
                    bottom={
                      card.quote ? (
                        <div className="relative z-10 mt-3">
                          <blockquote
                            className={`text-foreground rounded-md border p-3 ${style.box}`}
                          >
                            <p className="text-sm leading-6 whitespace-pre-line">
                              {card.quote}
                            </p>
                            <footer className="text-muted-foreground mt-3 flex flex-col items-start gap-y-3 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-1.5 sm:gap-y-1">
                              <a
                                href={card.url ?? card.repo.githubUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`text-foreground inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors hover:brightness-95 dark:hover:brightness-110 sm:mr-2 ${style.link}`}
                              >
                                Read full on {style.label}
                                <ArrowUpRight className="size-3" />
                              </a>
                            </footer>
                          </blockquote>
                        </div>
                      ) : undefined
                    }
                  />
                );
              })
            )}
          </div>
        </div>
      ) : loading ? (
        <PageLoading label="Loading live mentions..." />
      ) : (
        <PageError message={error ?? "Failed to load live mentions"} onRetry={retry} />
      )}
    </Shell>
  );
}
