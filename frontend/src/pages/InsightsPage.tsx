import { Link } from "@/components/AppLink";
import { ChevronRight, Layers } from "lucide-react";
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
      <div>
        <h1 className="text-title md:text-headline mb-1.5">
          Open source trends &amp; monthly insights
        </h1>
        <p className="text-muted-foreground text-sm">
          Monthly insights on how GitHub stars are distributed across topics,
          which projects are gaining dominance, and how the open-source
          ecosystem is shifting
        </p>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          <div className="bg-card text-card-foreground border-border max-w-xl overflow-hidden rounded-lg border">
            <div className="p-5">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 text-primary flex h-8 w-8 items-center justify-center rounded-md">
                  <Layers className="size-4" />
                </div>
                <h2 className="text-lg font-semibold">Fragmentation Index</h2>
              </div>
              <p className="text-muted-foreground mt-2 text-sm">
                How concentrated or splintered is each topic across GitHub star
                share
              </p>
            </div>

            <div className="border-border border-t px-5 py-3">
              <div className="mt-3 max-w-xl space-y-2">
                {YEARS.map(({ year, months }) => (
                  <div key={year} className="flex items-baseline gap-3">
                    <span
                      data-testid="year-label"
                      className="text-muted-foreground w-10 shrink-0 text-sm font-medium"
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
                                ? "text-primary text-sm font-semibold"
                                : "text-muted-foreground hover:text-foreground text-sm"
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

            <div className="border-border border-t px-5 py-3">
              <Link
                href="/insights/fragmentation/2026/11"
                className="text-primary hover:text-primary-hover inline-flex items-center gap-1 text-sm font-medium"
              >
                View details
                <ChevronRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
