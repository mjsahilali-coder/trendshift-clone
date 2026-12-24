import React, { useMemo } from "react";
import { Link } from "@/components/AppLink";
import { ChevronDown, Sparkles, TrendingUp } from "lucide-react";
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
        <div className="animate-fade-in">
          <div className="mb-8">
            <div
              role="note"
              aria-label="AI-curated topics"
              data-slot="info-block"
              data-tone="default"
              className="bg-accent border-primary/15 dark:border-primary/25 flex items-start gap-3 rounded-lg border p-3.5"
            >
              <div className="bg-primary/10 flex size-8 shrink-0 items-center justify-center rounded-md [&_svg]:size-4 [&_svg]:text-primary">
                <Sparkles />
              </div>
              <div>
                <p className="text-accent-foreground text-sm font-semibold">
                  AI-curated topics
                </p>
                <p className="text-muted-foreground mt-0.5 text-xs leading-relaxed">
                  AI-categorized trends, curated by Trendshift to surface what
                  matters
                </p>
              </div>
            </div>
          </div>

          <section className="mb-12">
            <div className="animate-fade-in">
              <h1 className="text-title md:text-headline mb-1.5">
                Trending topics
              </h1>
              <p className="text-muted-foreground text-sm">
                Explore the top trends by month
              </p>
              <div className="mt-4">
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <div className="inline-flex gap-3">
                    <div className="relative">
                      <select
                        aria-label="Month"
                        defaultValue="December"
                        className="focus-ring border-input bg-background h-8 min-w-35 appearance-none rounded-md border px-3 pr-8 text-sm"
                      >
                        {MONTHS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
                    </div>
                    <div className="relative">
                      <select
                        aria-label="Year"
                        name="year-select"
                        defaultValue="2026"
                        className="focus-ring border-input bg-background h-8 min-w-30 appearance-none rounded-md border px-3 pr-8 text-sm"
                      >
                        <option value="2026">2026</option>
                        <option value="2025">2025</option>
                      </select>
                      <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
                    </div>
                  </div>
                  <span className="text-primary flex items-center">
                    <TrendingUp className="size-4" />
                  </span>
                </div>

                <div className="flex flex-wrap gap-3.5 sm:gap-3">
                  {popular.map((topic, i) => (
                    <Link
                      key={topic.slug}
                      href={`/topics/${topic.slug}`}
                      className={`focus-ring border-primary/20 hover:bg-primary/10 flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors outline-none sm:text-sm ${
                        i % 2 === 0 ? "bg-primary/5" : "bg-card"
                      }`}
                    >
                      <span className="text-primary text-xs font-semibold sm:text-sm">
                        #
                      </span>
                      {topic.name}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="mb-0">
            <h2 className="text-title md:text-headline mb-1.5">All topics</h2>
            <p className="text-muted-foreground text-sm">
              Browse all topics on Trendshift
            </p>
            <div className="mt-4">
              <TopicDirectory topics={topics} />
            </div>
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
