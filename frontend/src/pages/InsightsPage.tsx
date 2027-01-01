import { Link } from "@/components/AppLink";
import { ArrowRight, ChevronRight, Layers } from "lucide-react";
import { Shell } from "@/components/Shell";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

const MONTHS = [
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

const YEARS: Array<{ year: number; months: number }> = [
  { year: 2026, months: 11 },
  { year: 2025, months: 12 },
];

export default function InsightsPage() {
  useDocumentTitle("Open source trends & monthly insights | Trendshift");
  return (
    <Shell>
      <div className="animate-fade-in">
        <div className="hero-mesh border-border/70 bg-card relative mb-6 overflow-hidden rounded-[1.75rem] border px-5 py-6 shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_32px_80px_-56px_hsl(var(--scrim)/0.45)] sm:px-7 sm:py-8">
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
              <Layers className="size-3.5" />
              Monthly insights
            </div>
            <h1 className="max-w-3xl text-3xl leading-[1.08] font-bold tracking-[-0.045em] text-balance sm:text-4xl">
              Open source trends &amp;{" "}
              <span className="font-display text-primary font-normal tracking-[-0.01em] italic">
                monthly insights
              </span>
            </h1>
            <p className="text-muted-foreground mt-3 max-w-2xl text-sm leading-6 sm:text-[15px]">
              Monthly insights on how GitHub stars are distributed across
              topics, which projects are gaining dominance, and how the
              open-source ecosystem is shifting
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5">
          <div className="border-border/70 bg-card text-card-foreground hover:border-primary/30 group relative w-full max-w-2xl overflow-hidden rounded-[1.75rem] border shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_24px_60px_-46px_hsl(var(--scrim)/0.4)] transition-all duration-300 hover:-translate-y-0.5">
            <div
              aria-hidden="true"
              className="from-primary/[0.08] pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b to-transparent"
            />
            <div className="relative p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="from-primary/15 text-primary grid size-10 place-items-center rounded-2xl bg-gradient-to-br to-amber-300/20 shadow-sm">
                  <Layers className="size-4.5" />
                </div>
                <div>
                  <h2 className="text-lg leading-tight font-semibold tracking-[-0.02em]">
                    Fragmentation Index
                  </h2>
                  <p className="text-muted-foreground mt-0.5 text-xs font-medium">
                    Topic concentration report
                  </p>
                </div>
              </div>
              <p className="text-muted-foreground mt-3.5 text-sm leading-6">
                How concentrated or splintered is each topic across GitHub star
                share
              </p>
            </div>

            <div className="border-border/60 bg-resting/20 border-t px-5 py-4 sm:px-6">
              <div className="max-w-xl space-y-3">
                {YEARS.map(({ year, months }) => (
                  <div key={year} className="flex items-start gap-3">
                    <span
                      data-testid="year-label"
                      className="text-primary bg-primary/10 mt-0.5 w-11 shrink-0 rounded-lg py-1 text-center text-xs font-bold tabular-nums"
                    >
                      {year}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {MONTHS.slice(0, months).map((label, i) => {
                        const month = i + 1;
                        const active = year === 2026 && month === 11;
                        return (
                          <Link
                            key={month}
                            href={`/insights/fragmentation/${year}/${month}`}
                            aria-current={active ? "page" : undefined}
                            className={
                              active
                                ? "focus-ring bg-primary text-primary-foreground shadow-[0_6px_14px_-6px_hsl(var(--primary)/0.8)] inline-flex h-7 min-w-9 items-center justify-center rounded-lg px-2 text-xs font-semibold transition-all outline-none"
                                : "focus-ring border-border/70 bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground inline-flex h-7 min-w-9 items-center justify-center rounded-lg border px-2 text-xs font-medium transition-all outline-none hover:-translate-y-px"
                            }
                          >
                            {label}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-border/60 flex items-center justify-between gap-3 border-t px-5 py-3.5 sm:px-6">
              <Link
                href="/insights/fragmentation/2026/11"
                className="btn-primary focus-ring h-9 shrink-0 rounded-xl px-4 text-[13px] whitespace-nowrap outline-none"
              >
                View details
                <ChevronRight className="size-4" />
              </Link>
              <span className="text-muted-foreground hidden shrink-0 items-center gap-1 text-xs font-medium whitespace-nowrap sm:inline-flex">
                November 2026
                <ArrowRight className="size-3.5" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
