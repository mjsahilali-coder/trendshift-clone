import React, { useMemo } from "react";
import { Link } from "@/components/AppLink";
import {
  CalendarDays,
  ChevronDown,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { Shell } from "@/components/Shell";
import { TopicDirectory } from "@/components/TopicDirectory";
import { PageError, PageLoading } from "@/components/PageStatus";
import { getTopicsList } from "@/services/api";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const SELECT_CLASS =
  "focus-ring border-border/70 bg-background/75 text-foreground hover:border-primary/40 hover:bg-card h-10 w-full appearance-none rounded-xl border py-2 pr-8 pl-9 text-[13px] font-medium transition-all outline-none backdrop-blur-sm";

export default function TopicsPage() {
  useDocumentTitle("Trending topics | Trendshift");

  const { data: topics, error, loading, retry } = useAsyncData(
    (signal) => getTopicsList(signal),
    []
  );

  const popular = useMemo(
    () => [...(topics ?? [])].sort((a, b) => b.repoCount - a.repoCount).slice(0, 10),
    [topics]
  );

  return (
    <Shell>
      {topics ? (
        <div className="animate-fade-in flex flex-col gap-6">
          <section className="border-border/70 bg-card text-card-foreground overflow-hidden rounded-[1.75rem] border shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_32px_80px_-56px_hsl(var(--scrim)/0.45)]">
            <div className="hero-mesh border-border/60 relative overflow-hidden border-b px-5 py-6 sm:px-7 sm:py-8">
              <div
                aria-hidden="true"
                className="bg-primary/10 pointer-events-none absolute -top-24 -right-16 size-56 rounded-full blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 left-1/3 size-48 rounded-full bg-amber-400/10 blur-3xl"
              />
              <div className="relative">
                <div className="border-primary/20 bg-card/75 text-primary mb-3.5 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase shadow-sm backdrop-blur">
                  <Sparkles className="size-3.5" />
                  AI-curated
                </div>
                <h1 className="text-3xl leading-[1.08] font-bold tracking-[-0.045em] text-balance sm:text-4xl">
                  Trending{" "}
                  <span className="font-display text-primary font-normal tracking-[-0.01em] italic">
                    topics
                  </span>
                </h1>
                <p className="text-muted-foreground mt-3 max-w-xl text-sm leading-6 sm:text-[15px]">
                  Explore the top trends by month
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-4 px-4 py-5 sm:px-6">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                  <div className="relative min-w-0 sm:w-44">
                    <CalendarDays className="text-primary pointer-events-none absolute top-1/2 left-3 z-10 size-3.5 -translate-y-1/2" />
                    <select
                      aria-label="Month"
                      defaultValue="December"
                      className={SELECT_CLASS}
                    >
                      {MONTHS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
                  </div>
                  <div className="relative min-w-0 sm:w-28">
                    <select
                      aria-label="Year"
                      name="year-select"
                      defaultValue="2026"
                      className={SELECT_CLASS}
                    >
                      <option value="2026">2026</option>
                      <option value="2025">2025</option>
                    </select>
                    <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
                  </div>
                </div>

                <div
                  role="note"
                  aria-label="AI-curated topics"
                  data-slot="info-block"
                  data-tone="default"
                  className="border-primary/15 from-primary/[0.06] flex items-center gap-3 rounded-2xl border bg-gradient-to-r via-transparent to-amber-400/[0.08] px-3.5 py-2.5"
                >
                  <span className="from-primary/15 text-primary grid size-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br to-amber-300/20">
                    <Sparkles className="size-4" />
                  </span>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    <span className="text-foreground font-semibold">
                      AI-curated topics
                    </span>{" "}
                    · AI-categorized trends, curated by Trendshift to surface
                    what matters
                  </p>
                </div>
              </div>

              <div>
                <div className="text-muted-foreground mb-2.5 flex items-center gap-1.5 text-[10px] font-bold tracking-[0.16em] uppercase">
                  <TrendingUp className="text-primary size-3.5" />
                  Popular right now
                </div>
                <div className="flex flex-wrap gap-2">
                  {popular.map((topic) => (
                    <Link
                      key={topic.slug}
                      href={`/topics/${topic.slug}`}
                      className="focus-ring group border-primary/20 bg-primary/[0.06] hover:border-primary hover:bg-primary hover:text-primary-foreground inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-200 outline-none hover:-translate-y-px sm:text-[13px]"
                    >
                      <span className="text-primary group-hover:text-primary-foreground font-semibold">
                        #
                      </span>
                      {topic.name}
                      {typeof topic.repoCount === "number" && topic.repoCount > 0 && (
                        <span className="bg-card/80 text-muted-foreground group-hover:bg-primary-foreground/20 group-hover:text-primary-foreground rounded-full px-1.5 py-px text-[10px] font-semibold tabular-nums transition-colors">
                          {topic.repoCount}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section>
            <div className="mb-4 flex items-end justify-between gap-4 px-1">
              <div>
                <h2 className="text-2xl leading-tight font-bold tracking-[-0.035em]">
                  All topics
                </h2>
                <p className="text-muted-foreground mt-1 text-sm">
                  Browse all topics on Trendshift
                </p>
              </div>
              <span className="border-border/70 bg-card/70 text-muted-foreground hidden shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold tabular-nums shadow-sm backdrop-blur sm:inline-flex">
                <span className="bg-primary size-1.5 rounded-full" />
                {topics.length} topics
              </span>
            </div>
            <TopicDirectory topics={topics} />
          </section>
        </div>
      ) : loading ? (
        <PageLoading label="Loading topics..." />
      ) : (
        <PageError message={error ?? "Failed to load topics"} onRetry={retry} />
      )}
    </Shell>
  );
}
