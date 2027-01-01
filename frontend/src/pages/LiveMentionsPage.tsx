import React from "react";
import { ArrowUpRight, Radio } from "lucide-react";
import { Shell } from "@/components/Shell";
import { RepoCard } from "@/components/RepoCard";
import { PageError, PageLoading } from "@/components/PageStatus";
import { getLiveMentionCards, getLiveMentions } from "@/services/api";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentTitle } from "@/lib/useDocumentTitle";
import type { LiveMentionCard } from "@/types/trendshift";

const PLATFORM_STYLES: Record<
  NonNullable<LiveMentionCard["platform"]>,
  { box: string; link: string; dot: string; label: string }
> = {
  hn: {
    box: "border-platform-hackernews/25 bg-platform-hackernews/[0.05]",
    link: "bg-platform-hackernews/15 hover:bg-platform-hackernews/25",
    dot: "bg-platform-hackernews",
    label: "Hacker News",
  },
  reddit: {
    box: "border-orange-500/25 bg-orange-500/[0.05]",
    link: "bg-orange-500/15 hover:bg-orange-500/25",
    dot: "bg-orange-500",
    label: "Reddit",
  },
  x: {
    box: "border-primary/20 bg-primary/[0.05]",
    link: "bg-primary/10 hover:bg-primary/20",
    dot: "bg-primary",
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
        <div className="animate-fade-in border-border/70 bg-card text-card-foreground overflow-hidden rounded-[1.75rem] border shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_32px_80px_-56px_hsl(var(--scrim)/0.45)]">
          <div className="hero-mesh border-border/60 relative overflow-hidden border-b px-5 py-6 sm:px-7 sm:py-8">
            <div
              aria-hidden="true"
              className="bg-primary/10 pointer-events-none absolute -top-24 -right-16 size-56 rounded-full blur-3xl"
            />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-2xl">
                <div className="border-primary/20 bg-card/75 text-primary mb-3.5 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase shadow-sm backdrop-blur">
                  <Radio className="size-3.5" />
                  Live radar
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-3xl leading-[1.08] font-bold tracking-[-0.045em] sm:text-4xl">
                    Live{" "}
                    <span className="font-display text-primary font-normal tracking-[-0.01em] italic">
                      mentions
                    </span>
                  </h1>
                  <span
                    aria-hidden="true"
                    className="border-primary/20 bg-card/75 text-primary flex h-9 w-11 shrink-0 items-end justify-center gap-[3px] rounded-full border pb-2.5 shadow-sm backdrop-blur"
                  >
                    <span
                      className="live-eq-bar bg-primary block h-[14px] w-[3px] rounded-full"
                      style={{ animationDelay: "0s" }}
                    />
                    <span
                      className="live-eq-bar bg-primary block h-[14px] w-[3px] rounded-full"
                      style={{ animationDelay: "0.18s" }}
                    />
                    <span
                      className="live-eq-bar bg-primary block h-[14px] w-[3px] rounded-full"
                      style={{ animationDelay: "0.42s" }}
                    />
                  </span>
                </div>
                <p className="text-muted-foreground mt-3 max-w-xl text-sm leading-6 sm:text-[15px]">
                  Real-time mentions from X plus the latest from Reddit and
                  Hacker News. Updated every 10 minutes
                </p>
              </div>
              <div className="border-border/70 bg-card/70 hidden shrink-0 flex-col gap-1 rounded-2xl border px-4 py-3 shadow-sm backdrop-blur md:flex">
                <span className="text-muted-foreground text-[10px] font-bold tracking-[0.16em] uppercase">
                  Refresh rate
                </span>
                <span className="flex items-baseline gap-1.5">
                  <span className="font-display text-primary text-2xl leading-none font-normal">
                    10
                  </span>
                  <span className="text-muted-foreground text-xs font-medium">
                    minutes
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="bg-resting/25 flex flex-col gap-3 p-3 sm:p-4">
            {cards.length === 0 ? (
              fallbackMentions.length === 0 ? (
                <div className="text-muted-foreground rounded-2xl border border-dashed border-border/80 bg-card/50 px-4 py-14 text-center text-sm">
                  No live mentions right now. Check back shortly.
                </div>
              ) : (
                fallbackMentions.map((item) => (
                  <article
                    key={item.id}
                    className="group border-border/70 bg-card hover:border-primary/30 rounded-2xl border p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-28px_hsl(var(--scrim)/0.55)] sm:p-5"
                  >
                    <a
                      href={item.url}
                      target={item.url.startsWith("/") ? undefined : "_blank"}
                      rel="noopener noreferrer"
                      className="text-foreground group-hover:text-primary focus-ring inline-flex items-center gap-1.5 rounded-sm text-[15px] font-semibold tracking-[-0.015em] transition-colors outline-none"
                    >
                      {item.title}
                      {!item.url.startsWith("/") && (
                        <ArrowUpRight className="size-3.5 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      )}
                    </a>
                    {item.snippet && (
                      <p className="text-muted-foreground mt-1.5 text-sm leading-6">
                        {item.snippet}
                      </p>
                    )}
                    <p className="text-muted-foreground mt-3 flex flex-wrap items-center gap-x-1.5 text-xs">
                      <span className="bg-primary/10 text-primary inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold">
                        {item.author}
                      </span>
                      <span className="tabular-nums">{item.score}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.timeAgo}</span>
                    </p>
                  </article>
                ))
              )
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
                            className={`text-foreground rounded-2xl border p-4 ${style.box}`}
                          >
                            <p className="text-sm leading-6 whitespace-pre-line">
                              {card.quote}
                            </p>
                            <footer className="text-muted-foreground mt-3 flex flex-wrap items-center gap-2 text-xs">
                              <a
                                href={card.url ?? card.repo.githubUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`text-foreground focus-ring inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors outline-none ${style.link}`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`size-1.5 rounded-full ${style.dot}`}
                                />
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
