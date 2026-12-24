import React, { memo, useId, useMemo, useRef, useState } from "react";
import { GitFork, GitMerge, LineChart, Star } from "lucide-react";
import type {
  RepoActivityDay,
  RepoActivityMonth,
  RepoPlacement,
} from "@/types/trendshift";

type MeasureKey = "stars" | "forks" | "merged_prs";
type PeriodType = "daily" | "monthly";

const MEASURE_ORDER: MeasureKey[] = ["stars", "forks", "merged_prs"];
const MEASURES: Record<
  MeasureKey,
  {
    label: string;
    figure: string;
    signed: boolean;
    stroke: string;
    swatch: string;
    fill: string;
  }
> = {
  stars: {
    label: "Stars",
    figure: "Stars gained",
    signed: true,
    stroke: "stroke-stars",
    swatch: "bg-stars",
    fill: "fill-warning/16",
  },
  forks: {
    label: "Forks",
    figure: "Forks gained",
    signed: true,
    stroke: "stroke-forks",
    swatch: "bg-forks",
    fill: "fill-forks/15",
  },
  merged_prs: {
    label: "Merged PRs",
    figure: "Merged PRs",
    signed: false,
    stroke: "stroke-primary",
    swatch: "bg-primary",
    fill: "fill-primary/15",
  },
};

const MEASURE_ICONS: Record<
  MeasureKey,
  React.ComponentType<{ "aria-hidden"?: boolean; className?: string }>
> = {
  stars: Star,
  forks: GitFork,
  merged_prs: GitMerge,
};

const PERIOD_COPY: Record<
  PeriodType,
  { tickPattern: string; longPattern: string; noun: string; description: string }
> = {
  daily: {
    tickPattern: "MMM d",
    longPattern: "EEE, MMM d, yyyy",
    noun: "day",
    description: "Stars, forks, merged pull requests and Trendshift Trending rank, by day",
  },
  monthly: {
    tickPattern: "MMM yyyy",
    longPattern: "MMMM yyyy",
    noun: "month",
    description:
      "Stars, forks, merged pull requests and best Trendshift Trending rank, by month",
  },
};

const PERIOD_OPTIONS: Array<{ value: PeriodType; label: string }> = [
  { value: "daily", label: "Daily" },
  { value: "monthly", label: "Monthly" },
];

const RANK_LIMIT = 25;
const ALL_LANGUAGES_KEY = "all";

interface PeriodEntry {
  period: string;
  stars: number | null;
  forks: number | null;
  merged_prs: number | null;
}

interface PlacementList {
  key: string;
  label: string;
  ranks: Array<{ period: string; rank: number; days: number }>;
}

interface PlacementCell {
  rank: number;
  days: number;
}

type Column = PeriodEntry & { placings: Array<PlacementCell | null> };

interface AggregatedData {
  columns: Column[];
  rows: Array<{ key: string; label: string }>;
  totals: Record<MeasureKey, number | null>;
}

function formatFigure(measure: MeasureKey, value: number | null): string {
  if (value === null || value === undefined) return "No figure";
  const text = value.toLocaleString("en-US");
  return MEASURES[measure].signed && value >= 0 ? `+${text}` : text;
}

function hasAnyFigure(entry: {
  stars: number | null;
  forks: number | null;
  merged_prs: number | null;
}): boolean {
  return MEASURE_ORDER.some((key) => entry[key] !== null);
}

function sumNullable(values: Array<number | null>): number | null {
  let total = 0;
  let found = false;
  for (const value of values) {
    if (value === null || value === undefined) continue;
    found = true;
    total += value;
  }
  return found ? total : null;
}

function nextDailyPeriod(period: string): string {
  const time = Date.parse(`${period}T00:00:00Z`);
  return new Date(time + 86_400_000).toISOString().slice(0, 10);
}

function nextMonthlyPeriod(period: string): string {
  const [yearRaw, monthRaw] = period.split("-");
  const year = Number(yearRaw);
  const month = Number(monthRaw);
  const index = year * 12 + (month - 1) + 1;
  const nextYear = Math.floor(index / 12);
  const nextMonth = (index % 12) + 1;
  return `${nextYear}-${String(nextMonth).padStart(2, "0")}`;
}

