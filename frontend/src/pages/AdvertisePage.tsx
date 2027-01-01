import { Link } from "@/components/AppLink";
import {
  ArrowUpRight,
  Check,
  Megaphone,
  MousePointerClick,
  Users,
  X,
} from "lucide-react";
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
  [
    "Your preferred campaign start date",
    " or let us know if you want it live as soon as possible",
  ],
];

const SECTION_TITLE =
  "text-2xl leading-tight font-bold tracking-[-0.035em] sm:text-3xl";
const SECTION_SUB = "text-muted-foreground mt-2 text-sm leading-relaxed sm:text-[15px]";
const CARD =
  "border-border/70 bg-card text-card-foreground rounded-[1.75rem] border shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_28px_64px_-52px_hsl(var(--scrim)/0.42)]";

function TrafficDots() {
  return (
    <div className="mb-3 flex items-center gap-1.5">
      <span className="size-2 rounded-full bg-red-400" />
      <span className="size-2 rounded-full bg-amber-400" />
      <span className="size-2 rounded-full bg-emerald-400" />
    </div>
  );
}

function MockRow({ n, wide }: { n: number; wide?: boolean }) {
  return (
    <div className="bg-card border-border/70 flex items-center gap-2 rounded-xl border px-3 py-2.5 shadow-[0_1px_2px_hsl(var(--scrim)/0.03)]">
      <span className="bg-resting text-muted-foreground flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-semibold">
        {n}
      </span>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div
          className={`bg-foreground/15 h-2 rounded-full ${wide ? "w-1/2" : "w-2/3"}`}
        />
        <div className="bg-foreground/10 h-1.5 w-full rounded-full" />
      </div>
    </div>
  );
}

