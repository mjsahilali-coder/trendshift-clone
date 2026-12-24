import { Link } from "@/components/AppLink";
import { ArrowUpRight } from "lucide-react";

export function SignalFeaturedStrip({ className }: { className?: string } = {}) {
  return (
    <section aria-label="Featured" className={className ?? "hidden lg:block"}>
      <div className="mb-2 flex items-center justify-between gap-3 px-0.5">
        <span className="text-muted-foreground text-xs font-medium">
          Featured
        </span>
        <Link
          className="text-secondary-foreground inline-flex items-center gap-1 text-xs font-medium underline-offset-3 hover:underline"
          href="/advertise"
        >
          Advertise to 300K+ monthly visitors
          <ArrowUpRight className="size-3.5" />
        </Link>
      </div>
      <div className="overflow-hidden">
        <div
          data-testid="featured-strip-track"
          className="grid auto-cols-[minmax(12.5rem,1fr)] grid-flow-col gap-3"
        >
          <a
            href="https://github.com/GetBusbar/busbar?utm_source=trendshift.io"
            target="_blank"
            rel="sponsored"
            className="group bg-card focus-visible:outline-ring before:bg-sky-500/15 hover:before:bg-sky-500/25 relative isolate flex min-w-0 flex-col gap-1.5 overflow-hidden rounded-lg border border-sky-500/35 px-3.5 py-3 transition-colors before:absolute before:inset-0 before:-z-10 before:transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2"
          >
            <div className="flex min-w-0 items-center gap-2">
              <div className="ring-border/60 group-hover:ring-ring/30 flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-md bg-background ring-1 transition-shadow">
                <img
                  src="/sponsors/busbar.png"
                  alt="Busbar"
                  className="h-4 w-4 object-contain"
                />
              </div>
              <span className="text-foreground min-w-0 text-sm leading-snug font-semibold">
                Busbar
              </span>
              <ArrowUpRight className="text-muted-foreground size-3.5 shrink-0" />
            </div>
            <div className="min-w-0">
              <p className="mt-0.5 -ml-1.25 mb-1 text-[11px] leading-4.5 font-medium text-balance">
                <span className="box-decoration-clone rounded-sm bg-sky-500/18 px-1.25 py-px text-sky-800 dark:text-sky-200">
                  AI control plane
                </span>
              </p>
              <p className="text-foreground mt-0.5 text-xs leading-normal text-pretty">
                Control what AI can do before it acts
              </p>
            </div>
          </a>

          <a
            href="https://github.com/maximhq/bifrost?utm_source=trendshift.io"
            target="_blank"
            rel="sponsored"
            className="group bg-card focus-visible:outline-ring before:bg-violet-500/15 hover:before:bg-violet-500/25 relative isolate flex min-w-0 flex-col gap-1.5 overflow-hidden rounded-lg border border-violet-500/35 px-3.5 py-3 transition-colors before:absolute before:inset-0 before:-z-10 before:transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2"
          >
            <div className="flex min-w-0 items-center gap-2">
              <div className="ring-border/60 group-hover:ring-ring/30 flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-md bg-background ring-1 transition-shadow">
                <img
                  src="/sponsors/bifrost.png"
                  alt="Bifrost"
                  className="h-4 w-4 object-contain"
                />
              </div>
              <span className="text-foreground min-w-0 text-sm leading-snug font-semibold">
                Bifrost
              </span>
              <ArrowUpRight className="text-muted-foreground size-3.5 shrink-0" />
            </div>
            <div className="min-w-0">
              <p className="text-foreground mt-0.5 text-xs leading-normal text-pretty">
                Fastest Enterprise AI Gateway for Routing, Governing, and
                Securing all your AI Traffic
              </p>
            </div>
          </a>
        </div>
      </div>
    </section>
  );
}
