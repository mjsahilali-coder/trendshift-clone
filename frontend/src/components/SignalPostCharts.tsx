import React, { useMemo, useState } from "react";
import { GitFork, GitPullRequest, Star } from "lucide-react";
import type { SignalPostRepo } from "@/types/trendshift";

function hashString(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seed: number) {
  let s = seed || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function formatCompact(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(v >= 10_000 ? 0 : 1)}K`;
  return `${Math.round(v)}`;
}

function formatSigned(v: number) {
  return `+${v.toLocaleString("en-US")}`;
}

function SparkPanel({
  panel,
  label,
  total,
  periodLabel,
  values,
  colorClass,
  icon,
}: {
  panel: string;
  label: string;
  total: number;
  periodLabel: string;
  values: number[];
  colorClass: string;
  icon: React.ReactNode;
}) {
  const W = 100;
  const H = 40;
  const max = Math.max(1, ...values);
  const pts = values
    .map(
      (v, i) =>
        `${((i / Math.max(1, values.length - 1)) * W).toFixed(2)},${(
          H -
          (v / max) * H
        ).toFixed(2)}`
    )
    .join(" ");
  const area = `0,${H} ${pts} ${W},${H}`;

  return (
    <div data-panel={panel}>
      <p className="relative mb-1.5 flex items-center gap-1.5 text-xs leading-5 font-medium">
        <span className={colorClass}>{icon}</span>
        {label}{" "}
        <span className="font-mono font-semibold tabular-nums">
          {formatSigned(total)}
        </span>{" "}
        <span className="text-muted-foreground font-normal">{periodLabel}</span>
      </p>
      <div className="relative h-16 sm:h-20">
        <div
          aria-hidden="true"
          data-axis="true"
          className="pointer-events-none absolute inset-y-0 right-full w-10"
        >
          <span
            className="text-muted-foreground absolute right-2 translate-y-1/2 font-mono text-xs tabular-nums"
            style={{ bottom: "0%" }}
          >
            0
          </span>
          <span
            className="text-muted-foreground absolute right-2 translate-y-1/2 font-mono text-xs tabular-nums"
            style={{ bottom: "50%" }}
          >
            {formatCompact(max / 2)}
          </span>
          <span
            className="text-muted-foreground absolute right-2 translate-y-1/2 font-mono text-xs tabular-nums"
            style={{ bottom: "100%" }}
          >
            {formatCompact(max)}
          </span>
        </div>
        <span
          className="bg-border absolute inset-x-0 h-px"
          style={{ bottom: "0%" }}
        />
        <span
          className="bg-border/50 absolute inset-x-0 h-px"
          style={{ bottom: "50%" }}
        />
        <span
          className="bg-border/50 absolute inset-x-0 h-px"
          style={{ bottom: "100%" }}
        />
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          className={`absolute inset-0 h-full w-full overflow-visible ${colorClass}`}
        >
          <polygon points={area} fill="currentColor" opacity="0.12" />
          <polyline
            points={pts}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    </div>
  );
}

export function SignalPostCharts({
  repos,
  datetime,
  slug,
}: {
  repos?: SignalPostRepo[];
  datetime?: string;
  slug: string;
}) {
  const repoList =
    repos && repos.length > 0 ? repos : [{ id: "0", name: "Repository" }];
  const [active, setActive] = useState(0);
  const [period, setPeriod] = useState<"daily" | "monthly">("daily");
  const repo = repoList[Math.min(active, repoList.length - 1)];

  const data = useMemo(() => {
    const n = period === "daily" ? 61 : 6;
    const rand = makeRng(hashString(`${slug}:${repo.id}:${repo.name}`));
    const stars: number[] = [];
    const forks: number[] = [];
    const prs: number[] = [];
    const ranks: Array<number | null> = [];
    for (let i = 0; i < n; i++) {
      const growth = 0.35 + 0.65 * (i / Math.max(1, n - 1));
      stars.push(
        i === 0 ? 0 : Math.round((320 + rand() * 1180) * growth)
      );
      forks.push(
        i === 0 ? 0 : Math.round((45 + rand() * 225) * growth)
      );
      prs.push(i === 0 ? 0 : rand() > 0.45 ? Math.round(rand() * 4) : 0);
      const r = rand();
      ranks.push(r > 0.52 ? 1 + Math.floor(r * 24) : null);
    }
    const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);
    return {
      n,
      stars,
      forks,
      prs,
      ranks,
      starsTotal: sum(stars),
      forksTotal: sum(forks),
      prsTotal: sum(prs),
    };
  }, [slug, repo.id, repo.name, period]);

  const end = datetime ? new Date(datetime) : new Date();
  const start = new Date(end.getTime() - 60 * 24 * 60 * 60 * 1000);
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  const rangeLabel = `${fmt(start)} – ${fmt(end)}, ${end.getUTCFullYear()}`;
  const periodLabel =
    period === "daily"
      ? `in ${data.n - 1} days`
      : `in ${data.n} months`;

  return (
    <div>
      {repoList.length > 1 && (
        <div
          role="tablist"
          aria-label="Repositories in this post"
          className="border-border flex gap-6 overflow-x-auto border-b px-4 md:px-6"
        >
          {repoList.map((r, i) => {
            const [owner, name] = r.name.includes("/")
              ? [r.name.split("/")[0], r.name.split("/").slice(1).join("/")]
              : ["", r.name];
            const selected = i === active;
            return (
              <button
                key={r.id || r.name}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActive(i)}
                className={`focus-ring -mb-px inline-flex h-11 min-w-0 items-center gap-2 border-b-2 text-sm font-medium whitespace-nowrap transition-colors md:h-12 ${
                  selected
                    ? "border-primary text-foreground"
                    : "text-muted-foreground hover:border-border hover:text-foreground border-transparent"
                }`}
              >
                <span className="truncate">
                  {owner && (
                    <span className="max-sm:hidden">{owner}/</span>
                  )}
                  {name}
                </span>
              </button>
            );
          })}
        </div>
      )}
      <p className="text-muted-foreground px-4 pt-4 text-sm md:px-6 md:pt-5">
        Stars, forks and merged pull requests each day or month, lined up with
        the repository&apos;s rank on Trendshift Trending
      </p>

      <div className="p-4 md:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-2 gap-y-2">
          <p className="text-muted-foreground min-w-0 font-mono text-xs tabular-nums">
            {rangeLabel}
          </p>
          <div className="shrink-0">
            <div
              role="radiogroup"
              aria-label="Activity and trending period"
              className="bg-resting relative inline-grid h-8 auto-cols-fr grid-flow-col gap-0 rounded-lg p-0.75"
            >
              <span
                aria-hidden="true"
                data-slot="segment-thumb"
                className={`bg-segment-thumb shadow-segment-thumb duration-segment ease-out-quart pointer-events-none absolute inset-y-[3px] left-[3px] rounded-md transition-transform motion-reduce:transition-none ${
                  period === "daily" ? "translate-x-0" : "translate-x-full"
                }`}
                style={{ width: "calc((100% - 6px) / 2)" }}
              />
              <button
                type="button"
                role="radio"
                aria-checked={period === "daily"}
                onClick={() => setPeriod("daily")}
                className={`relative inline-flex h-6.5 min-w-0 items-center justify-center rounded-md px-3 text-xs font-medium transition-colors ${
                  period === "daily"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Daily
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={period === "monthly"}
                onClick={() => setPeriod("monthly")}
                className={`relative inline-flex h-6.5 min-w-0 items-center justify-center rounded-md px-3 text-xs font-medium transition-colors ${
                  period === "monthly"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Monthly
              </button>
            </div>
          </div>
        </div>

        <figure className="m-0">
          <div className="pl-10">
            <div className="flex flex-col gap-4 sm:gap-5">
              <SparkPanel
                panel="stars"
                label="Stars"
                total={data.starsTotal}
                periodLabel={periodLabel}
                values={data.stars}
                colorClass="text-stars"
                icon={<Star className="size-3.5" />}
              />
              <SparkPanel
                panel="forks"
                label="Forks"
                total={data.forksTotal}
                periodLabel={periodLabel}
                values={data.forks}
                colorClass="text-forks"
                icon={<GitFork className="size-3.5" />}
              />
              <SparkPanel
                panel="merged_prs"
                label="Merged PRs"
                total={data.prsTotal}
                periodLabel={periodLabel}
                values={data.prs}
                colorClass="text-prs"
                icon={<GitPullRequest className="size-3.5" />}
              />
            </div>

            <p className="relative mt-5 mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="text-sm font-semibold">
                Trendshift Trending
              </span>
              <span className="text-muted-foreground text-xs">
                where the repository ranked each day it made the top 25
              </span>
            </p>
            <div className="relative mt-2">
              <p className="text-foreground mb-1 truncate text-xs font-medium">
                Top 25 overall
              </p>
              <div
                data-row="all"
                className="grid h-6 gap-0.5"
                style={{
                  gridTemplateColumns: `repeat(${data.n}, minmax(0, 1fr))`,
                }}
              >
                {data.ranks.map((rank, i) => (
                  <span
                    key={i}
                    data-rank={rank ?? undefined}
                    className={`flex items-center justify-center overflow-hidden rounded-sm font-mono text-[10px] tabular-nums ${
                      rank
                        ? "bg-primary/15 text-primary font-medium"
                        : "bg-resting"
                    }`}
                    title={rank ? `Rank ${rank}` : "Not trending"}
                  >
                    {rank ? rank : ""}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </figure>
      </div>
    </div>
  );
}
