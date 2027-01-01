import { useEffect, useState } from "react";
import { Link } from "@/components/AppLink";
import {
  ArrowUpRight,
  Braces,
  Check,
  Plug,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { Shell } from "@/components/Shell";
import { useDocumentTitle } from "@/lib/useDocumentTitle";
import { SignalUpgrade } from "@/components/SignalUpgrade";
import { useAppState } from "@/components/AppStateProvider";
import { getSignalAccess } from "@/services/api";
import type { SignalAccess } from "@/types/trendshift";

const HEATING_UP = [
  [
    "AI penetration testing",
    "12 of its 68 projects at least doubled their stars, forks or Trending days",
  ],
  [
    "AI agent sandboxes",
    "6 of its 68 projects at least doubled their downloads",
  ],
  [
    "Apple silicon virtual machines",
    "4 of its 43 projects took off for the first time",
  ],
];

const ALTERNATIVES = [
  ["nightly-labs/openbot", "First took off 19 Oct, now at 9,646 stars"],
  ["simplexai-labs/linger", "First took off 16 Nov, now at 3,358 stars"],
  ["androoAGI/starnet", "First took off 21 Sep, now at 1,910 stars"],
];

const SHIPPING = [
  [
    "TencentCloud/CubeSandbox",
    "11 new features and 17 improvements, among them restart policies for crashed sandboxes",
  ],
  [
    "boxlite-ai/boxlite",
    "12 new features, 8 improvements and 4 breaking changes, among them GitHub CI listeners",
  ],
  [
    "e2b-dev/E2B",
    "6 new features, 3 improvements and 3 breaking changes, among them resizable templates",
  ],
];

function ExampleCard({
  panelLabel,
  items,
  mono,
}: {
  panelLabel: string;
  items: string[][];
  mono?: boolean;
}) {
  return (
    <div
      data-slot="surface"
      data-variant="list"
      className="border-border/70 bg-resting/20 overflow-hidden rounded-2xl border"
    >
      <p className="text-muted-foreground border-border/60 bg-card/60 border-b px-4 py-2.5 text-[10px] font-bold tracking-[0.14em] uppercase">
        {panelLabel}
      </p>
      <ul role="list" className="divide-border/50 divide-y">
        {items.map(([title, desc]) => (
          <li
            key={title}
            className="flex flex-col gap-0.5 px-4 py-3.5 text-sm"
          >
            <span
              translate={mono ? "no" : undefined}
              className={
                mono
                  ? "font-mono text-xs font-semibold"
                  : "text-[14px] font-semibold tracking-[-0.01em]"
              }
            >
              {title}
            </span>
            <span className="text-muted-foreground text-[13px] leading-relaxed tabular-nums">
              {desc}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const WAYS = [
  {
    icon: Braces,
    title: "API",
    body: (
      <>
        REST with your API key, for your code and your agent.{" "}
        <a
          href="https://api.trendshift.io/docs"
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary focus-ring inline-flex items-center gap-1 font-medium whitespace-nowrap hover:underline hover:underline-offset-4"
        >
          API reference
          <span className="sr-only"> (opens in new tab)</span>
          <ArrowUpRight className="size-3.5" />
        </a>
      </>
    ),
  },
  {
    icon: Plug,
    title: "MCP server",
    badge: "Coming soon",
    body: <>Add Trendshift to Claude, ChatGPT or Cursor</>,
  },
  {
    icon: Sparkles,
    title: "AI search",
    body: (
      <>
        Describe what you need on trendshift.io and get repositories that fit
      </>
    ),
  },
];

export default function SignalPage() {
  useDocumentTitle("Trendshift Signal — API & MCP for open-source trends | Trendshift");
  const { user } = useAppState();
  const [access, setAccess] = useState<SignalAccess | null>(null);

  useEffect(() => {
    if (!user) {
      setAccess(null);
      return;
    }
    let cancelled = false;
    getSignalAccess()
      .then((result) => {
        if (!cancelled) setAccess(result);
      })
      .catch(() => {
        if (!cancelled) setAccess(null);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const adminFreeAccess = Boolean(access?.has_access && access?.is_admin);

  return (
    <Shell variant="standalone">
      <div className="max-w-360 animate-fade-in mx-auto px-4 pt-8 pb-4 sm:px-6 sm:pt-12 lg:px-8 lg:pb-6">
        <div className="mx-auto max-w-5xl">
          <div className="flex max-w-5xl flex-col gap-12">
            <div className="hero-mesh border-border/70 bg-card relative overflow-hidden rounded-[2rem] border px-5 py-7 shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_32px_80px_-56px_hsl(var(--scrim)/0.45)] sm:px-8 sm:py-9">
              <div
                aria-hidden="true"
                className="bg-primary/10 pointer-events-none absolute -top-24 -right-16 size-64 rounded-full blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-28 left-1/3 size-56 rounded-full bg-amber-400/10 blur-3xl"
              />
              <div className="relative grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_23rem]">
                <header>
                  <div className="border-primary/20 bg-card/75 text-primary mb-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase shadow-sm backdrop-blur">
                    <Zap className="size-3.5" />
                    API · MCP · AI search
                  </div>
                  <h1 className="text-4xl leading-[1.02] font-bold tracking-[-0.05em] text-balance sm:text-5xl">
                    Trendshift{" "}
                    <span className="font-display text-primary font-normal tracking-[-0.01em] italic">
                      Signal
                    </span>
                  </h1>
                  <p className="text-muted-foreground mt-4 max-w-xl text-[15px] leading-relaxed text-pretty sm:text-base">
                    To catch the signal behind the open source trends, power
                    your AI with Trendshift intelligence from 300K+ tracked
                    repositories
                  </p>
                  <div className="mt-6 flex flex-wrap gap-2">
                    {[
                      "300K+ tracked repos",
                      "Weekly momentum data",
                      "Built for AI agents",
                    ].map((chip) => (
                      <span
                        key={chip}
                        className="border-border/70 bg-card/70 text-muted-foreground inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium shadow-sm backdrop-blur"
                      >
                        <span
                          aria-hidden="true"
                          className="bg-primary size-1.5 rounded-full"
                        />
                        {chip}
                      </span>
                    ))}
                  </div>
                </header>

                <section
                  data-slot="surface"
                  data-variant="list"
                  className="border-border/70 bg-card text-card-foreground scroll-mt-24 overflow-hidden rounded-[1.75rem] border shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_28px_60px_-44px_hsl(var(--scrim)/0.5)]"
                  id="subscribe"
                  aria-label="Signal plan"
                >
                  {adminFreeAccess ? (
                    <div className="px-5 pt-5 pb-1 sm:px-6 sm:pt-6">
                      <p className="flex items-baseline gap-1.5">
                        <span className="font-display text-primary text-4xl leading-none font-normal">
                          Free
                        </span>
                        <span className="text-muted-foreground text-sm">
                          admin access
                        </span>
                      </p>
                      <p className="text-primary mt-2 inline-flex items-center gap-1.5 text-xs font-medium">
                        <ShieldCheck className="size-3.5" />
                        Administrator account — verified by backend
                      </p>
                    </div>
                  ) : (
                    <div className="px-5 pt-5 pb-1 sm:px-6 sm:pt-6">
                      <span className="text-muted-foreground text-[10px] font-bold tracking-[0.16em] uppercase">
                        Signal plan
                      </span>
                      <p className="mt-1 flex items-baseline gap-1.5">
                        <span className="font-display text-primary text-5xl leading-none font-normal tabular-nums">
                          $9
                        </span>
                        <span className="text-muted-foreground text-sm font-medium">
                          /month
                        </span>
                      </p>
                    </div>
                  )}
                  <ul
                    role="list"
                    className="divide-border/50 divide-y px-5 pt-2 pb-4 sm:px-6"
                  >
                    <li className="flex items-start gap-2.5 py-2.5 text-sm">
                      <span className="bg-primary/10 text-primary mt-0.5 grid size-5 shrink-0 place-items-center rounded-md">
                        <Check className="size-3.5" />
                      </span>
                      <span className="text-foreground min-w-0 flex-1">
                        API access to Trendshift intelligence
                      </span>
                      <a
                        href="https://api.trendshift.io/docs"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary focus-ring inline-flex items-center gap-1 rounded-sm text-xs font-semibold whitespace-nowrap hover:underline hover:underline-offset-4"
                      >
                        API docs
                        <span className="sr-only"> (opens in new tab)</span>
                        <ArrowUpRight className="size-3.5" />
                      </a>
                    </li>
                    <li className="flex items-start gap-2.5 py-2.5 text-sm">
                      <span className="bg-primary/10 text-primary mt-0.5 grid size-5 shrink-0 place-items-center rounded-md">
                        <Check className="size-3.5" />
                      </span>
                      <span className="text-foreground min-w-0 flex-1">
                        AI search on trendshift.io
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5 py-2.5 text-sm">
                      <span className="bg-resting text-muted-foreground mt-0.5 grid size-5 shrink-0 place-items-center rounded-md">
                        <Check className="size-3.5" />
                      </span>
                      <span className="text-muted-foreground min-w-0 flex-1">
                        MCP server access to Trendshift intelligence
                      </span>
                      <span className="border-border/70 bg-resting/60 text-muted-foreground rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap">
                        Coming soon
                      </span>
                    </li>
                  </ul>
                  {adminFreeAccess ? (
                    <div className="border-border/60 bg-resting/30 flex flex-col gap-2 border-t px-5 py-5 sm:px-6">
                      <p className="text-foreground inline-flex items-center gap-2 text-sm font-medium">
                        <ShieldCheck className="text-primary size-4 shrink-0" />
                        Signal access active
                      </p>
                      <p className="text-muted-foreground text-xs leading-relaxed">
                        Signal is free for administrator accounts. Access is
                        authorized by the Trendshift backend using ADMIN_EMAILS,
                        with no subscription required.
                      </p>
                    </div>
                  ) : (
                    <SignalUpgrade />
                  )}
                </section>
              </div>
            </div>

            <section>
              <div>
                <h2 className="max-w-2xl text-2xl leading-tight font-bold tracking-[-0.035em] text-balance sm:text-3xl">
                  Let your AI agent answer the open-source questions a web
                  search can&apos;t
                </h2>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed sm:text-[15px]">
                  Give it a Signal API key, then ask. Three real answers from 22
                  November 2026
                </p>
              </div>

              <div className="mt-5 flex flex-col gap-4">
                <article className="border-border/70 bg-card hover:border-primary/25 grid gap-5 rounded-[1.75rem] border p-5 shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_24px_56px_-48px_hsl(var(--scrim)/0.45)] transition-colors duration-300 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:gap-8">
                  <div>
                    <h3 className="text-lg leading-snug font-semibold tracking-[-0.02em] text-pretty sm:text-xl">
                      Which areas of open source are heating up?
                    </h3>
                    <p className="text-muted-foreground mt-2 max-w-md text-sm leading-relaxed">
                      Trendshift groups repositories that do the same job into
                      spaces and counts how each member moves every week. No web
                      page lists them
                    </p>
                  </div>
                  <ExampleCard
                    panelLabel="9–15 November 2026"
                    items={HEATING_UP}
                  />
                </article>

                <article className="border-border/70 bg-card hover:border-primary/25 grid gap-5 rounded-[1.75rem] border p-5 shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_24px_56px_-48px_hsl(var(--scrim)/0.45)] transition-colors duration-300 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:gap-8">
                  <div>
                    <h3 className="text-lg leading-snug font-semibold tracking-[-0.02em] text-pretty sm:text-xl">
                      What new alternatives to OpenJarvis are taking off?
                    </h3>
                    <p className="text-muted-foreground mt-2 max-w-md text-sm leading-relaxed">
                      Web search finds the projects someone already wrote about.
                      Signal finds every close alternative and the week it first
                      took off
                    </p>
                  </div>
                  <ExampleCard
                    panelLabel="Alternatives that first took off since September 2026, stars on 22 November 2026"
                    items={ALTERNATIVES}
                    mono
                  />
                </article>

                <article className="border-border/70 bg-card hover:border-primary/25 grid gap-5 rounded-[1.75rem] border p-5 shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_24px_56px_-48px_hsl(var(--scrim)/0.45)] transition-colors duration-300 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:gap-8">
                  <div>
                    <h3 className="text-lg leading-snug font-semibold tracking-[-0.02em] text-pretty sm:text-xl">
                      What are AI agent sandboxes shipping?
                    </h3>
                    <p className="text-muted-foreground mt-2 max-w-md text-sm leading-relaxed">
                      Release notes sit on hundreds of GitHub pages. Signal reads
                      every one and sorts each change into new, improved and
                      breaking
                    </p>
                  </div>
                  <ExampleCard
                    panelLabel="9–15 November 2026"
                    items={SHIPPING}
                    mono
                  />
                </article>
              </div>
            </section>

            <div
              data-slot="surface"
              data-variant="list"
              className="border-border/70 bg-card text-card-foreground overflow-hidden rounded-[1.75rem] border shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_24px_56px_-48px_hsl(var(--scrim)/0.4)]"
            >
              <ul
                role="list"
                aria-label="Ways to use Signal"
                className="divide-border/60 grid divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0"
              >
                {WAYS.map(({ icon: Icon, title, badge, body }) => (
                  <li key={title} className="p-5 sm:p-6">
                    <div className="flex items-center gap-2.5">
                      <span className="from-primary/15 text-primary grid size-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br to-amber-300/20">
                        <Icon className="size-4" />
                      </span>
                      <p className="text-[15px] font-semibold tracking-[-0.015em]">
                        {title}
                      </p>
                      {badge && (
                        <span className="border-border/70 bg-resting/60 text-muted-foreground ml-auto rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap">
                          {badge}
                        </span>
                      )}
                    </div>
                    <p className="text-muted-foreground mt-2.5 text-sm leading-relaxed">
                      {body}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <section
                id="cancellation"
                className="border-border/70 bg-card scroll-mt-24 rounded-[1.75rem] border p-5 shadow-[0_1px_2px_hsl(var(--scrim)/0.03)] sm:p-6"
              >
                <h2 className="text-lg font-semibold tracking-[-0.02em]">
                  Cancellation policy
                </h2>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                  Cancel anytime from your billing page. Your access continues
                  to the end of the current billing period: Stripe finalizes
                  the cancellation at period end, and you are not charged
                  again.
                </p>
              </section>
              <section
                id="subscription-terms"
                className="border-border/70 bg-card scroll-mt-24 rounded-[1.75rem] border p-5 shadow-[0_1px_2px_hsl(var(--scrim)/0.03)] sm:p-6"
              >
                <h2 className="text-lg font-semibold tracking-[-0.02em]">
                  Subscription terms
                </h2>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                  The Signal API is licensed for your own products and
                  analysis. Re-distributing or reselling the API raw data to
                  other people or companies is not permitted. Read the full{" "}
                  <Link
                    className="text-primary font-medium hover:underline hover:underline-offset-4"
                    href="/tos#subscriptions"
                  >
                    subscription terms
                  </Link>
                  .
                </p>
              </section>
            </div>

            <p className="text-muted-foreground text-sm">
              Want to reach developers rather than query them?{" "}
              <Link
                className="text-primary font-medium hover:underline hover:underline-offset-4"
                href="/advertise"
              >
                Advertise on Trendshift
              </Link>
            </p>
          </div>
        </div>
      </div>
    </Shell>
  );
}
