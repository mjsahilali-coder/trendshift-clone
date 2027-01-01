import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Link } from "@/components/AppLink";
import {
  CalendarDays,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  Layers,
  Star,
} from "lucide-react";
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

const SELECT_CLASS =
  "focus-ring border-border/70 bg-background/75 text-foreground hover:border-primary/40 hover:bg-card h-10 w-full appearance-none rounded-xl border py-2 pr-8 pl-9 text-[13px] font-medium transition-all outline-none backdrop-blur-sm";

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
          <section className="hero-mesh border-border/70 bg-card relative overflow-hidden rounded-[1.75rem] border px-5 py-6 shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_32px_80px_-56px_hsl(var(--scrim)/0.45)] sm:px-7 sm:py-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.75rem]"
            >
              <div className="bg-primary/10 absolute -top-24 -right-16 size-56 rounded-full blur-3xl" />
              <div className="absolute -bottom-24 left-1/3 size-48 rounded-full bg-amber-400/10 blur-3xl" />
            </div>
            <div className="relative">
              <nav aria-label="breadcrumb" className="mb-4">
                <ol className="text-muted-foreground flex flex-wrap items-center gap-1.5 text-xs font-medium break-words sm:gap-2">
                  <li className="inline-flex items-center gap-1.5">
                    <Link
                      href="/insights"
                      className="hover:text-primary transition-colors"
                    >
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

              <div className="border-primary/20 bg-card/75 text-primary mb-3.5 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase shadow-sm backdrop-blur">
                <Layers className="size-3.5" />
                Fragmentation Index
              </div>
              <h1 className="max-w-3xl text-3xl leading-[1.08] font-bold tracking-[-0.045em] text-balance sm:text-4xl">
                Top open-source repositories{" "}
                <span className="font-display text-primary font-normal tracking-[-0.01em] italic">
                  by topic
                </span>
              </h1>
              <p className="text-muted-foreground mt-3 max-w-2xl text-sm leading-6 sm:text-[15px]">
                The most popular open-source AI agents, skills, and trending
                projects ranked by GitHub stars for {monthName} {year}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
                <div className="inline-flex gap-2">
                  <div className="relative min-w-0">
                    <CalendarDays className="text-primary pointer-events-none absolute top-1/2 left-3 z-10 size-3.5 -translate-y-1/2" />
                    <select
                      aria-label="Month"
                      value={monthNum}
                      onChange={(e) =>
                        navigate(`/insights/fragmentation/${yearNum}/${e.target.value}`)
                      }
                      className={SELECT_CLASS}
                    >
                      {MONTH_NAMES.map((m, i) => (
                        <option key={m} value={i + 1}>
                          {m}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
                  </div>
                  <div className="relative min-w-0">
                    <select
                      aria-label="Year"
                      name="year-select"
                      value={String(yearNum)}
                      onChange={(e) =>
                        navigate(`/insights/fragmentation/${e.target.value}/${monthNum}`)
                      }
                      className={`${SELECT_CLASS} pl-3.5`}
                    >
                      <option value="2026">2026</option>
                      <option value="2025">2025</option>
                    </select>
                    <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
                  </div>
                </div>

                <details className="group relative">
                  <summary className="text-muted-foreground hover:text-primary focus-ring flex cursor-pointer list-none items-center gap-1.5 rounded-full px-1 py-1 text-xs font-medium transition-colors outline-none hover:underline hover:underline-offset-4">
                    <HelpCircle className="size-4" />
                    How to read this page
                  </summary>
                  <div className="border-border/70 bg-card text-muted-foreground shadow-overlay absolute left-0 z-30 mt-2 w-80 max-w-[calc(100vw-3rem)] rounded-2xl border p-4 text-xs leading-relaxed">
                    Each card ranks repositories in a topic by GitHub stars. A
                    lower Fragmentation Index means a few projects dominate the
                    topic&apos;s star share; a higher value means the topic is
                    spread across many projects.
                  </div>
                </details>
              </div>
            </div>
          </section>

          <div className="mt-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {grouped.slice(0, 12).map(({ topic, repos }) => (
                <div
                  key={topic.slug}
                  className="border-border/70 bg-card text-card-foreground hover:border-primary/25 flex flex-col overflow-hidden rounded-[1.75rem] border shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_24px_56px_-48px_hsl(var(--scrim)/0.42)] transition-colors duration-300"
                >
                  <div className="border-border/60 bg-resting/25 flex items-center justify-between gap-2 border-b px-4 py-3.5">
                    <Link
                      href={`/topics/${topic.slug}`}
                      className="hover:text-primary focus-ring inline-flex items-center gap-1 rounded-full text-sm font-semibold tracking-[-0.01em] transition-colors outline-none"
                    >
                      <span className="text-primary">#</span>
                      {topic.name}
                    </Link>
                    <span className="border-border/70 bg-card text-muted-foreground shrink-0 rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium tabular-nums">
                      {repos.length > 0 ? `${repos.length} trending` : `${topic.repoCount} repos`}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-0.5 p-2.5">
                    {repos.length === 0 ? (
                      <p className="text-muted-foreground px-2 py-3 text-xs leading-relaxed">
                        No repositories from today&apos;s trending feed are
                        tagged with this topic yet.
                      </p>
                    ) : (
                      repos.slice(0, 4).map((repo, i) => (
                        <Link
                          key={repo.id}
                          href={`/repositories/${repo.id}`}
                          className="group hover:bg-resting/40 focus-ring flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-sm transition-colors outline-none"
                        >
                          <span className="text-foreground group-hover:text-primary min-w-0 truncate transition-colors">
                            <span className="text-muted-foreground mr-2 font-mono text-[11px] tabular-nums">
                              {i + 1}.
                            </span>
                            {repo.fullName}
                          </span>
                          <span className="text-muted-foreground bg-resting/60 group-hover:bg-card inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums transition-colors">
                            <Star className="size-3 fill-current text-amber-500" />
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