function periodOfPlacement(
  placement: RepoPlacement,
  periodType: PeriodType
): string | null {
  if (!placement.trend_date) return null;
  const time = Date.parse(placement.trend_date);
  if (!Number.isFinite(time)) return null;
  const iso = new Date(time).toISOString();
  return periodType === "daily" ? iso.slice(0, 10) : iso.slice(0, 7);
}

function groupPlacements(
  placements: RepoPlacement[],
  periodType: PeriodType
): PlacementList[] {
  const map = new Map<string, PlacementList>();
  for (const placement of placements) {
    if (!placement.trend_date) continue;
    const period = periodOfPlacement(placement, periodType);
    if (!period) continue;
    const rawLang = (placement.trending_language ?? "").trim();
    const key = rawLang ? rawLang : ALL_LANGUAGES_KEY;
    const label = rawLang ? rawLang : "All languages";
    let list = map.get(key);
    if (!list) {
      list = { key, label, ranks: [] };
      map.set(key, list);
    }
    list.ranks.push({ period, rank: placement.rank, days: 1 });
  }
  return Array.from(map.values());
}

function aggregateData(
  entries: PeriodEntry[],
  placements: RepoPlacement[],
  periodType: PeriodType
): AggregatedData {
  const emptyTotals: Record<MeasureKey, number | null> = {
    stars: null,
    forks: null,
    merged_prs: null,
  };
  if (entries.length === 0) {
    return { columns: [], rows: [], totals: emptyTotals };
  }
  const byPeriod = new Map(entries.map((entry) => [entry.period, entry]));
  const nextPeriod = periodType === "daily" ? nextDailyPeriod : nextMonthlyPeriod;
  const periods: string[] = [entries[0].period];
  while (
    periods[periods.length - 1] < entries[entries.length - 1].period &&
    periods.length < 5000
  ) {
    periods.push(nextPeriod(periods[periods.length - 1]));
  }

  const lists = groupPlacements(placements, periodType).map((list) => {
    const rankMap = new Map<string, PlacementCell>();
    for (const item of list.ranks) {
      const existing = rankMap.get(item.period);
      if (existing) {
        rankMap.set(item.period, {
          rank: Math.min(existing.rank, item.rank),
          days: existing.days + 1,
        });
      } else {
        rankMap.set(item.period, { rank: item.rank, days: 1 });
      }
    }
    return {
      list,
      placings: periods.map((period) => rankMap.get(period) ?? null),
    };
  });
  const activeLists = lists.filter(({ placings }) =>
    placings.some((placing) => placing !== null)
  );

  const columns: Column[] = periods.map((period, index) => {
    const entry = byPeriod.get(period);
    return {
      period,
      stars: entry?.stars ?? null,
      forks: entry?.forks ?? null,
      merged_prs: entry?.merged_prs ?? null,
      placings: activeLists.map(({ placings }) => placings[index]),
    };
  });

  return {
    columns,
    rows: activeLists.map(({ list }) => ({
      key: list.key,
      label: list.label,
    })),
    totals: {
      stars: sumNullable(entries.map((entry) => entry.stars)),
      forks: sumNullable(entries.map((entry) => entry.forks)),
      merged_prs: sumNullable(entries.map((entry) => entry.merged_prs)),
    },
  };
}