export default function AdvertisePage() {
  useDocumentTitle("Advertise to 300K+ tech audiences | Trendshift");
  return (
    <Shell variant="standalone">
      <div className="max-w-360 animate-fade-in mx-auto px-4 pt-8 pb-4 sm:px-6 sm:pt-12 lg:px-8 lg:pb-6">
        <div className="mx-auto max-w-5xl">
          <div className="flex max-w-5xl flex-col gap-12">
            <section className="hero-mesh border-border/70 bg-card relative mb-0 overflow-hidden rounded-[2rem] border px-5 py-7 shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_32px_80px_-56px_hsl(var(--scrim)/0.45)] sm:px-8 sm:py-10">
              <div
                aria-hidden="true"
                className="bg-primary/10 pointer-events-none absolute -top-24 -right-16 size-64 rounded-full blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-28 left-1/3 size-56 rounded-full bg-amber-400/10 blur-3xl"
              />
              <div className="relative max-w-2xl">
                <div className="border-primary/20 bg-card/75 text-primary mb-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase shadow-sm backdrop-blur">
                  <Megaphone className="size-3.5" />
                  Partner with Trendshift
                </div>
                <h1 className="text-3xl leading-[1.05] font-bold tracking-[-0.045em] text-balance sm:text-5xl">
                  Advertise on{" "}
                  <span className="font-display text-primary font-normal tracking-[-0.01em] italic">
                    Trendshift
                  </span>
                </h1>
                <p className="text-muted-foreground mt-4 max-w-xl text-[15px] leading-relaxed text-pretty sm:text-base">
                  Trendshift is where 300K+ tech audiences a month watch what
                  is trending in open source. We place your product natively in
                  those pages: the trending feed and the sidebar, so it reaches
                  them right when they are choosing what to build with next
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  <span className="border-primary/20 bg-card/75 text-foreground inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-sm backdrop-blur">
                    <Users className="text-primary size-3.5" />
                    300K+ monthly visitors
                  </span>
                  <span className="border-primary/20 bg-card/75 text-foreground inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-sm backdrop-blur">
                    <MousePointerClick className="text-primary size-3.5" />
                    1,600 to 2,200 clicks per campaign/month
                  </span>
                  <span className="border-primary/20 bg-card/75 text-foreground inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-sm backdrop-blur">
                    <span className="text-primary font-display text-sm leading-none font-normal">
                      $0.70
                    </span>
                    per click
                  </span>
                </div>
              </div>
            </section>

            <section>
              <h2 className={SECTION_TITLE}>Where your ad appears</h2>
              <p className={SECTION_SUB}>
                Two shared placements, woven into the pages audiences read
              </p>

              <div className="mt-6 space-y-5">
                <div className={`${CARD} grid items-center gap-6 p-5 sm:grid-cols-2 sm:gap-10 sm:p-8`}>
                  <div>
                    <span className="bg-primary/10 text-primary mb-3 inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.16em] uppercase">
                      Placement 01
                    </span>
                    <h3 className="text-foreground text-xl font-semibold tracking-[-0.02em]">
                      Sidebar
                    </h3>
                    <p className="text-primary mt-1.5 text-sm leading-relaxed font-medium">
                      The top-right sidebar on most pages, and a strip on every
                      repository page, above its charts
                    </p>
                    <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                      A shared placement that rotates across 5 slots, so several
                      campaigns run side by side
                    </p>
                  </div>
                  <div className="border-border/70 bg-resting/40 overflow-hidden rounded-2xl border p-3.5 sm:p-4">
                    <TrafficDots />
                    <div className="flex gap-3">
                      <div className="min-w-0 flex-1 space-y-2">
                        {[1, 2, 3, 4].map((n) => (
                          <MockRow key={n} n={n} />
                        ))}
                      </div>
                      <div className="hidden w-full shrink-0 sm:block sm:w-40">
                        <div className="ring-primary/40 bg-primary/[0.06] flex items-center gap-2.5 rounded-xl p-2.5 ring-2">
                          <div className="from-primary/25 h-8 w-8 shrink-0 rounded-lg bg-gradient-to-br to-amber-300/30" />
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="bg-foreground/20 h-2 w-16 rounded-full" />
                            <div className="bg-foreground/10 h-1.5 w-full rounded-full" />
                          </div>
                        </div>
                        <div className="mt-2 flex justify-end">
                          <span className="bg-primary text-primary-foreground inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-sm">
                            Your ad
                          </span>
                        </div>
                        <div className="bg-resting/80 mt-2 h-12 rounded-xl" />
                        <div className="bg-resting/80 mt-2 h-12 rounded-xl" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className={`${CARD} grid items-center gap-6 p-5 sm:grid-cols-2 sm:gap-10 sm:p-8`}>
                  <div className="sm:order-2">
                    <span className="bg-primary/10 text-primary mb-3 inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.16em] uppercase">
                      Placement 02
                    </span>
                    <h3 className="text-foreground text-xl font-semibold tracking-[-0.02em]">
                      Feed
                    </h3>
                    <p className="text-primary mt-1.5 text-sm leading-relaxed font-medium">
                      Every list, the first placement right after the 4th item
                      and another after every 7 items
                    </p>
                    <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                      A shared placement inside the lists people come here to
                      read, where attention is highest
                    </p>
                  </div>
                  <div className="border-border/70 bg-resting/40 overflow-hidden rounded-2xl border p-3.5 sm:order-1 sm:p-4">
                    <TrafficDots />
                    <div className="space-y-2">
                      {[1, 2, 3].map((n) => (
                        <MockRow key={n} n={n} wide />
                      ))}
                      <div className="ring-primary/40 bg-primary/[0.06] rounded-xl p-3 ring-2">
                        <div className="flex items-center gap-2.5">
                          <div className="from-primary/25 h-8 w-8 shrink-0 rounded-lg bg-gradient-to-br to-amber-300/30" />
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="bg-foreground/20 h-2 w-24 rounded-full" />
                            <div className="bg-foreground/10 h-1.5 w-2/3 rounded-full" />
                          </div>
                          <span className="bg-primary text-primary-foreground inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-sm">
                            Your ad
                          </span>
                        </div>
                      </div>
                      {[5, 6].map((n) => (
                        <MockRow key={n} n={n} wide />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section>
              <h2 className={SECTION_TITLE}>Simple, flat pricing</h2>
              <div className={`${CARD} mt-6 p-5 sm:p-8`}>
                <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
                  <div>
                    <p className="flex flex-wrap items-baseline gap-x-2.5">
                      <span className="font-display text-primary text-6xl leading-none font-normal tabular-nums">
                        $0.70
                      </span>
                      <span className="text-muted-foreground text-sm font-medium">
                        per click
                      </span>
                    </p>
                    <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                      You pay only for the clicks you get
                    </p>
                  </div>
                  <div className="border-primary/20 from-primary/[0.07] rounded-2xl border bg-gradient-to-br to-amber-400/[0.08] p-4 sm:p-5">
                    <p className="text-foreground font-semibold">
                      Minimum $100 to start
                    </p>
                    <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
                      We keep it running until your clicks are delivered
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <section>
              <h2 className={SECTION_TITLE}>Reporting and billing</h2>
              <p className={SECTION_SUB}>
                How you pay, and how you see what you paid for
              </p>
              <div className={`${CARD} mt-6 grid gap-8 p-5 sm:grid-cols-2 sm:gap-12 sm:p-8`}>
                <div>
                  <h3 className="text-foreground text-lg font-semibold tracking-[-0.02em]">
                    Reporting
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {[
                      "Every click tracked in Google Analytics",
                      "A short report after week one, then monthly",
                    ].map((item) => (
                      <li
                        key={item}
                        className="text-foreground flex items-start gap-2.5 text-sm leading-relaxed"
                      >
                        <span className="bg-primary/10 text-primary mt-0.5 grid size-5 shrink-0 place-items-center rounded-md">
                          <Check className="size-3.5" />
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-foreground text-lg font-semibold tracking-[-0.02em]">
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
                        className="text-foreground flex items-start gap-2.5 text-sm leading-relaxed"
                      >
                        <span className="bg-primary/10 text-primary mt-0.5 grid size-5 shrink-0 place-items-center rounded-md">
                          <Check className="size-3.5" />
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            <section>
              <h2 className={SECTION_TITLE}>Who we work with</h2>
              <p className={SECTION_SUB}>
                We run campaigns relevant to tech audiences, and decline
                anything that puts that trust at risk
              </p>
              <div className={`${CARD} mt-6 space-y-5 p-5 sm:p-8`}>
                <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
                  <span className="bg-primary/10 text-primary inline-flex h-7 w-24 shrink-0 items-center justify-center gap-1.5 self-start rounded-full text-[11px] font-bold tracking-[0.08em] uppercase">
                    <Check className="size-3.5" />
                    Good fit
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {GOOD_FIT.map((item) => (
                      <span
                        key={item}
                        className="border-primary/20 bg-primary/[0.05] text-foreground hover:border-primary/40 hover:bg-primary/10 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors"
                      >
                        <Check className="text-primary size-3.5" />
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="border-border/60 flex flex-col gap-3 border-t pt-5 sm:flex-row sm:gap-6">
                  <span className="bg-resting text-muted-foreground inline-flex h-7 w-24 shrink-0 items-center justify-center gap-1.5 self-start rounded-full text-[11px] font-bold tracking-[0.08em] uppercase">
                    <X className="size-3.5" />
                    Not a fit
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {NOT_FIT.map((item) => (
                      <span
                        key={item}
                        className="border-border/70 bg-resting/30 text-muted-foreground inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium"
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
              <h2 className={SECTION_TITLE}>What we need from you</h2>
              <p className={SECTION_SUB}>A few details, and we take it from there</p>
              <div className={`${CARD} mt-6 p-5 sm:p-8`}>
                <ul className="flex flex-col gap-3">
                  {REQUIRED.map(([bold, rest], i) => (
                    <li
                      key={bold}
                      className="text-foreground flex items-start gap-3 text-sm leading-relaxed"
                    >
                      <span className="bg-primary/10 text-primary mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg font-mono text-[11px] font-bold tabular-nums">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="pt-0.5">
                        <span className="font-semibold">{bold}</span>
                        {rest}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            <section>
              <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(150deg,#0d2118,#143425_55%,#1b4630)] p-6 text-white shadow-[0_32px_80px_-48px_rgba(9,26,18,0.8)] sm:p-9">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-amber-400/15 blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-28 -left-10 size-56 rounded-full bg-emerald-400/10 blur-3xl"
                />
                <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                  <div className="max-w-xl">
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] text-amber-200 uppercase">
                      <Megaphone className="size-3.5" />
                      Get started
                    </span>
                    <h2 className="font-display mt-4 text-3xl leading-[1.08] tracking-[-0.01em] text-white sm:text-4xl">
                      Ready when you are
                    </h2>
                    <p className="mt-2.5 text-sm leading-relaxed text-white/70">
                      Send us those details and we will take it from there
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                    <Link
                      href="mailto:hello@trendshift.io?subject=Trendshift%20advertising"
                      className="focus-ring inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-6 text-sm font-semibold text-[#201406] shadow-[0_12px_28px_-12px_rgba(251,146,60,0.7)] transition-all duration-200 outline-none hover:-translate-y-0.5 hover:brightness-105"
                    >
                      Contact us to start
                      <ArrowUpRight className="size-4" />
                    </Link>
                    <span className="text-sm text-white/60">
                      or email{" "}
                      <span className="font-medium text-white/90">
                        hello@trendshift.io
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </Shell>
  );
}
