import { Link } from "@/components/AppLink";
import { ArrowUpRight, Sparkles } from "lucide-react";

export function SignalFeaturedStrip({ className }: { className?: string } = {}) {
  return (
    <section aria-label="Featured" className={className ?? "hidden lg:block"}>
      <div className="mb-2.5 flex items-center justify-between gap-3 px-0.5">
        <span className="border-border/70 bg-card/70 text-muted-foreground inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-[0.16em] uppercase shadow-sm backdrop-blur">
          <Sparkles className="text-primary size-3" />
          Featured
        </span>
        <Link
          className="text-primary focus-ring inline-flex items-center gap-1 rounded-sm text-xs font-semibold underline-offset-4 outline-none hover:underline"
          href="/advertise"
        >
          Advertise to 300K+ monthly visitors
          <ArrowUpRight className="size-3.5" />
        </Link>
      </div>
      <div className="overflow-hidden">
        <div
          data-testid="featured-strip-track"
          className="grid auto-cols-[minmax(13.5rem,1fr)] grid-flow-col gap-3"
        >
          <a
            href="https://github.com/GetBusbar/busbar?utm_source=trendshift.io"
            target="_blank"
            rel="sponsored"
            className="group bg-card focus-visible:outline-ring before:bg-sky-500/[0.12] hover:before:bg-sky-500/[0.2] hover:border-sky-500/50 relative isolate flex min-w-0 flex-col gap-2 overflow-hidden rounded-2xl border border-sky-500/30 px-4 py-3.5 shadow-[0_1px_2px_hsl(var(--scrim)/0.03)] transition-all duration-300 before:absolute before:inset-0 before:-z-10 before:transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 hover:-translate-y-0.5"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="ring-border/60 group-hover:ring-sky-500/40 bg-background flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-sm ring-1 transition-shadow">
                <img
                  src="/sponsors/busbar.png"
                  alt="Busbar"
                  className="size-5 object-contain"
                />
              </div>
              <span className="text-foreground min-w-0 flex-1 truncate text-sm leading-snug font-semibold">
                Busbar
              </span>
              <span className="text-muted-foreground group-hover:bg-sky-500/15 group-hover:text-sky-700 dark:group-hover:text-sky-300 grid size-6 shrink-0 place-items-center rounded-full transition-colors">
                <ArrowUpRight className="size-3.5" />
              </span>
            </div>
            <div className="min-w-0">
              <p className="mb-1 text-[11px] leading-4.5 font-semibold">
                <span className="rounded-md bg-sky-500/15 px-1.5 py-0.5 text-sky-800 dark:text-sky-200">
                  AI control plane
                </span>
              </p>
              <p className="text-muted-foreground text-xs leading-relaxed text-pretty">
                Control what AI can do before it acts
              </p>
            </div>
          </a>

          <a
            href="https://github.com/maximhq/bifrost?utm_source=trendshift.io"
            target="_blank"
            rel="sponsored"
            className="group bg-card focus-visible:outline-ring before:bg-violet-500/[0.12] hover:before:bg-violet-500/[0.2] hover:border-violet-500/50 relative isolate flex min-w-0 flex-col gap-2 overflow-hidden rounded-2xl border border-violet-500/30 px-4 py-3.5 shadow-[0_1px_2px_hsl(var(--scrim)/0.03)] transition-all duration-300 before:absolute before:inset-0 before:-z-10 before:transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 hover:-translate-y-0.5"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="ring-border/60 group-hover:ring-violet-500/40 bg-background flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-sm ring-1 transition-shadow">
                <img
                  src="/sponsors/bifrost.png"
                  alt="Bifrost"
                  className="size-5 object-contain"
                />
              </div>
              <span className="text-foreground min-w-0 flex-1 truncate text-sm leading-snug font-semibold">
                Bifrost
              </span>
              <span className="text-muted-foreground group-hover:bg-violet-500/15 group-hover:text-violet-700 dark:group-hover:text-violet-300 grid size-6 shrink-0 place-items-center rounded-full transition-colors">
                <ArrowUpRight className="size-3.5" />
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-muted-foreground text-xs leading-relaxed text-pretty">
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
