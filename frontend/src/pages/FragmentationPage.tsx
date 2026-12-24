import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Link } from "@/components/AppLink";
import { ChevronDown, ChevronRight, HelpCircle, Star } from "lucide-react";
import { Shell } from "@/components/Shell";
import { PageError, PageLoading } from "@/components/PageStatus";
import { getTopicsList, getTrendingFeed } from "@/services/api";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

const MONTH_NAMES = [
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

export default function FragmentationDetailPage() {
  const navigate = useNavigate();
  const { year = "2026", month = "11" } = useParams<{ year: string; month: string }>();
  const yearNum = Number(year) || 2026;
  const monthNum = Math.min(12, Math.max(1, Number(month) || 11));
  const monthName = MONTH_NAMES[monthNum - 1];
  useDocumentTitle(
    `Top open-source repositories by topic — ${monthName} ${yearNum} | Trendshift`
  );

  const { data, error, loading, retry } = useAsyncData(
    async (signal) => {
      const [topics, feed] = await Promise.all([
        getTopicsList(signal),
        getTrendingFeed("monthly", { year: yearNum, month: monthNum }, signal),
      ]);
      return { topics, feed };
    },
    [yearNum, monthNum]
  );

  const topics = data?.topics ?? [];
  const feed = data?.feed;
  const grouped = topics
    .map((topic) => ({
      topic,
      repos: (feed?.repositories ?? []).filter((r) =>
        r.topics.some((t) => t.slug === topic.slug)
      ),
    }))
    .sort((a, b) => b.topic.repoCount - a.topic.repoCount);

  return (
    <Shell>
      {data ? (
        <div className="animate-fade-in">
        <nav aria-label="breadcrumb" className="mb-4">
          <ol className="text-muted-foreground flex flex-wrap items-center gap-1.5 text-sm break-words sm:gap-2.5">
            <li className="inline-flex items-center gap-1.5">
              <Link href="/insights" className="hover:text-foreground transition-colors">
                Insights
              </Link>
            </li>
            <li role="presentation" aria-hidden="true">
              <ChevronRight className="size-3.5" />
            </li>
            <li className="inline-flex items-center gap-1.5">
              <span
                role="link"
                aria-disabled="true"
                aria-current="page"
                className="text-foreground font-normal"
              >
                Fragmentation Index
              </span>
            </li>
          </ol>
        </nav>

        <div>
          <h1 className="text-title md:text-headline mb-1.5">
            Top open-source repositories by topic
          </h1>
          <div className="text-muted-foreground text-sm">
            The most popular open-source AI agents, skills, and trending
            projects ranked by GitHub stars for {monthName} {year}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="inline-flex gap-3">
            <div className="relative">
              <select
                aria-label="Month"
                value={monthNum}
                onChange={(e) =>
                  navigate(`/insights/fragmentation/${yearNum}/${e.target.value}`)
                }
                className="focus-ring border-input bg-background hover:border-primary/40 h-8 min-w-35 appearance-none rounded-md border px-3 pr-8 text-sm"
              >
                {MONTH_NAMES.map((m, i) => (
                  <option key={m} value={i + 1}>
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
                value={String(yearNum)}
                onChange={(e) =>
                  navigate(`/insights/fragmentation/${e.target.value}/${monthNum}`)
                }
                className="focus-ring border-input bg-background hover:border-primary/40 h-8 min-w-30 appearance-none rounded-md border px-3 pr-8 text-sm"
              >
                <option value="2026">2026</option>
                <option value="2025">2025</option>
              </select>
              <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
            </div>
          </div>

          <details className="group relative">
            <summary className="text-muted-foreground hover:text-foreground flex cursor-pointer list-none items-center gap-1.5 text-sm transition-colors hover:underline">
              <HelpCircle className="size-4" />
              How to read this page
            </summary>
            <div className="bg-card text-muted-foreground border-border absolute left-0 z-20 mt-2 w-80 rounded-lg border p-3 text-xs leading-relaxed shadow-lg">
              Each card ranks repositories in a topic by GitHub stars. A lower
              Fragmentation Index means a few projects dominate the topic&apos;s
              star share; a higher value means the topic is spread across many
              projects.
            </div>
          </details>
        </div>

        <div className="mt-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6 xl:grid-cols-3">
            {grouped.slice(0, 12).map(({ topic, repos }) => (
              <div
                key={topic.slug}
                className="bg-card text-card-foreground border-border flex flex-col overflow-hidden rounded-lg border"
              >
                <div className="border-border flex items-center justify-between gap-2 border-b p-4">
                  <Link
                    href={`/topics/${topic.slug}`}
                    className="hover:text-primary text-sm font-semibold transition-colors"
                  >
                    #{topic.name}
                  </Link>
                  <span className="text-muted-foreground font-mono text-xs">
                    {repos.length > 0 ? `${repos.length} trending` : `${topic.repoCount} repos`}
                  </span>
                </div>
                <div className="flex flex-col gap-2 p-4">
                  {repos.length === 0 ? (
                    <p className="text-muted-foreground text-xs">
                      No repositories from today&apos;s trending feed are
                      tagged with this topic yet.
                    </p>
                  ) : (
                    repos.slice(0, 4).map((repo, i) => (
                      <Link
                        key={repo.id}
                        href={`/repositories/${repo.id}`}
                        className="group flex items-center justify-between gap-2 text-sm"
                      >
                        <span className="text-foreground group-hover:text-primary min-w-0 truncate transition-colors">
                          <span className="text-muted-foreground mr-1.5 font-mono text-xs">
                            {i + 1}.
                          </span>
                          {repo.fullName}
                        </span>
                        <span className="text-muted-foreground inline-flex shrink-0 items-center gap-1 text-xs tabular-nums">
                          <Star className="size-3 fill-current" />
                          {repo.starsFormatted}
                        </span>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
        </div>
      ) : loading ? (
        <PageLoading label="Loading insights..." />
      ) : (
        <PageError message={error ?? "Failed to load insights"} onRetry={retry} />
      )}
    </Shell>
  );
}
