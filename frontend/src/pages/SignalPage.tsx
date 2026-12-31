import { useEffect, useState } from "react";
import { Link } from "@/components/AppLink";
import { ArrowUpRight, Check, ShieldCheck } from "lucide-react";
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
      className="bg-card text-card-foreground border-border overflow-hidden rounded-lg border"
    >
      <p className="bg-band text-muted-foreground border-border text-label border-b px-4 py-2">
        {panelLabel}
      </p>
      <ul role="list" className="divide-border divide-y">
        {items.map(([title, desc]) => (
          <li key={title} className="flex flex-col gap-0.5 px-4 py-3 text-sm">
            <span
              translate={mono ? "no" : undefined}
              className={
                mono ? "font-mono text-xs font-medium" : "font-medium"
              }
            >
              {title}
            </span>
            <span className="text-muted-foreground tabular-nums">{desc}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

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
      <div className="max-w-360 mx-auto px-4 pt-12 pb-4 sm:px-6 sm:pt-16 lg:px-8 lg:pb-6">
        <div className="mx-auto max-w-5xl">
          <div className="flex max-w-5xl flex-col gap-12">
            <div className="grid items-center gap-10 md:grid-cols-[minmax(0,1fr)_22rem]">
              <header>
                <h1 className="text-display text-balance">Trendshift Signal</h1>
                <p className="text-muted-foreground mt-4 max-w-xl text-base leading-relaxed text-pretty">
                  To catch the signal behind the open source trends, power your
                  AI with Trendshift intelligence from 300K+ tracked
                  repositories
                </p>
              </header>

              <section
                data-slot="surface"
                data-variant="list"
                className="bg-card text-card-foreground border-border scroll-mt-24 overflow-hidden rounded-lg border"
                id="subscribe"
                aria-label="Signal plan"
              >
                {adminFreeAccess ? (
                  <div className="px-6 pt-6 pb-1">
                    <p className="flex items-baseline gap-1.5">
                      <span className="text-display font-semibold">Free</span>
                      <span className="text-muted-foreground text-sm">admin access</span>
                    </p>
                    <p className="text-primary mt-1 inline-flex items-center gap-1.5 text-xs font-medium">
                      <ShieldCheck className="size-3.5" />
                      Administrator account — verified by backend
                    </p>
                  </div>
                ) : (
                  <p className="flex items-baseline gap-1.5 px-6 pt-6 pb-1">
                    <span className="text-display font-mono font-semibold tabular-nums">
                      $9
                    </span>
                    <span className="text-muted-foreground text-sm">/month</span>
                  </p>
                )}
                <ul
                  role="list"
                  className="divide-border/60 divide-y px-6 pt-3 pb-5"
                >
                  <li className="flex items-start gap-2.5 py-2.5 text-sm">
                    <Check className="text-primary mt-0.5 size-4 shrink-0" />
                    <span className="text-foreground min-w-0 flex-1">
                      API access to Trendshift intelligence
                    </span>
                    <a
                      href="https://api.trendshift.io/docs"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary focus-ring inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap hover:underline hover:underline-offset-4"
                    >
                      API docs
                      <span className="sr-only"> (opens in new tab)</span>
                      <ArrowUpRight className="size-3.5" />
                    </a>
                  </li>
                  <li className="flex items-start gap-2.5 py-2.5 text-sm">
                    <Check className="text-primary mt-0.5 size-4 shrink-0" />
                    <span className="text-foreground min-w-0 flex-1">
                      AI search on trendshift.io
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 py-2.5 text-sm">
                    <Check className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                    <span className="text-muted-foreground min-w-0 flex-1">
                      MCP server access to Trendshift intelligence
                    </span>
                    <span className="bg-muted text-muted-foreground rounded-sm px-1.5 py-0.5 text-xs font-medium whitespace-nowrap">
                      Coming soon
                    </span>
                  </li>
                </ul>
                {adminFreeAccess ? (
                  <div className="bg-band border-border flex flex-col gap-2 border-t px-6 py-5">
                    <p className="text-foreground inline-flex items-center gap-2 text-sm font-medium">
                      <ShieldCheck className="text-primary size-4 shrink-0" />
                      Signal access active
                    </p>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      Signal is free for administrator accounts. Access is authorized by the
                      Trendshift backend using ADMIN_EMAILS, with no subscription required.
                    </p>
                  </div>
                ) : (
                  <SignalUpgrade />
                )}
              </section>
            </div>

            <section>
              <div>
                <h2 className="text-title md:text-headline mb-1.5">
                  Let your AI agent answer the open-source questions a web
                  search can&apos;t
                </h2>
                <div className="text-muted-foreground text-sm">
                  Give it a Signal API key, then ask. Three real answers from 22
                  November 2026
                </div>
              </div>

              <div className="border-border mt-3 border-t">
                <article className="border-border grid gap-4 border-b py-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:gap-10">
                  <div>
                    <h3 className="text-title text-pretty">
                      Which areas of open source are heating up?
                    </h3>
                    <p className="text-muted-foreground mt-1.5 max-w-md text-sm leading-relaxed">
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

                <article className="border-border grid gap-4 border-b py-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:gap-10">
                  <div>
                    <h3 className="text-title text-pretty">
                      What new alternatives to OpenJarvis are taking off?
                    </h3>
                    <p className="text-muted-foreground mt-1.5 max-w-md text-sm leading-relaxed">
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

                <article className="border-border grid gap-4 border-b py-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:gap-10">
                  <div>
                    <h3 className="text-title text-pretty">
                      What are AI agent sandboxes shipping?
                    </h3>
                    <p className="text-muted-foreground mt-1.5 max-w-md text-sm leading-relaxed">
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
              className="bg-card text-card-foreground border-border overflow-hidden rounded-lg border"
            >
              <ul
                role="list"
                aria-label="Ways to use Signal"
                className="divide-border grid divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0"
              >
                <li className="p-5">
                  <p className="font-semibold">API</p>
                  <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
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
                  </p>
                </li>
                <li className="p-5">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    MCP server
                    <span className="bg-muted text-muted-foreground rounded-sm px-1.5 py-0.5 text-xs font-medium whitespace-nowrap">
                      Coming soon
                    </span>
                  </p>
                  <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
                    Add Trendshift to Claude, ChatGPT or Cursor
                  </p>
                </li>
                <li className="p-5">
                  <p className="font-semibold">AI search</p>
                  <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
                    Describe what you need on trendshift.io and get
                    repositories that fit
                  </p>
                </li>
              </ul>
            </div>

            <div className="border-border border-t pt-8">
              <div className="grid gap-10 sm:grid-cols-2">
                <section id="cancellation" className="scroll-mt-24">
                  <h2 className="text-lg font-semibold">Cancellation policy</h2>
                  <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                    Cancel anytime from your billing page. Your access continues
                    to the end of the current billing period: Stripe finalizes
                    the cancellation at period end, and you are not charged
                    again.
                  </p>
                </section>
                <section id="subscription-terms" className="scroll-mt-24">
                  <h2 className="text-lg font-semibold">Subscription terms</h2>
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
