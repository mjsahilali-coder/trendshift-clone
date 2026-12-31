import { Link } from "@/components/AppLink";
import { ArrowUpRight, Check, X } from "lucide-react";
import { Shell } from "@/components/Shell";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

const GOOD_FIT = [
  "SaaS",
  "Developer tools",
  "APIs and platforms",
  "Cloud and infrastructure",
  "AI and ML tools",
  "Databases and data",
  "Security and DevOps",
  "Open source projects",
  "Developer education",
  "Tech hiring",
];

const NOT_FIT = [
  "Adult content",
  "Betting and gambling",
  "Crypto and token sales",
  "High-interest loans",
  "Misleading or deceptive claims",
];

const REQUIRED = [
  ["Your expected number of clicks or your budget", ""],
  ["Your logo and a short description", " of the product or project"],
  ["The click target URL", " you want the ad to point to"],
  ["Your preferred campaign start date", " or let us know if you want it live as soon as possible"],
];

function TrafficDots() {
  return (
    <div className="mb-3 flex items-center gap-1.5">
      <span className="size-2 rounded-full bg-red-400" />
      <span className="size-2 rounded-full bg-amber-400" />
      <span className="size-2 rounded-full bg-emerald-400" />
    </div>
  );
}

export default function AdvertisePage() {
  useDocumentTitle("Advertise to 300K+ tech audiences | Trendshift");
  return (
    <Shell variant="standalone">
      <div className="max-w-360 mx-auto px-4 pt-12 pb-4 sm:px-6 sm:pt-16 lg:px-8 lg:pb-6">
        <div className="mx-auto max-w-5xl">
          <div className="flex max-w-5xl flex-col gap-12">
            <section className="mb-0 max-w-2xl">
              <h1 className="text-display text-balance">
                Advertise on Trendshift
              </h1>
              <p className="text-muted-foreground mt-4 leading-relaxed text-pretty">
                Trendshift is where 300K+ tech audiences a month watch what is
                trending in open source. We place your product natively in those
                pages: the trending feed and the sidebar, so it reaches them
                right when they are choosing what to build with next
              </p>
              <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                Base stats: 1,600 to 2,200 clicks per campaign/month
              </p>
            </section>

            <section>
              <h2 className="text-title md:text-headline mb-1.5">
                Where your ad appears
              </h2>
              <p className="text-muted-foreground text-sm">
                Two shared placements, woven into the pages audiences read
              </p>

              <div className="mt-8 space-y-6">
                <div className="bg-card text-card-foreground border-border grid items-center gap-6 rounded-lg border p-6 sm:grid-cols-2 sm:gap-10 sm:p-8">
                  <div>
                    <h3 className="text-foreground text-lg font-medium">
                      Sidebar
                    </h3>
                    <p className="text-primary mt-1.5 text-sm font-medium">
                      The top-right sidebar on most pages, and a strip on every
                      repository page, above its charts
                    </p>
                    <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                      A shared placement that rotates across 5 slots, so several
                      campaigns run side by side
                    </p>
                  </div>
                  <div className="border-border bg-muted/40 overflow-hidden rounded-xl border p-4">
                    <TrafficDots />
                    <div className="flex gap-3">
                      <div className="min-w-0 flex-1 space-y-2">
                        {[1, 2, 3, 4].map((n) => (
                          <div
                            key={n}
                            className="bg-card border-border flex items-center gap-2 rounded-lg border px-3 py-2.5"
                          >
                            <span className="bg-muted text-muted-foreground flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px]">
                              {n}
                            </span>
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="bg-foreground/15 h-2 w-2/3 rounded" />
                              <div className="bg-foreground/10 h-1.5 w-full rounded" />
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="hidden w-full shrink-0 sm:block sm:w-40">
                        <div className="ring-ring/40 bg-primary/5 flex items-center gap-2.5 rounded-lg p-2.5 ring-2">
                          <div className="bg-primary/15 h-8 w-8 shrink-0 rounded-md" />
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="bg-foreground/20 h-2 w-16 rounded" />
                            <div className="bg-foreground/10 h-1.5 w-full rounded" />
                          </div>
                        </div>
                        <div className="mt-2 flex justify-end">
                          <span className="bg-primary text-primary-foreground text-label inline-flex items-center rounded-full px-2 py-0.5">
                            Your ad
                          </span>
                        </div>
                        <div className="bg-muted/70 mt-2 h-12 rounded-lg" />
                        <div className="bg-muted/70 mt-2 h-12 rounded-lg" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-card text-card-foreground border-border grid items-center gap-6 rounded-lg border p-6 sm:grid-cols-2 sm:gap-10 sm:p-8">
                  <div className="sm:order-2">
                    <h3 className="text-foreground text-lg font-medium">Feed</h3>
                    <p className="text-primary mt-1.5 text-sm font-medium">
                      Every list, the first placement right after the 4th item
                      and another after every 7 items
                    </p>
                    <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                      A shared placement inside the lists people come here to
                      read, where attention is highest
                    </p>
                  </div>
                  <div className="border-border bg-muted/40 overflow-hidden rounded-xl border p-4 sm:order-1">
                    <TrafficDots />
                    <div className="space-y-2">
                      {[1, 2, 3].map((n) => (
                        <div
                          key={n}
                          className="bg-card border-border flex items-center gap-2 rounded-lg border px-3 py-2.5"
                        >
                          <span className="bg-muted text-muted-foreground flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px]">
                            {n}
                          </span>
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="bg-foreground/15 h-2 w-1/2 rounded" />
                            <div className="bg-foreground/10 h-1.5 w-full rounded" />
                          </div>
                        </div>
                      ))}
                      <div className="ring-ring/40 bg-primary/5 rounded-lg p-3 ring-2">
                        <div className="flex items-center gap-2.5">
                          <div className="bg-primary/15 h-8 w-8 shrink-0 rounded-md" />
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="bg-foreground/20 h-2 w-24 rounded" />
                            <div className="bg-foreground/10 h-1.5 w-2/3 rounded" />
                          </div>
                          <span className="bg-primary text-primary-foreground text-label inline-flex shrink-0 items-center rounded-full px-2 py-0.5">
                            Your ad
                          </span>
                        </div>
                      </div>
                      {[5, 6].map((n) => (
                        <div
                          key={n}
                          className="bg-card border-border flex items-center gap-2 rounded-lg border px-3 py-2.5"
                        >
                          <span className="bg-muted text-muted-foreground flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px]">
                            {n}
                          </span>
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="bg-foreground/15 h-2 w-1/2 rounded" />
                            <div className="bg-foreground/10 h-1.5 w-full rounded" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-title md:text-headline mb-1.5">
                Simple, flat pricing
              </h2>
              <div className="bg-card text-card-foreground border-border mt-8 rounded-lg border p-6 sm:p-8">
                <p className="flex flex-wrap items-baseline gap-x-2.5">
                  <span className="text-foreground text-display font-mono tabular-nums">
                    $0.70
                  </span>
                  <span className="text-muted-foreground">per click</span>
                </p>
                <p className="text-muted-foreground mt-2 text-sm">
                  You pay only for the clicks you get
                </p>
                <div className="border-primary/20 bg-primary/5 mt-6 max-w-xl rounded-lg border p-4 sm:p-5">
                  <p className="text-foreground font-semibold">
                    Minimum $100 to start
                  </p>
                  <p className="text-muted-foreground mt-1 text-sm">
                    We keep it running until your clicks are delivered
                  </p>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-title md:text-headline mb-1.5">
                Reporting and billing
              </h2>
              <p className="text-muted-foreground text-sm">
                How you pay, and how you see what you paid for
              </p>
              <div className="bg-card text-card-foreground border-border mt-8 grid gap-8 rounded-lg border p-6 sm:grid-cols-2 sm:gap-12 sm:p-8">
                <div>
                  <h3 className="text-foreground text-lg font-medium">
                    Reporting
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {[
                      "Every click tracked in Google Analytics",
                      "A short report after week one, then monthly",
                    ].map((item) => (
                      <li
                        key={item}
                        className="text-foreground flex items-baseline gap-3 text-sm leading-relaxed"
                      >
                        <span className="bg-primary mt-1.5 h-1 w-1 shrink-0 rounded-full" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-foreground text-lg font-medium">
                    Billing
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {[
                      "Pay securely through Stripe",
                      "Charged only once your campaign is accepted, usually within a day",
                      "No refunds once a campaign is live",
                    ].map((item) => (
                      <li
                        key={item}
                        className="text-foreground flex items-baseline gap-3 text-sm leading-relaxed"
                      >
                        <span className="bg-primary mt-1.5 h-1 w-1 shrink-0 rounded-full" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-title md:text-headline mb-1.5">
                Who we work with
              </h2>
              <p className="text-muted-foreground text-sm">
                We run campaigns relevant to tech audiences, and decline
                anything that puts that trust at risk
              </p>
              <div className="bg-card text-card-foreground border-border mt-8 space-y-6 rounded-lg border p-6 sm:p-8">
                <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
                  <span className="text-muted-foreground text-label w-20 shrink-0 pt-1">
                    Good fit
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {GOOD_FIT.map((item) => (
                      <span
                        key={item}
                        className="border-border text-foreground inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm"
                      >
                        <Check className="text-primary size-3.5" />
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="border-border flex flex-col gap-3 border-t pt-6 sm:flex-row sm:gap-6">
                  <span className="text-muted-foreground text-label w-20 shrink-0 pt-1">
                    Not a fit
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {NOT_FIT.map((item) => (
                      <span
                        key={item}
                        className="border-border text-muted-foreground inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm"
                      >
                        <X className="size-3.5" />
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-title md:text-headline mb-1.5">
                What we need from you
              </h2>
              <p className="text-muted-foreground text-sm">
                A few details, and we take it from there
              </p>
              <div className="bg-card text-card-foreground border-border mt-8 rounded-lg border p-6 sm:p-8">
                <ul className="space-y-3">
                  {REQUIRED.map(([bold, rest]) => (
                    <li
                      key={bold}
                      className="text-foreground flex items-baseline gap-3 text-sm leading-relaxed"
                    >
                      <span className="bg-primary mt-1.5 h-1 w-1 shrink-0 rounded-full" />
                      <span>
                        <span className="font-semibold">{bold}</span>
                        {rest}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            <section>
              <div className="bg-card text-card-foreground border-border rounded-lg border p-6 sm:p-8">
                <h2 className="text-title md:text-headline">
                  Ready when you are
                </h2>
                <p className="text-muted-foreground mt-2 text-sm">
                  Send us those details and we will take it from there
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <Link
                    href="mailto:hello@trendshift.io?subject=Trendshift%20advertising"
                    className="bg-primary text-primary-foreground hover:bg-primary-hover inline-flex h-10 items-center gap-1.5 rounded-md px-6 text-sm font-medium transition-colors"
                  >
                    Contact us to start
                    <ArrowUpRight className="size-4" />
                  </Link>
                  <span className="text-muted-foreground text-sm">
                    or email hello@trendshift.io
                  </span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </Shell>
  );
}
