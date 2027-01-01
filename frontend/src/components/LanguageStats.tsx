import React, { useMemo, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  GitFork,
  Star,
  X,
} from "lucide-react";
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

const SELECT_CLASS =
  "focus-ring border-border/70 bg-background/75 text-foreground hover:border-primary/40 hover:bg-card h-10 w-full appearance-none rounded-xl border py-2 pr-8 pl-9 text-[13px] font-medium transition-all outline-none backdrop-blur-sm";

const CARD =
  "border-border/70 bg-card text-card-foreground rounded-[1.75rem] border shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_28px_64px_-52px_hsl(var(--scrim)/0.42)]";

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
  const Icon = metric === "stars" ? Star : GitFork;

  return (
    <div className={`${CARD} hover:border-primary/25 p-4 transition-colors duration-300 sm:p-6`}>
      <div className="mb-4 flex items-center gap-3">
        <span
          className={`grid size-9 shrink-0 place-items-center rounded-xl ${
            metric === "stars"
              ? "text-stars bg-amber-400/15"
              : "text-forks bg-blue-500/15"
          }`}
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <h3 className="text-foreground text-[15px] font-semibold tracking-[-0.015em]">
            {title}
          </h3>
          <p className="text-muted-foreground truncate text-xs">{subtitle}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-x-2 gap-y-1.5 pb-3">
        {selected.map((s) => (
          <span
            key={s.name}
            className="border-border/60 bg-resting/30 text-muted-foreground inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium"
          >
            <span
              className="inline-block size-2 rounded-full"
              style={{ backgroundColor: s.color }}
            />
            {s.name}
          </span>
        ))}
      </div>
      {selected.length === 0 ? (
        <div className="text-muted-foreground border-border/60 bg-resting/20 flex h-56 items-center justify-center rounded-2xl border border-dashed px-4 text-center text-sm">
          Select at least one language to compare.
        </div>
      ) : hasSeries ? (
        <LineChart stats={selected} labels={labels} metric={metric} />
      ) : (
        <div className="space-y-3 pt-2">
          <div className="space-y-3">
            {selected.map((s) => {
              const val =
                metric === "stars" ? (s.totalStars ?? 0) : (s.totalForks ?? 0);
              const pct = Math.max(2, Math.round((val / maxTotal) * 100));
              return (
                <div key={s.name} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-foreground font-medium">
                      {s.name}{" "}
                      {s.repoCount !== undefined && (
                        <span className="text-muted-foreground font-normal">
                          ({s.repoCount} repos)
                        </span>
                      )}
                    </span>
                    <span className="text-muted-foreground font-mono font-medium tabular-nums">
                      {formatAxis(val)}
                    </span>
                  </div>
                  <div className="bg-resting/70 h-2 w-full overflow-hidden rounded-full">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: s.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-muted-foreground border-border/60 border-t pt-3 text-xs leading-relaxed">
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
      <div className="border-border/70 bg-background/75 focus-within:border-primary/50 focus-within:ring-primary/20 hover:border-primary/40 flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border p-1.5 backdrop-blur-sm transition-all focus-within:ring-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {selectedStats.map((stat) => (
            <span
              key={stat.name}
              className="border-primary/20 bg-primary/[0.07] text-foreground inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium"
            >
              <span
                aria-hidden="true"
                className="inline-block size-2 rounded-full"
                style={{ backgroundColor: stat.color }}
              />
              {stat.name}
              <button
                type="button"
                aria-label={`Remove ${stat.name}`}
                onClick={() => onChange(selected.filter((n) => n !== stat.name))}
                className="text-muted-foreground hover:text-foreground focus-ring ml-0.5 rounded-full p-0.5 transition-colors outline-none"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
          {selected.length === 0 && (
            <span className="text-muted-foreground px-2.5 text-[13px]">
              Select languages...
            </span>
          )}
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-muted-foreground hover:text-foreground focus-ring px-2 text-xs font-medium underline-offset-2 outline-none hover:underline"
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
          className="text-muted-foreground hover:text-foreground border-border/60 focus-ring flex shrink-0 items-center gap-1.5 rounded-r-lg border-l px-2.5 py-2 outline-none"
        >
          <ChevronDown
            className={`size-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          />
        </button>
      </div>
      {open && (
        <div className="border-border/70 bg-card shadow-overlay absolute top-full left-0 z-30 mt-2 max-h-64 w-full overflow-y-auto rounded-2xl border p-1.5">
          {remaining.length === 0 ? (
            <p className="text-muted-foreground px-2.5 py-2 text-xs">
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
                className="hover:bg-accent focus-ring text-foreground flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-medium transition-colors outline-none"
              >
                <span
                  className="inline-block size-2.5 rounded-full"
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
    <div className="animate-fade-in flex flex-col gap-10">
      <section className="mb-0">
        <div className="hero-mesh border-border/70 bg-card relative overflow-hidden rounded-[1.75rem] border px-5 py-6 shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_32px_80px_-56px_hsl(var(--scrim)/0.45)] sm:px-7 sm:py-8">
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
              <BarChart3 className="size-3.5" />
              Language statistics
            </div>
            <h1 className="max-w-3xl text-3xl leading-[1.08] font-bold tracking-[-0.045em] text-balance sm:text-4xl">
              Monthly stars and forks by{" "}
              <span className="font-display text-primary font-normal tracking-[-0.01em] italic">
                programming language
              </span>
            </h1>
            <p className="text-muted-foreground mt-3 max-w-2xl text-sm leading-6 sm:text-[15px]">
              Charts show the monthly stars and forks gained by each
              programming language, aggregated across all repositories tracked
              by Trendshift
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <div className="relative min-w-0 flex-1 sm:w-44 sm:flex-none">
                <CalendarDays className="text-primary pointer-events-none absolute top-1/2 left-3 z-10 size-3.5 -translate-y-1/2" />
                <select
                  aria-label="Month"
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                  className={SELECT_CLASS}
                >
                  {MONTHS_FULL.map((m, i) => (
                    <option key={m} value={i + 1}>
                      {m}
                    </option>
                  ))}
                </select>
                <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
              </div>
              <div className="relative min-w-0 flex-1 sm:w-28 sm:flex-none">
                <select
                  aria-label="Year"
                  name="year-select"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className={SELECT_CLASS}
                >
                  <option value={2026}>2026</option>
                  <option value={2025}>2025</option>
                </select>
                <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 2xl:grid-cols-2">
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
        <div className="px-1">
          <h2 className="text-2xl leading-tight font-bold tracking-[-0.035em] sm:text-3xl">
            Yearly stars and forks{" "}
            <span className="font-display text-primary font-normal tracking-[-0.01em] italic">
              comparison
            </span>{" "}
            by language
          </h2>
          <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed sm:text-[15px]">
            Compare stars and forks across languages throughout the year,
            aggregated across all repositories tracked by Trendshift
          </p>
        </div>

        <div className="mt-5 flex flex-col items-stretch gap-2.5 sm:flex-row sm:flex-wrap sm:items-start">
          <div className="relative w-full sm:w-32">
            <select
              aria-label="Comparison year"
              value={compareYear}
              onChange={(e) => setCompareYear(Number(e.target.value))}
              className="focus-ring border-border/70 bg-background/75 text-foreground hover:border-primary/40 hover:bg-card h-11 w-full appearance-none rounded-xl border py-2 pr-8 pl-3.5 text-[13px] font-semibold transition-all outline-none backdrop-blur-sm"
            >
              <option value={2026}>2026</option>
              <option value={2025}>2025</option>
            </select>
            <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
          </div>
          <div className="w-full sm:min-w-[22rem] sm:flex-1">
            <LanguageMultiSelect
              all={stats}
              selected={selected}
              onChange={setSelected}
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 2xl:grid-cols-2">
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
    </div>
  );
}
