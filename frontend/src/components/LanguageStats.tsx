import React, { useMemo, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import type { LanguageStat } from "@/types/trendshift";

export type { LanguageStat };

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const MONTHS_FULL = [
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

function formatAxis(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(v >= 10_000_000 ? 0 : 1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(v >= 100_000 ? 0 : 1)}K`;
  return `${Math.round(v)}`;
}

function LineChart({
  stats,
  labels,
  metric,
}: {
  stats: LanguageStat[];
  labels: string[];
  metric: "stars" | "forks";
}) {
  const [hover, setHover] = useState<number | null>(null);
  const series = stats.map((s) => ({
    stat: s,
    values: metric === "stars" ? s.monthlyStars : s.monthlyForks,
  }));
  const W = 640;
  const H = 220;
  const pad = { left: 44, right: 12, top: 14, bottom: 26 };
  const max = Math.max(1, ...series.flatMap((s) => s.values)) * 1.1;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const x = (i: number) =>
    pad.left + (i * (W - pad.left - pad.right)) / Math.max(1, labels.length - 1);
  const y = (v: number) => pad.top + (1 - v / max) * (H - pad.top - pad.bottom);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-56 w-full overflow-visible"
      role="img"
      aria-label={`${metric} by language`}
      onMouseLeave={() => setHover(null)}
    >
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={pad.left}
            x2={W - pad.right}
            y1={y(max * t)}
            y2={y(max * t)}
            stroke="currentColor"
            className={t === 0 ? "text-border" : "text-border/50"}
            strokeWidth={1}
          />
          <text
            x={pad.left - 8}
            y={y(max * t) + 3}
            textAnchor="end"
            className="fill-muted-foreground font-mono text-[10px]"
          >
            {formatAxis(max * t)}
          </text>
        </g>
      ))}
      {labels.map((label, i) => (
        <text
          key={label + i}
          x={x(i)}
          y={H - 8}
          textAnchor="middle"
          className="fill-muted-foreground font-mono text-[10px]"
        >
          {label}
        </text>
      ))}
      {series.map(({ stat, values }) => (
        <polyline
          key={stat.name}
          fill="none"
          stroke={stat.color}
          strokeWidth={2.25}
          strokeLinecap="round"
          strokeLinejoin="round"
          points={values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
        />
      ))}
      {hover !== null &&
        series.map(({ stat, values }) => (
          <circle
            key={stat.name}
            cx={x(hover)}
            cy={y(values[hover])}
            r={4}
            fill={stat.color}
            className="ring-card"
          />
        ))}
      {labels.map((_, i) => (
        <rect
          key={i}
          x={x(i) - W / labels.length / 2}
          y={pad.top}
          width={W / labels.length}
          height={H - pad.top - pad.bottom}
          fill="transparent"
          onMouseEnter={() => setHover(i)}
        />
      ))}
      {hover !== null && (
        <line
          x1={x(hover)}
          x2={x(hover)}
          y1={pad.top}
          y2={H - pad.bottom}
          stroke="currentColor"
          className="text-border"
          strokeDasharray="3 3"
        />
      )}
    </svg>
  );
}

function ChartCard({
  title,
  subtitle,
  selected,
  labels,
  metric,
}: {
  title: string;
  subtitle: string;
  selected: LanguageStat[];
  labels: string[];
  metric: "stars" | "forks";
}) {
  const hasSeries = selected.some((s) =>
    (metric === "stars" ? s.monthlyStars : s.monthlyForks).length > 0
  );
  const maxTotal = Math.max(
    1,
    ...selected.map((s) =>
      metric === "stars" ? (s.totalStars ?? 0) : (s.totalForks ?? 0)
    )
  );

  return (
    <div className="bg-card text-card-foreground border-border rounded-lg border p-4 sm:p-5">
      <div className="mb-3">
        <h3 className="text-foreground text-sm font-semibold">{title}</h3>
        <p className="text-muted-foreground text-xs">{subtitle}</p>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 pb-2">
        {selected.map((s) => (
          <span
            key={s.name}
            className="text-muted-foreground inline-flex items-center gap-1.5 text-xs"
          >
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: s.color }}
            />
            {s.name}
          </span>
        ))}
      </div>
      {selected.length === 0 ? (
        <div className="text-muted-foreground flex h-56 items-center justify-center text-sm">
          Select at least one language to compare.
        </div>
      ) : hasSeries ? (
        <LineChart stats={selected} labels={labels} metric={metric} />
      ) : (
        <div className="space-y-3 pt-2">
          <div className="space-y-2.5">
            {selected.map((s) => {
              const val =
                metric === "stars" ? (s.totalStars ?? 0) : (s.totalForks ?? 0);
              const pct = Math.max(2, Math.round((val / maxTotal) * 100));
              return (
                <div key={s.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-foreground font-medium">
                      {s.name}{" "}
                      {s.repoCount !== undefined && (
                        <span className="text-muted-foreground font-normal">
                          ({s.repoCount} repos)
                        </span>
                      )}
                    </span>
                    <span className="text-muted-foreground font-mono">
                      {formatAxis(val)}
                    </span>
                  </div>
                  <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: s.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-muted-foreground border-border border-t pt-2 text-xs">
            Monthly time-series history is not yet available; showing live
            aggregated {metric} from tracked repositories.
          </p>
        </div>
      )}
    </div>
  );
}

function LanguageMultiSelect({
  all,
  selected,
  onChange,
}: {
  all: LanguageStat[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const selectedStats = selected
    .map((name) => all.find((l) => l.name === name))
    .filter((s): s is LanguageStat => Boolean(s));
  const remaining = all.filter((l) => !selected.includes(l.name));

  return (
    <div className="relative">
      <div className="border-input bg-background focus-within:ring-primary/40 flex min-h-10 w-full items-center justify-between gap-2 rounded-md border p-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {selectedStats.map((stat) => (
            <span
              key={stat.name}
              className="border-foreground/10 text-foreground bg-card text-label inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5"
            >
              {stat.name}
              <button
                type="button"
                aria-label={`Remove ${stat.name}`}
                onClick={() => onChange(selected.filter((n) => n !== stat.name))}
                className="text-muted-foreground hover:text-foreground rounded-sm p-0.5"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-muted-foreground hover:text-foreground px-2 text-xs underline-offset-2 hover:underline"
            >
              Clear all
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle language list"
          aria-expanded={open}
          className="text-muted-foreground hover:text-foreground flex shrink-0 items-center gap-1.5 border-l px-2 py-1.5"
        >
          <ChevronDown
            className={`size-4 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>
      </div>
      {open && (
        <div className="bg-card border-border absolute top-full left-0 z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-md border p-1 shadow-lg">
          {remaining.length === 0 ? (
            <p className="text-muted-foreground px-2 py-1.5 text-xs">
              All languages selected
            </p>
          ) : (
            remaining.map((lang) => (
              <button
                key={lang.name}
                type="button"
                onClick={() => {
                  onChange([...selected, lang.name]);
                  setOpen(false);
                }}
                className="hover:bg-accent text-foreground flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm"
              >
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: lang.color }}
                />
                {lang.name}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export function LanguageStats({ stats }: { stats: LanguageStat[] }) {
  const [month, setMonth] = useState(12);
  const [year, setYear] = useState(2026);
  const [compareYear, setCompareYear] = useState(2026);
  const defaultSelected = useMemo(() => {
    const preferred = ["Python", "TypeScript", "Go", "Rust"];
    const names = preferred.filter((n) => stats.some((s) => s.name === n));
    if (names.length >= 4) return names;
    return [...names, ...stats.map((s) => s.name)].slice(0, 4);
  }, [stats]);
  const [selected, setSelected] = useState<string[]>(defaultSelected);

  const selectedStats = selected
    .map((name) => stats.find((l) => l.name === name))
    .filter((s): s is LanguageStat => Boolean(s));

  return (
    <>
      <section className="mb-12">
        <h1 className="text-title md:text-headline mb-1.5">
          Monthly stars and forks by programming language
        </h1>
        <p className="text-muted-foreground text-sm">
          Charts show the monthly stars and forks gained by each programming
          language, aggregated across all repositories tracked by Trendshift
        </p>

        <div className="mt-6">
          <div className="inline-flex gap-3">
            <div className="relative">
              <select
                aria-label="Month"
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="focus-ring border-input bg-background hover:border-primary/40 h-8 min-w-35 appearance-none rounded-md border px-3 pr-8 text-sm"
              >
                {MONTHS_FULL.map((m, i) => (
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
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="focus-ring border-input bg-background hover:border-primary/40 h-8 min-w-30 appearance-none rounded-md border px-3 pr-8 text-sm"
              >
                <option value={2026}>2026</option>
                <option value={2025}>2025</option>
              </select>
              <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 2xl:grid-cols-2">
          <ChartCard
            title="Stars"
            subtitle={`Monthly stars by language · ${MONTHS_FULL[month - 1]} ${year}`}
            selected={selectedStats}
            labels={MONTHS_SHORT.map((m, i) => (i + 1 === month ? m : m))}
            metric="stars"
          />
          <ChartCard
            title="Forks"
            subtitle={`Monthly forks by language · ${MONTHS_FULL[month - 1]} ${year}`}
            selected={selectedStats}
            labels={MONTHS_SHORT}
            metric="forks"
          />
        </div>
      </section>

      <section className="mb-0">
        <h2 className="text-title md:text-headline mb-1.5">
          Yearly stars and forks comparison by language
        </h2>
        <p className="text-muted-foreground text-sm">
          Compare stars and forks across languages throughout the year,
          aggregated across all repositories tracked by Trendshift
        </p>

        <div className="mt-6 flex flex-wrap items-start gap-3">
          <div className="relative">
            <select
              aria-label="Comparison year"
              value={compareYear}
              onChange={(e) => setCompareYear(Number(e.target.value))}
              className="focus-ring border-input bg-background hover:border-primary/40 h-10 appearance-none rounded-md border px-3 pr-8 text-sm font-semibold sm:min-w-30"
            >
              <option value={2026}>2026</option>
              <option value={2025}>2025</option>
            </select>
            <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
          </div>
          <div className="w-full sm:w-auto sm:min-w-[22rem] sm:flex-1">
            <LanguageMultiSelect
              all={stats}
              selected={selected}
              onChange={setSelected}
            />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 2xl:grid-cols-2">
          <ChartCard
            title="Stars"
            subtitle={`Yearly stars by language · ${compareYear}`}
            selected={selectedStats}
            labels={MONTHS_SHORT}
            metric="stars"
          />
          <ChartCard
            title="Forks"
            subtitle={`Yearly forks by language · ${compareYear}`}
            selected={selectedStats}
            labels={MONTHS_SHORT}
            metric="forks"
          />
        </div>
      </section>
    </>
  );
}