function formatWithPattern(
  period: string,
  pattern: string,
  periodType: PeriodType
): string {
  try {
    if (periodType === "monthly") {
      const [yearRaw, monthRaw] = period.split("-");
      const year = Number(yearRaw);
      const month = Number(monthRaw);
      const date = new Date(Date.UTC(year, month - 1, 1));
      return new Intl.DateTimeFormat("en-US", {
        month: pattern.includes("MMMM") ? "long" : "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(date);
    }
    const date = new Date(`${period}T00:00:00Z`);
    if (!Number.isFinite(date.getTime())) return period;
    const options: Intl.DateTimeFormatOptions =
      pattern === "EEE, MMM d, yyyy"
        ? { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }
        : { month: "short", day: "numeric", timeZone: "UTC" };
    return new Intl.DateTimeFormat("en-US", options).format(date);
  } catch {
    return period;
  }
}

function formatRangeLabel(
  firstPeriod: string,
  lastPeriod: string,
  periodType: PeriodType
): string {
  const nbsp = "\u00A0";
  const enDash = "\u2013";
  const normalize = (value: string) => value.replaceAll(" ", nbsp);
  if (periodType === "monthly") {
    if (firstPeriod === lastPeriod) {
      return normalize(formatWithPattern(firstPeriod, "MMMM yyyy", "monthly"));
    }
    return `${normalize(formatWithPattern(firstPeriod, "MMM yyyy", "monthly"))} ${enDash} ${normalize(
      formatWithPattern(lastPeriod, "MMM yyyy", "monthly")
    )}`;
  }
  const firstDate = new Date(`${firstPeriod}T00:00:00Z`);
  const lastDate = new Date(`${lastPeriod}T00:00:00Z`);
  const firstYear = firstDate.getUTCFullYear();
  const lastYear = lastDate.getUTCFullYear();
  const firstShort = formatWithPattern(firstPeriod, "MMM d", "daily");
  const lastShort = formatWithPattern(lastPeriod, "MMM d", "daily");
  let firstLabel: string;
  let lastLabel: string;
  if (firstYear === lastYear) {
    firstLabel = firstShort;
    lastLabel = `${lastShort}, ${lastYear}`;
  } else {
    firstLabel = `${firstShort}, ${firstYear}`;
    lastLabel = `${lastShort}, ${lastYear}`;
  }
  if (firstPeriod === lastPeriod) {
    return normalize(`${firstShort}, ${firstYear}`);
  }
  const range = `${firstLabel} ${enDash} ${lastLabel}`;
  return range
    .split(" ")
    .map((part) => (part === enDash ? enDash : part))
    .join(nbsp);
}

function formatPlacement(placing: PlacementCell | null, periodType: PeriodType): string {
  if (!placing) return "Not trending";
  if (periodType === "monthly") {
    return `Best #${placing.rank} \u00B7 ${placing.days} ${placing.days === 1 ? "day" : "days"}`;
  }
  return `#${placing.rank}`;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function pct(value: number, count: number): string {
  return `${(value / count) * 100}%`;
}

interface CurvePoint {
  x: number;
  y: number;
}

function pointFor(index: number, value: number, axisTop: number): CurvePoint {
  return {
    x: index + 0.5,
    y: 100 - (Math.max(0, value) / axisTop) * 100,
  };
}

function buildCurvePath(points: CurvePoint[]): string {
  if (points.length === 0) return "";
  const first = points[0];
  let d = `M${round2(first.x)} ${round2(first.y)}`;
  if (points.length === 1) return d;
  const deltas = points.slice(1).map((point, index) => {
    const prev = points[index];
    return (point.y - prev.y) / (point.x - prev.x);
  });
  const tangents = points.map((_, index) => {
    if (index === 0) return deltas[0];
    if (index === deltas.length) return deltas[deltas.length - 1];
    const before = deltas[index - 1];
    const after = deltas[index];
    if (before * after <= 0) return 0;
    return (2 * before * after) / (before + after);
  });
  const segments = points.slice(1).map((point, index) => {
    const prev = points[index];
    const length = (point.x - prev.x) / 3;
    return `C${round2(prev.x + length)} ${round2(prev.y + tangents[index] * length)} ${round2(
      point.x - length
    )} ${round2(point.y - tangents[index + 1] * length)} ${round2(point.x)} ${round2(point.y)}`;
  });
  return [d, ...segments].join(" ");
}

interface CurveRun {
  start: number;
  points: CurvePoint[];
  line: string;
  area: string;
}

function buildRuns(
  values: Array<number | null>,
  axisTop: number
): CurveRun[] {
  const runs: CurveRun[] = [];
  let start = 0;
  let current: CurvePoint[] = [];
  const flush = () => {
    if (current.length === 0) return;
    const line = buildCurvePath(current);
    const first = current[0];
    const last = current[current.length - 1];
    runs.push({
      start,
      points: current,
      line,
      area: `${line} L${round2(last.x)} 100 L${round2(first.x)} 100 Z`,
    });
    current = [];
  };
  values.forEach((value, index) => {
    if (value === null || value === undefined) {
      flush();
      return;
    }
    if (current.length === 0) start = index;
    current.push(pointFor(index, value, axisTop));
  });
  flush();
  return runs;
}

interface AxisInfo {
  max: number;
  step: number;
  ticks: number[];
}

function buildAxis(values: Array<number | null>): AxisInfo {
  const finite = values.filter((value): value is number => typeof value === "number");
  const maxValue = Math.max(0, ...finite);
  const max = Math.max(1, maxValue);
  const rawStep = max / 3;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const stepBase = [1, 2, 5, 10].find((m) => m * magnitude >= rawStep) ?? 10;
  const step = Math.max(1, stepBase * magnitude);
  const ticks = Array.from(
    { length: Math.ceil(max / step) + 1 },
    (_, index) => index * step
  );
  return { max, step, ticks };
}

const compactNumberFormat = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function PanelHeading({
  measure,
  total,
  span,
}: {
  measure: MeasureKey;
  total: number | null;
  span: string;
}) {
  const { label, stroke } = MEASURES[measure];
  const Icon = MEASURE_ICONS[measure];
  return (
    <p className="relative mb-1.5 flex items-center gap-1.5 text-xs leading-5 font-medium">
      <Icon aria-hidden className={`size-3.5 shrink-0 ${stroke}`} />
      {label}{" "}
      <span className="font-mono font-semibold tabular-nums">
        {formatFigure(measure, total)}
      </span>{" "}
      <span className="text-muted-foreground font-normal">{span}</span>
    </p>
  );
}

function PanelAxis({ axis }: { axis: number[] }) {
  const top = axis[axis.length - 1] || 1;
  return (
    <div
      aria-hidden
      data-axis
      className="pointer-events-none absolute inset-y-0 right-full w-10"
    >
      {axis.map((tick) => (
        <span
          key={tick}
          className="text-muted-foreground absolute right-2 translate-y-1/2 font-mono text-xs tabular-nums"
          style={{ bottom: `${(tick / top) * 100}%` }}
        >
          {compactNumberFormat.format(tick)}
        </span>
      ))}
    </div>
  );
}

function PointDot({
  measure,
  point,
  count,
}: {
  measure: MeasureKey;
  point: CurvePoint;
  count: number;
}) {
  return (
    <span
      className={`ring-card pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ${MEASURES[measure].swatch}`}
      style={{ left: pct(point.x, count), top: `${point.y}%` }}
    />
  );
}

function PanelPlot({
  panel,
  count,
}: {
  panel: Panel;
  count: number;
}) {
  const { measure, values, axis } = panel;
  const { stroke, fill } = MEASURES[measure];
  const top = axis.ticks[axis.ticks.length - 1] || 1;
  const runs = buildRuns(values, top);

  let peakIndex: number | null = null;
  const peakValue = Math.max(0, ...values.map((value) => value ?? 0));
  if (peakValue !== 0) {
    const index = values.findIndex((value) => value === peakValue);
    if (index !== -1) peakIndex = index;
  }
  const peakPoint =
    peakIndex !== null
      ? pointFor(peakIndex, values[peakIndex] ?? 0, top)
      : null;

  return (
    <>
      <PanelAxis axis={axis.ticks} />
      {axis.ticks.map((tick) => (
        <span
          key={tick}
          className={`absolute inset-x-0 h-px ${tick === 0 ? "bg-border" : "bg-border/50"}`}
          style={{ bottom: `${(tick / top) * 100}%` }}
        />
      ))}
      <svg
        viewBox={`0 0 ${count} 100`}
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible"
      >
        <g data-curve={measure}>
          {runs.map((run) => (
            <g key={run.start} data-curve-run={run.start}>
              <path d={run.area} className={fill} />
              <path
                d={run.line}
                className={`${stroke} fill-none`}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          ))}
        </g>
      </svg>
      {runs
        .filter((run) => run.points.length === 1)
        .map((run) => (
          <PointDot
            key={run.start}
            measure={measure}
            point={run.points[0]}
            count={count}
          />
        ))}
      {peakIndex !== null && peakPoint && (
        <>
          <PointDot measure={measure} point={peakPoint} count={count} />
          <span
            data-peak={peakIndex}
            className="text-foreground pointer-events-none absolute -translate-y-1/2 font-mono text-xs font-semibold tabular-nums"
            style={{
              top: `${peakPoint.y}%`,
              ...(peakIndex < count / 2
                ? { left: `calc(${pct(peakIndex + 0.5, count)} + 10px)` }
                : { right: `calc(${pct(count - peakIndex - 0.5, count)} + 10px)` }),
            }}
          >
            {(values[peakIndex] ?? 0).toLocaleString("en-US")}
          </span>
        </>
      )}
    </>
  );
}

interface Panel {
  measure: MeasureKey;
  values: Array<number | null>;
  axis: AxisInfo;
}

function PanelView({
  panel,
  total,
  span,
  count,
  hovered,
}: {
  panel: Panel;
  total: number | null;
  span: string;
  count: number;
  hovered: number | null;
}) {
  const hoveredValue = hovered === null ? null : panel.values[hovered] ?? null;
  const top = panel.axis.ticks[panel.axis.ticks.length - 1] || 1;
  return (
    <div data-panel={panel.measure}>
      <PanelHeading measure={panel.measure} total={total} span={span} />
      <div className="relative h-16 sm:h-20">
        <PanelPlot panel={panel} count={count} />
        {hovered !== null && hoveredValue !== null && (
          <PointDot
            measure={panel.measure}
            point={pointFor(hovered, hoveredValue, top)}
            count={count}
          />
        )}
      </div>
    </div>
  );
}

function TrendingStrip({
  columns,
  rows,
  period,
}: {
  columns: Column[];
  rows: AggregatedData["rows"];
  period: PeriodType;
}) {
  const gridStyle = {
    gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))`,
  };
  return (
    <>
      <p className="relative mt-5 mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="text-sm font-semibold">Trendshift Trending</span>
        <span className="text-muted-foreground text-xs">
          {period === "daily"
            ? "where the repository ranked each day it made the top 25"
            : "the best rank each month, on any day it made the top 25"}
        </span>
      </p>
      {rows.length === 0 && (
        <p className="text-muted-foreground relative text-xs">
          Not in the Trendshift top 25 in this period
        </p>
      )}
      {rows.map((row, rowIndex) => (
        <div
          key={row.key}
          className={`relative ${rowIndex === 0 ? "mt-2" : "mt-4"}`}
        >
          <p className="text-foreground mb-1 truncate text-xs font-medium">
            {row.key === ALL_LANGUAGES_KEY
              ? `Top ${RANK_LIMIT} overall`
              : `Top ${RANK_LIMIT} in ${row.label}`}
          </p>
          <div data-row={row.key} className="grid h-6 gap-0.5" style={gridStyle}>
            {columns.map((column, columnIndex) => {
              const placing = column.placings[rowIndex];
              if (!placing) {
                return <span key={column.period} className="bg-resting rounded-sm" />;
              }
              return (
                <span
                  key={column.period}
                  data-rank={placing.rank}
                  className={`@container flex items-center justify-center rounded-sm font-mono text-[10px] tabular-nums ${
                    placing.rank === 1
                      ? "bg-accent-foreground text-accent font-bold"
                      : "bg-ranked text-accent-foreground font-medium"
                  }`}
                >
                  <span className="@max-[15px]:hidden">{placing.rank}</span>
                </span>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
}

function TickLabels({
  ticks,
}: {
  ticks: Array<{ key: string; left: string; label: string; hideOnMobile: boolean }>;
}) {
  return (
    <div className="relative mt-2 h-5">
      {ticks.map((tick) => (
        <span
          key={tick.key}
          className={`text-muted-foreground absolute top-0 -translate-x-1/2 text-xs whitespace-nowrap tabular-nums ${
            tick.hideOnMobile ? "max-sm:hidden" : ""
          }`}
          style={{ left: tick.left }}
        >
          {tick.label}
        </span>
      ))}
    </div>
  );
}

interface Readout {
  title: string;
  rows: Array<{ key: string; label: string; value: string }>;
}

function Tooltip({
  readout,
  index,
  count,
}: {
  readout: Readout;
  index: number;
  count: number;
}) {
  const fromRight = index >= count / 2;
  const distance = fromRight
    ? pct(count - index, count)
    : pct(index + 1, count);
  return (
    <div
      className={`pointer-events-none absolute inset-x-0 top-2 z-10 flex ${
        fromRight ? "flex-row-reverse" : ""
      }`}
    >
      <div
        className="min-w-0"
        style={{
          marginLeft: fromRight ? undefined : `min(calc(${distance} + 8px), 100%)`,
          marginRight: fromRight ? `min(calc(${distance} + 8px), 100%)` : undefined,
          minWidth: "min(11rem, 100%)",
          maxWidth: "100%",
        }}
      >
        <div
          role="tooltip"
          className="bg-popover text-popover-foreground shadow-overlay inline-block max-w-full rounded-lg border px-3 py-2 text-xs"
        >
          <p className="text-foreground mb-1.5 font-medium">{readout.title}</p>
          <dl className="flex flex-col gap-1">
            {readout.rows.map((row) => (
              <div
                key={row.key}
                className="flex flex-wrap items-center justify-between gap-x-4"
              >
                <dt className="text-muted-foreground">{row.label}</dt>
                <dd className="text-foreground ml-auto font-mono font-medium whitespace-nowrap tabular-nums">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}

function ScreenReaderTable({
  data,
  period,
  measures,
}: {
  data: AggregatedData;
  period: PeriodType;
  measures: MeasureKey[];
}) {
  return (
    <div className="sr-only">
      <table>
        <caption>{PERIOD_COPY[period].description}</caption>
        <thead>
          <tr>
            <th scope="col">{period === "daily" ? "Day" : "Month"}</th>
            {measures.map((measure) => (
              <th key={measure} scope="col">
                {MEASURES[measure].figure}
              </th>
            ))}
            {data.rows.map((row) => (
              <th key={row.key} scope="col">
                {row.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.columns.map((column) => (
            <tr key={column.period}>
              <th scope="row">
                {formatWithPattern(
                  column.period,
                  PERIOD_COPY[period].longPattern,
                  period
                )}
              </th>
              {measures.map((measure) => (
                <td key={measure}>{formatFigure(measure, column[measure])}</td>
              ))}
              {column.placings.map((placing, index) => (
                <td key={data.rows[index].key}>
                  {formatPlacement(placing, period)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            {measures.map((measure) => (
              <td key={measure}>{formatFigure(measure, data.totals[measure])}</td>
            ))}
            {data.rows.map((row) => (
              <td key={row.key} />
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function InsightHint({
  hintId,
  step,
  readout,
}: {
  hintId: string;
  step: string;
  readout: Readout | null;
}) {
  return (
    <>
      <span id={hintId} className="sr-only">
        The left and right arrow keys step from {step} to {step}; Home and End go to
        the first and the last
      </span>
      <p aria-live="polite" className="sr-only">
        {readout
          ? `${readout.title}: ${readout.rows
              .map((row) => `${row.label} ${row.value}`)
              .join(", ")}`
          : ""}
      </p>
    </>
  );
}

function SegmentedPeriodToggle({
  value,
  options,
  onChange,
}: {
  value: PeriodType;
  options: Array<{ value: PeriodType; label: string }>;
  onChange: (value: PeriodType) => void;
}) {
  const activeIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  );
  return (
    <div className="shrink-0">
      <div
        role="radiogroup"
        aria-label="Activity and trending period"
        className="bg-resting relative inline-grid h-8 auto-cols-fr grid-flow-col gap-0 rounded-lg p-0.75"
      >
        <span
          aria-hidden="true"
          className="bg-segment-thumb shadow-segment-thumb duration-segment ease-out-quart pointer-events-none absolute inset-y-[3px] left-[3px] rounded-md transition-transform motion-reduce:transition-none"
          style={{
            width: `calc((100% - 6px) / ${options.length})`,
            transform: `translateX(${activeIndex * 100}%)`,
          }}
        />
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              data-state={active ? "on" : "off"}
              onClick={() => onChange(option.value)}
              className="text-muted-foreground hover:text-foreground data-[state=on]:text-foreground relative inline-flex h-6.5 min-w-0 items-center justify-center gap-1.5 rounded-md bg-transparent px-3 text-xs transition-colors hover:bg-transparent data-[state=on]:bg-transparent data-[state=on]:hover:bg-transparent data-[state=on]:hover:text-foreground"
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ActivityChart({
  dailyActivities,
  monthlyActivities,
  placements,
}: {
  dailyActivities: RepoActivityDay[];
  monthlyActivities: RepoActivityMonth[];
  placements: RepoPlacement[];
}) {
  const aggregated = useMemo(() => {
    const safePlacements = Array.isArray(placements) ? placements : [];
    const dailyEntries: PeriodEntry[] = dailyActivities
      .flatMap((entry) => {
        if (!entry.date) return [];
        const time = Date.parse(entry.date);
        if (!Number.isFinite(time)) return [];
        const normalized = {
          stars: entry.stars ?? null,
          forks: entry.forks ?? null,
          merged_prs: entry.merged_prs ?? null,
        };
        if (!hasAnyFigure(normalized)) return [];
        return [
          {
            period: new Date(time).toISOString().slice(0, 10),
            ...normalized,
          },
        ];
      })
      .sort((a, b) => a.period.localeCompare(b.period));
    const monthlyEntries: PeriodEntry[] = monthlyActivities
      .flatMap((entry) => {
        const normalized = {
          stars: entry.stars ?? null,
          forks: entry.forks ?? null,
          merged_prs: entry.merged_prs ?? null,
        };
        if (!hasAnyFigure(normalized)) return [];
        return [
          {
            period: `${entry.year}-${String(entry.month).padStart(2, "0")}`,
            ...normalized,
          },
        ];
      })
      .sort((a, b) => a.period.localeCompare(b.period));
    return {
      daily: aggregateData(dailyEntries, safePlacements, "daily"),
      monthly: aggregateData(monthlyEntries, safePlacements, "monthly"),
    };
  }, [dailyActivities, monthlyActivities, placements]);

  const options = PERIOD_OPTIONS.filter(
    (option) => aggregated[option.value].columns.length > 0
  );
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodType>("daily");
  const period: PeriodType = options.some((option) => option.value === selectedPeriod)
    ? selectedPeriod
    : options[0]?.value ?? "daily";
  const data = aggregated[period];

  const measures = useMemo(
    () => MEASURE_ORDER.filter((measure) => data.totals[measure] !== null),
    [data]
  );

  const hintId = useId();
  const count = data.columns.length;
  const [active, setActive] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const activeIndex =
    active === null || count === 0
      ? null
      : Math.min(count - 1, Math.max(0, active));

  const plotRef = useRef<HTMLDivElement | null>(null);
  const clampIndexFromClientX = (clientX: number): number => {
    const rect = plotRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || count === 0) return 0;
    const ratio = (clientX - rect.left) / rect.width;
    return Math.min(count - 1, Math.max(0, Math.floor(ratio * count)));
  };

  const panels: Panel[] = useMemo(
    () =>
      measures.map((measure) => {
        const values = data.columns.map((column) => column[measure]);
        return {
          measure,
          values,
          axis: buildAxis(values),
        };
      }),
    [data, measures]
  );

  const ticks = useMemo(() => {
    const stepEvery = Math.max(1, Math.ceil(count / 8));
    return data.columns.flatMap((column, index) =>
      index % stepEvery === 0
        ? [
            {
              key: column.period,
              left: pct(index + 0.5, count),
              label: formatWithPattern(column.period, PERIOD_COPY[period].tickPattern, period),
              hideOnMobile: index % 2 === 1,
            },
          ]
        : []
    );
  }, [count, data.columns, period]);

  const readout: Readout | null = useMemo(() => {
    if (activeIndex === null) return null;
    const column = data.columns[activeIndex];
    if (!column) return null;
    return {
      title: formatWithPattern(column.period, PERIOD_COPY[period].longPattern, period),
      rows: [
        ...measures.map((measure) => ({
          key: measure,
          label: MEASURES[measure].figure,
          value: formatFigure(measure, column[measure]),
        })),
        ...data.rows.map((row, index) => ({
          key: row.key,
          label:
            row.key === ALL_LANGUAGES_KEY
              ? `Top ${RANK_LIMIT} overall`
              : `Top ${RANK_LIMIT} in ${row.label}`,
          value: formatPlacement(column.placings[index], period),
        })),
      ],
    };
  }, [activeIndex, data, measures, period]);

  if (options.length === 0) {
    return (
      <div
        role="alert"
        className="border-primary flex flex-col items-center gap-1.5 rounded-lg border border-dashed px-4 py-10 text-center"
      >
        <span className="bg-resting text-muted-foreground flex size-9 items-center justify-center rounded-full">
          <LineChart className="size-4" />
        </span>
        <p className="text-foreground mt-1 text-sm font-medium">
          Data is not available yet
        </p>
        <p className="text-muted-foreground max-w-md text-sm">
          The stars, forks and merged pull requests this repository gains each
          day and each month will appear here once available
        </p>
      </div>
    );
  }

  const noun = PERIOD_COPY[period].noun;
  const span = `in ${count.toLocaleString("en-US")} ${count === 1 ? noun : `${noun}s`}`;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-x-2">
        <p className="text-muted-foreground min-w-0 font-mono text-xs tabular-nums">
          {formatRangeLabel(
            data.columns[0].period,
            data.columns[data.columns.length - 1].period,
            period
          )}
        </p>
        {options.length > 1 && (
          <SegmentedPeriodToggle
            value={period}
            options={options}
            onChange={setSelectedPeriod}
          />
        )}
      </div>

      <figure className="m-0">
        <div className="pl-10">
          <div
            ref={plotRef}
            role="img"
            aria-label={PERIOD_COPY[period].description}
            aria-describedby={hintId}
            tabIndex={0}
            className="focus-ring relative touch-pan-y rounded-sm outline-none"
            onPointerMove={(event) => setActive(clampIndexFromClientX(event.clientX))}
            onPointerDown={(event) => setActive(clampIndexFromClientX(event.clientX))}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") setActive(null);
            }}
            onFocus={() => {
              setFocused(true);
              setActive((prev) => (prev === null ? count - 1 : prev));
            }}
            onBlur={() => {
              setFocused(false);
              setActive(null);
            }}
            onKeyDown={(event) => {
              if (count === 0) return;
              if (event.key === "ArrowLeft") {
                event.preventDefault();
                setActive((prev) =>
                  prev === null ? count - 1 : Math.max(0, Math.min(count - 1, prev) - 1)
                );
              } else if (event.key === "ArrowRight") {
                event.preventDefault();
                setActive((prev) =>
                  prev === null ? 0 : Math.min(count - 1, Math.max(0, prev) + 1)
                );
              } else if (event.key === "Home") {
                event.preventDefault();
                setActive(0);
              } else if (event.key === "End") {
                event.preventDefault();
                setActive(count - 1);
              }
            }}
          >
            {activeIndex !== null && (
              <span
                data-hovered-column={activeIndex}
                className="bg-foreground/5 pointer-events-none absolute top-0 bottom-7 rounded-sm"
                style={{
                  left: `calc(${pct(activeIndex, count)} - 3px)`,
                  width: `calc(${pct(1, count)} + 6px)`,
                }}
              />
            )}
            <div className="flex flex-col gap-4 sm:gap-5">
              {panels.map((panel) => (
                <PanelView
                  key={panel.measure}
                  panel={panel}
                  total={data.totals[panel.measure]}
                  span={span}
                  count={count}
                  hovered={activeIndex}
                />
              ))}
            </div>
            <TrendingStrip columns={data.columns} rows={data.rows} period={period} />
            <TickLabels ticks={ticks} />
            {activeIndex !== null && readout && (
              <Tooltip readout={readout} index={activeIndex} count={count} />
            )}
          </div>
          <InsightHint
            hintId={hintId}
            step={noun}
            readout={focused ? readout : null}
          />
        </div>
        <ScreenReaderTable data={data} period={period} measures={measures} />
      </figure>

      <ul className="text-muted-foreground mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 pl-10 text-xs">
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="bg-accent-foreground text-accent flex size-4 items-center justify-center rounded-sm font-mono text-[10px] font-bold"
          >
            1
          </span>
          #1 on the list
        </li>
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="bg-ranked text-accent-foreground flex size-4 items-center justify-center rounded-sm font-mono text-[10px] font-medium"
          >
            7
          </span>
          {period === "daily" ? "Rank that day" : "Best rank that month"}
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="bg-resting size-4 rounded-sm" />
          Not trending
        </li>
      </ul>
    </div>
  );
}
