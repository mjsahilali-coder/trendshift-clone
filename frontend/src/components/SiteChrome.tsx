import React, { useEffect, useState } from "react";
import { Link } from "@/components/AppLink";
import { useLocation } from "react-router-dom";
import {
  Search,
  Menu,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flame,
  Radio,
  Hash,
  GitBranch,
  BarChart3,
  LineChart,
  Bookmark,
  Sun,
  Moon,
  Sparkles,
  ArrowUpRight,
  LogOut,
  Megaphone,
  Github,
  ShieldCheck,
} from "lucide-react";
import type { SignalPost } from "@/types/trendshift";
import { createInitialsAvatarUrl } from "@/lib/avatar";
import { useAppState } from "./AppStateProvider";
import { SearchModal, SignInModal, SubmitRepoModal } from "./Modals";
import { RepoModalHost } from "./RepoModal";
import { AiAssistant } from "./AiAssistant";
import { HeaderScanControl } from "./HeaderScanControl";
import { TrendshiftLogoIcon } from "./Icons";

const SPONSORS = [
  {
    name: "Busbar",
    logo: "/sponsors/busbar.png",
    url: "https://github.com/GetBusbar/busbar?utm_source=trendshift.io",
    ringClass: "bg-sky-500/8 ring-sky-500/25 hover:bg-sky-500/15",
    badge: "AI control plane",
    badgeClass: "bg-sky-500/18 text-sky-800 dark:text-sky-200",
    description: "Control what AI can do before it acts",
  },
  {
    name: "Bifrost",
    logo: "/sponsors/bifrost.png",
    url: "https://github.com/maximhq/bifrost?utm_source=trendshift.io",
    ringClass: "bg-violet-500/8 ring-violet-500/25 hover:bg-violet-500/15",
    badge: "",
    badgeClass: "",
    description:
      "Fastest Enterprise AI Gateway for Routing, Governing, and Securing all your AI Traffic",
  },
];

function UserAvatar({
  username,
  avatarUrl,
  size,
}: {
  username: string;
  avatarUrl: string;
  size: number;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src =
    avatarUrl && failedSrc !== avatarUrl
      ? avatarUrl
      : createInitialsAvatarUrl(username);
  return (
    <img
      src={src}
      alt={username}
      width={size}
      height={size}
      onError={() => setFailedSrc(avatarUrl)}
      className={`${size === 20 ? "size-5" : "size-6"} rounded-full border object-cover`}
    />
  );
}

function BrandMark({
  onClick,
  className = "",
}: {
  onClick?: () => void;
  className?: string;
}) {
  return (
    <Link
      href="/"
      aria-label="Trendshift home"
      onClick={onClick}
      className={`group inline-flex min-w-0 items-center gap-2.5 ${className}`}
    >
      <span className="from-primary via-emerald-600 to-emerald-800 text-primary-foreground relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-[12px] bg-gradient-to-br shadow-[0_10px_22px_-12px_hsl(var(--primary)/0.8)] transition-transform duration-300 group-hover:scale-[1.04]">
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_28%_18%,rgba(255,255,255,0.35),transparent_55%)]"
        />
        <TrendshiftLogoIcon className="relative size-[21px]" />
        <span
          aria-hidden="true"
          className="absolute top-1 right-1 size-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.9)]"
        />
      </span>
      <span className="flex min-w-0 flex-col leading-none">
        <span className="text-foreground font-display truncate text-[1.45rem] font-normal tracking-[-0.01em]">
          Trendshift
        </span>
        <span className="text-muted-foreground mt-0.5 hidden text-[8.5px] font-bold tracking-[0.22em] uppercase sm:block">
          Open source radar
        </span>
      </span>
    </Link>
  );
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const isTrendingActive =
    pathname === "/" ||
    pathname === "/weekly" ||
    pathname === "/monthly" ||
    pathname === "/yearly";
  const isGhActive =
    pathname === "/github-trending-repositories" ||
    pathname.startsWith("/trending/developers");
  const [trendingOpen, setTrendingOpen] = useState(isTrendingActive);
  const [ghOpen, setGhOpen] = useState(isGhActive);

  useEffect(() => {
    if (isTrendingActive) setTrendingOpen(true);
    if (isGhActive) setGhOpen(true);
  }, [isTrendingActive, isGhActive]);

  const itemClass = (active: boolean) =>
    `group focus-ring flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px] transition-all outline-none ${
      active
        ? "bg-primary/10 text-primary font-semibold shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.16)]"
        : "text-muted-foreground hover:bg-resting/75 hover:text-foreground font-medium"
    }`;

  const subClass = (active: boolean) =>
    `${itemClass(active)} py-2 pl-9 text-[13px]`;

  const panelClass = (open: boolean) =>
    `grid transition-[grid-template-rows,opacity] duration-200 ${
      open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
    }`;

  return (
    <nav aria-label="Site" className="surface-card flex flex-col gap-1 rounded-2xl p-2">
      <button
        type="button"
        onClick={() => setTrendingOpen((v) => !v)}
        aria-expanded={trendingOpen}
        aria-current={isTrendingActive ? "true" : undefined}
        className={itemClass(isTrendingActive)}
      >
        <Flame className="size-4 shrink-0" />
        <span className="flex-1 text-left">Trending repositories</span>
        <ChevronDown
          className={`size-4 text-muted-foreground transition-transform ${
            trendingOpen ? "rotate-180" : ""
          }`}
        />
      </button>
      <div className={panelClass(trendingOpen)} aria-hidden={!trendingOpen}>
        <div className="flex flex-col gap-1 overflow-hidden pl-0">
          <Link
            href="/"
            onClick={onNavigate}
            aria-current={pathname === "/" ? "page" : undefined}
            className={subClass(pathname === "/")}
          >
            Daily
          </Link>
          <Link
            href="/weekly"
            onClick={onNavigate}
            aria-current={pathname === "/weekly" ? "page" : undefined}
            className={subClass(pathname === "/weekly")}
          >
            Weekly
          </Link>
          <Link
            href="/monthly"
            onClick={onNavigate}
            aria-current={pathname === "/monthly" ? "page" : undefined}
            className={subClass(pathname === "/monthly")}
          >
            Monthly
          </Link>
          <Link
            href="/yearly"
            onClick={onNavigate}
            aria-current={pathname === "/yearly" ? "page" : undefined}
            className={subClass(pathname === "/yearly")}
          >
            Yearly
          </Link>
        </div>
      </div>

      <Link
        href="/signal/posts"
        onClick={onNavigate}
        aria-current={pathname.startsWith("/signal/posts") ? "page" : undefined}
        className={itemClass(pathname.startsWith("/signal/posts"))}
      >
        <Sparkles className="size-4 shrink-0" />
        <span>Signal posts</span>
        <span
          aria-hidden="true"
          className="bg-primary/10 text-primary group-hover:bg-primary/15 ml-auto rounded-full px-2 py-1 text-[10px] leading-none font-bold tracking-wide uppercase"
        >
          New
        </span>
      </Link>

      <Link
        href="/live-mentions"
        onClick={onNavigate}
        aria-current={pathname === "/live-mentions" ? "page" : undefined}
        className={itemClass(pathname === "/live-mentions")}
      >
        <Radio className="size-4 shrink-0" />
        <span>Live mentions</span>
      </Link>

      <Link
        href="/topics"
        onClick={onNavigate}
        aria-current={pathname.startsWith("/topics") ? "page" : undefined}
        className={itemClass(pathname.startsWith("/topics"))}
      >
        <Hash className="size-4 shrink-0" />
        <span>Topics</span>
      </Link>

      <button
        type="button"
        onClick={() => setGhOpen((v) => !v)}
        aria-expanded={ghOpen}
        aria-current={isGhActive ? "true" : undefined}
        className={itemClass(isGhActive)}
      >
        <GitBranch className="size-4 shrink-0" />
        <span className="flex-1 text-left">GitHub trending</span>
        <ChevronDown
          className={`size-4 text-muted-foreground transition-transform ${
            ghOpen ? "rotate-180" : ""
          }`}
        />
      </button>
      <div className={panelClass(ghOpen)} aria-hidden={!ghOpen}>
        <div className="flex flex-col gap-1 overflow-hidden">
          <Link
            href="/github-trending-repositories"
            onClick={onNavigate}
            aria-current={
              pathname === "/github-trending-repositories" ? "page" : undefined
            }
            className={subClass(pathname === "/github-trending-repositories")}
          >
            Repositories
          </Link>
          <Link
            href="/trending/developers"
            onClick={onNavigate}
            aria-current={pathname === "/trending/developers" ? "page" : undefined}
            className={subClass(pathname === "/trending/developers")}
          >
            Developers
          </Link>
        </div>
      </div>

      <Link
        href="/insights"
        onClick={onNavigate}
        aria-current={pathname.startsWith("/insights") ? "page" : undefined}
        className={itemClass(pathname.startsWith("/insights"))}
      >
        <LineChart className="size-4 shrink-0" />
        <span>Insights</span>
      </Link>

      <Link
        href="/stats"
        onClick={onNavigate}
        aria-current={pathname === "/stats" ? "page" : undefined}
        className={itemClass(pathname === "/stats")}
      >
        <BarChart3 className="size-4 shrink-0" />
        <span>Stats</span>
      </Link>
    </nav>
  );
}

function SidebarSignalCarousel({ posts }: { posts: SignalPost[] }) {
  const [index, setIndex] = useState(0);
  const items = posts.slice(0, 5);
  if (items.length === 0) {
    return (
      <div className="surface-card h-64 animate-pulse rounded-2xl" />
    );
  }
  const safeIndex = index % items.length;
  const post = items[safeIndex];
  return (
    <section
      data-slot="surface"
      data-variant="list"
      aria-label="Newest Signal posts"
      className="relative overflow-hidden rounded-2xl border border-white/10 bg-[linear-gradient(150deg,#10251a_0%,#0b1711_55%,#07100b_100%)] text-white shadow-[0_26px_54px_-34px_rgba(6,43,26,0.8)] transition-all duration-300 hover:border-emerald-300/25"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -right-10 size-40 rounded-full bg-emerald-400/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-10 size-32 rounded-full bg-amber-300/10 blur-3xl"
      />
      <div className="relative p-4">
        <div className="flex items-center gap-1.5">
          <p className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-bold tracking-[0.16em] whitespace-nowrap text-emerald-200 uppercase">
            <Sparkles className="size-3" />
            Signal
          </p>
          <div className="relative z-10 ml-auto flex items-center gap-1.5">
            <span className="font-mono text-[11px] text-white/45">
              {safeIndex + 1} / {items.length}
            </span>
            <button
              type="button"
              aria-label="Previous Signal post"
              onClick={() =>
                setIndex((i) => (i - 1 + items.length) % items.length)
              }
              className="focus-ring inline-flex size-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/65 transition-colors hover:bg-white/15 hover:text-white"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Next Signal post"
              onClick={() => setIndex((i) => (i + 1) % items.length)}
              className="focus-ring inline-flex size-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/65 transition-colors hover:bg-white/15 hover:text-white"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
        <div className="mt-3">
          <Link
            href={`/signal/posts/${post.slug}`}
            data-teaser-headline="true"
            className="focus-ring after:absolute after:inset-0 after:content-[''] line-clamp-6 text-[15px] leading-6 font-medium text-white/95 transition-colors hover:text-emerald-100"
          >
            {post.title}
          </Link>
          <time className="mt-3 block font-mono text-[11px] tracking-wide text-white/45">
            {post.date}
          </time>
        </div>
      </div>
      <p className="relative border-t border-white/10 bg-white/5 px-4 py-3 text-[11px] leading-relaxed tracking-tight whitespace-nowrap text-white/55">
        Every post is built on{" "}
        <Link
          className="focus-ring relative font-semibold text-emerald-200 hover:text-white hover:underline hover:underline-offset-4"
          href="/signal"
        >
          Trendshift Signal
        </Link>
      </p>
    </section>
  );
}

function MobileSignalCard({ post }: { post?: SignalPost }) {
  if (!post) return null;
  return (
    <div className="mb-4 xl:hidden">
      <section
        data-slot="surface"
        data-variant="panel"
        aria-label="Newest Signal post"
        className="border-border/70 bg-card relative overflow-hidden rounded-2xl border p-4 shadow-[0_18px_40px_-32px_hsl(var(--scrim)/0.4)] transition-all hover:border-primary/30"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-4 left-0 w-[3px] rounded-r-full bg-gradient-to-b from-primary to-amber-400"
        />
        <p className="text-primary flex items-center text-[10px] font-bold tracking-[0.16em] uppercase">
          Signal post
          <time className="text-muted-foreground ml-auto font-mono text-[11px] font-normal tracking-normal normal-case">
            {post.date}
          </time>
        </p>
        <Link
          data-teaser-headline="true"
          href={`/signal/posts/${post.slug}`}
          className="text-foreground focus-ring after:absolute after:inset-0 after:content-[''] mt-2 line-clamp-3 text-sm leading-6 font-medium transition-colors hover:text-primary"
        >
          {post.title}
        </Link>
      </section>
    </div>
  );
}

function HeaderSearch() {
  const {
    searchQuery,
    setSearchQuery,
    searchMode,
    setSearchMode,
    setSearchOpen,
  } = useAppState();
  return (
    <div role="search" className="relative hidden min-w-0 w-full lg:block">
      <div className="group border-border/70 bg-background/75 focus-within:border-primary/45 focus-within:bg-card flex h-11 items-center gap-2 rounded-2xl border pr-1.5 pl-1.5 shadow-[inset_0_1px_2px_hsl(var(--scrim)/0.04)] backdrop-blur transition-all focus-within:shadow-[0_0_0_4px_hsl(var(--primary)/0.1)]">
        <div
          role="tablist"
          aria-label="Search mode"
          className="bg-resting relative grid shrink-0 grid-cols-2 rounded-xl p-1"
        >
          <span
            aria-hidden="true"
            className={`bg-card shadow-segment-thumb pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg transition-transform duration-200 ease-out ${
              searchMode === "ai" ? "translate-x-full" : ""
            }`}
          />
          <button
            type="button"
            onClick={() => setSearchMode("basic")}
            aria-selected={searchMode === "basic"}
            className={`relative z-10 inline-flex h-7 items-center justify-center gap-1 rounded-lg px-3 text-xs font-semibold transition-colors ${
              searchMode === "basic"
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Basic
          </button>
          <button
            type="button"
            onClick={() => setSearchMode("ai")}
            aria-selected={searchMode === "ai"}
            className={`relative z-10 inline-flex h-7 items-center justify-center gap-1 rounded-lg px-3 text-xs font-semibold transition-colors ${
              searchMode === "ai"
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Sparkles className="size-3" />
            AI search
          </button>
        </div>
        <input
          type="search"
          id="search"
          aria-label="Search repositories and developers"
          placeholder="Search repositories, developers..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => setSearchOpen(true)}
          onClick={() => setSearchOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter") setSearchOpen(true);
          }}
          className="text-foreground placeholder:text-muted-foreground/75 h-full min-w-0 flex-1 truncate border-0 bg-transparent px-1 text-sm outline-none focus:ring-0"
        />
        <span
          aria-hidden="true"
          className="bg-primary text-primary-foreground grid size-8 shrink-0 place-items-center rounded-xl shadow-[0_8px_18px_-10px_hsl(var(--primary)/0.8)]"
        >
          <Search className="size-4" />
        </span>
      </div>
    </div>
  );
}

function FeaturedRail() {
  const { bookmarkedRepos } = useAppState();
  const savedList = Object.values(bookmarkedRepos);
  return (
    <>
      <div className="surface-card animate-in fade-in duration-normal overflow-hidden rounded-2xl">
        <div className="from-primary/[0.12] border-border/60 relative overflow-hidden border-b bg-gradient-to-br via-card to-amber-400/[0.12] px-4 py-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -right-8 size-28 rounded-full bg-amber-400/25 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-12 -left-6 size-24 rounded-full bg-primary/15 blur-2xl"
          />
          <div className="relative flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="bg-[linear-gradient(135deg,hsl(var(--primary)),hsl(158_62%_32%))] text-primary-foreground grid size-8 shrink-0 place-items-center rounded-xl shadow-[0_8px_18px_-10px_hsl(var(--primary)/0.8)]">
                <Sparkles className="size-4" />
              </span>
              <div>
                <h3 className="font-display text-[1.35rem] leading-none font-normal tracking-[-0.01em]">
                  Featured
                </h3>
                <p className="text-muted-foreground mt-1 text-[9px] font-bold tracking-[0.18em] uppercase">
                  Partner spotlight
                </p>
              </div>
            </div>
            <span className="text-muted-foreground border-border/70 bg-card/75 rounded-full border px-2 py-0.5 text-[9px] font-bold tracking-[0.12em] uppercase backdrop-blur">
              Sponsored
            </span>
          </div>
        </div>
        <div className="flex flex-col gap-2.5 p-2.5">
          {SPONSORS.map((sp) => (
            <a
              key={sp.name}
              href={sp.url}
              target="_blank"
              rel="sponsored noreferrer"
              className={`group relative flex flex-col gap-2.5 overflow-hidden rounded-2xl p-3 ring-1 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-22px_hsl(var(--scrim)/0.6)] ${sp.ringClass}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="bg-background ring-border/60 group-hover:ring-primary/25 flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-sm ring-1 transition-shadow">
                    <img
                      src={sp.logo}
                      alt=""
                      width={26}
                      height={26}
                      className="size-[26px] object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <span className="text-foreground block truncate text-sm font-bold tracking-[-0.01em]">
                      {sp.name}
                    </span>
                    {sp.badge && (
                      <span
                        className={`mt-0.5 inline-block rounded-full px-2 py-px text-[10px] font-semibold ${sp.badgeClass}`}
                      >
                        {sp.badge}
                      </span>
                    )}
                  </div>
                </div>
                <span className="bg-card/85 text-muted-foreground ring-border/60 group-hover:bg-primary group-hover:text-primary-foreground group-hover:ring-primary inline-flex size-7 shrink-0 items-center justify-center rounded-full shadow-sm ring-1 transition-all group-hover:translate-x-0.5">
                  <ArrowUpRight className="size-3.5" />
                </span>
              </div>
              <p className="text-foreground/80 text-xs leading-relaxed">
                {sp.description}
              </p>
            </a>
          ))}
        </div>
        <div className="px-2.5 pb-2.5">
          <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(150deg,#0d2118,#143425_55%,#1b4630)] p-4 text-white shadow-[0_20px_44px_-26px_rgba(6,43,26,0.85)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-14 -right-8 size-32 rounded-full bg-emerald-300/15 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 -left-8 size-28 rounded-full bg-amber-300/15 blur-2xl"
            />
            <div className="relative">
              <span className="inline-flex items-center gap-1.5 text-[9px] font-bold tracking-[0.18em] text-emerald-200/70 uppercase">
                <Megaphone className="size-3" />
                Advertise here
              </span>
              <p className="mt-2 flex items-baseline gap-1.5">
                <span className="font-display text-[2rem] leading-none font-normal text-white">
                  300K+
                </span>
                <span className="text-[11px] font-medium text-emerald-100/80">
                  monthly visitors
                </span>
              </p>
              <p className="mt-2 text-[11.5px] leading-relaxed text-white/60">
                Reach high-intent builders and tech audiences at a simple, flat
                rate.
              </p>
              <Link
                href="/advertise"
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-3.5 py-1.5 text-[11px] font-bold text-[#1a2b1f] transition-all hover:-translate-y-0.5 hover:bg-amber-200 hover:shadow-[0_10px_24px_-12px_rgba(252,211,77,0.85)]"
              >
                Advertise on Trendshift
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {savedList.length > 0 && (
        <div className="surface-card animate-in fade-in duration-normal overflow-hidden rounded-2xl">
          <div className="from-primary/[0.08] border-border/60 flex items-center gap-2 border-b bg-gradient-to-r to-transparent px-4 py-3">
            <Bookmark className="text-primary size-3.5" />
            <h3 className="text-muted-foreground text-[10px] font-bold tracking-[0.18em] uppercase">
              Bookmarked
            </h3>
            <span className="text-primary bg-primary/10 ml-auto rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold">
              {savedList.length}
            </span>
          </div>
          <div className="flex flex-col gap-1 p-2">
            {savedList.slice(0, 6).map((repo) => (
              <Link
                key={repo.id}
                href={`/repositories/${repo.id}`}
                className="hover:bg-resting/75 flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors"
              >
                <span className="text-foreground truncate font-semibold">
                  {repo.fullName}
                </span>
                <span className="text-muted-foreground shrink-0 font-mono text-[11px]">
                  ★ {repo.starsFormatted}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function MobileDock() {
  const { pathname } = useLocation();
  const isSignal = pathname.startsWith("/signal");
  const isAdvertise = pathname.startsWith("/advertise");
  const linkBase =
    "flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all";
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom)_+_1rem)] lg:hidden">
      <nav
        aria-label="Products"
        className="border-border/70 bg-card/90 pointer-events-auto flex items-center gap-1 rounded-full border p-1.5 shadow-[0_20px_50px_-18px_hsl(var(--scrim)/0.55)] backdrop-blur-xl"
      >
        <Link
          href="/signal"
          className={`${linkBase} ${
            isSignal
              ? "bg-primary text-primary-foreground shadow-[0_8px_20px_-10px_hsl(var(--primary)/0.8)]"
              : "text-muted-foreground hover:bg-resting hover:text-foreground"
          }`}
        >
          <Sparkles className="size-4" />
          Signal
        </Link>
        <Link
          href="/advertise"
          className={`${linkBase} ${
            isAdvertise
              ? "bg-primary text-primary-foreground shadow-[0_8px_20px_-10px_hsl(var(--primary)/0.8)]"
              : "text-muted-foreground hover:bg-resting hover:text-foreground"
          }`}
        >
          <Megaphone className="size-4" />
          Advertise
        </Link>
      </nav>
    </div>
  );
}

function SiteFooter() {
  return (
    <footer
      className="px-3 pb-3 sm:px-4 lg:px-6"
      aria-labelledby="footer-heading"
    >
      <h2 id="footer-heading" className="sr-only">
        Footer
      </h2>
      <div className="relative mx-auto max-w-[1500px] overflow-hidden rounded-[1.75rem] border border-emerald-950/20 bg-[#0b1510] text-[#edf4ee] shadow-[0_30px_80px_-44px_rgba(6,43,26,0.75)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 size-72 rounded-full bg-emerald-400/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -bottom-24 size-64 rounded-full bg-amber-300/10 blur-3xl"
        />
        <div className="relative mx-auto max-w-7xl px-6 pt-10 pb-28 sm:pb-8 lg:px-10 lg:pt-12">
          <div className="xl:grid xl:grid-cols-[1.05fr_1.4fr] xl:gap-16">
            <div>
              <button
                type="button"
                aria-label="Scroll to top"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                className="group inline-flex cursor-pointer items-center gap-2.5 text-left"
              >
                <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-[14px] bg-gradient-to-br from-emerald-300 via-emerald-400 to-lime-300 text-[#07130c] shadow-[0_12px_28px_-14px_rgba(110,231,183,0.8)] transition-transform group-hover:scale-[1.04]">
                  <TrendshiftLogoIcon className="size-6" />
                </span>
                <span className="flex flex-col leading-none">
                  <span className="font-display text-[1.7rem] font-normal text-white">
                    Trendshift
                  </span>
                  <span className="mt-1 text-[8.5px] font-bold tracking-[0.22em] text-emerald-200/60 uppercase">
                    Open source radar
                  </span>
                </span>
              </button>
              <p className="mt-5 max-w-sm text-sm leading-6 text-white/60">
                Your go-to destination for discovering trending open-source
                projects and uncovering the insights that matter.
              </p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-emerald-100/80 backdrop-blur">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-300/60" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-emerald-300" />
                </span>
                Live momentum, updated continuously
              </div>
            </div>

            <div className="mt-12 grid grid-cols-2 gap-8 md:grid-cols-3 xl:mt-0 xl:pt-2">
            <div>
              <h3 className="text-[11px] font-bold tracking-[0.18em] text-emerald-200/65 uppercase">
                Legal
              </h3>
              <ul role="list" className="mt-5 flex flex-col gap-2.5">
                <li>
                  <Link
                    href="/tos"
                    className="text-sm text-white/60 transition-colors hover:text-white"
                  >
                    Terms and conditions
                  </Link>
                </li>
                <li>
                  <Link
                    href="/privacy-policy"
                    className="text-sm text-white/60 transition-colors hover:text-white"
                  >
                    Privacy policy
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-bold tracking-[0.18em] text-emerald-200/65 uppercase">
                More
              </h3>
              <ul role="list" className="mt-5 flex flex-col gap-2.5">
                <li>
                  <Link
                    href="/signal"
                    className="text-sm text-white/60 transition-colors hover:text-white"
                  >
                    Pricing
                  </Link>
                </li>
                <li>
                  <Link
                    href="/advertise"
                    className="text-sm text-white/60 transition-colors hover:text-white"
                  >
                    Advertise
                  </Link>
                </li>
                <li>
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    href="https://github.com/liweiyi88/onedump"
                    className="text-sm text-white/60 transition-colors hover:text-white"
                  >
                    onedump
                  </a>
                </li>
                <li>
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    href="https://github.com/liweiyi88/gosnakego"
                    className="text-sm text-white/60 transition-colors hover:text-white"
                  >
                    gosnakego
                  </a>
                </li>
                <li>
                  <a
                    href="mailto:hello@trendshift.io"
                    className="text-sm text-white/60 transition-colors hover:text-white"
                  >
                    Contact us
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-bold tracking-[0.18em] text-emerald-200/65 uppercase">
                Social
              </h3>
              <ul role="list" className="mt-5 flex flex-col gap-2.5">
                <li>
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    href="https://x.com/trendshift_io"
                    className="inline-flex items-center gap-2 text-sm text-white/60 transition-colors hover:text-white"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="size-4"
                      aria-hidden="true"
                    >
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                    X (Twitter)
                  </a>
                </li>
                <li>
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    href="https://github.com/liweiyi88"
                    className="inline-flex items-center gap-2 text-sm text-white/60 transition-colors hover:text-white"
                  >
                    <Github className="size-4" />
                    GitHub
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between sm:pr-44 lg:pr-44">
          <p>© 2026 Trendshift. Built for builders.</p>
          <p>Open-source momentum, live.</p>
        </div>
      </div>
      </div>
    </footer>
  );
}

export function SiteChrome({
  children,
  signalPosts,
  variant = "grid",
}: {
  children: React.ReactNode;
  signalPosts: SignalPost[];
  variant?: "grid" | "standalone";
}) {
  const {
    setSearchOpen,
    user,
    signOut,
    theme,
    toggleTheme,
    openScanner,
  } = useAppState();
  const { pathname } = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const navLinkClass = (active: boolean) =>
    `group focus-ring relative inline-flex h-9 items-center rounded-xl px-3 text-[13px] font-semibold transition-all outline-none ${
      active
        ? "bg-primary/10 text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.16)]"
        : "text-muted-foreground hover:bg-resting/75 hover:text-foreground"
    }`;

  return (
    <div className="bg-field flex min-h-screen flex-col">
      {/* Header */}
      <div className="pointer-events-none sticky top-0 z-40 px-3 pt-3 sm:px-4 lg:px-6">
        <nav
          aria-label="Main"
          className="border-border/70 bg-card/80 pointer-events-auto mx-auto max-w-[1500px] rounded-2xl border shadow-[0_18px_50px_-36px_hsl(var(--scrim)/0.55)] backdrop-blur-xl"
        >
          <div className="px-3 sm:px-4">
            <div className="relative flex h-16 items-center justify-between gap-3 lg:grid lg:grid-cols-[minmax(170px,1fr)_minmax(0,42rem)_auto]">
              <div className="min-w-0">
                <BrandMark />
              </div>

              <HeaderSearch />

              <div className="flex items-center gap-1.5 sm:gap-2 lg:justify-self-end">
                <nav className="hidden shrink-0 items-center gap-1 lg:flex xl:gap-1.5">
                  <Link
                    href="/signal"
                    aria-current={pathname.startsWith("/signal") ? "page" : undefined}
                    className={navLinkClass(pathname.startsWith("/signal"))}
                  >
                    Signal
                  </Link>
                  <Link
                    href="/advertise"
                    aria-current={pathname.startsWith("/advertise") ? "page" : undefined}
                    className={navLinkClass(pathname.startsWith("/advertise"))}
                  >
                    Advertise
                  </Link>
                  <HeaderScanControl />
                </nav>

                <div className="lg:hidden">
                  <HeaderScanControl compact />
                </div>

                <div className="hidden items-center gap-1.5 lg:flex">
                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label="Toggle color theme"
                    className="border-border/70 bg-card/70 text-muted-foreground hover:bg-accent hover:text-foreground inline-flex size-9 items-center justify-center rounded-xl border transition-all hover:-translate-y-0.5"
                  >
                    {theme === "dark" ? (
                      <Sun className="size-4" />
                    ) : (
                      <Moon className="size-4" />
                    )}
                  </button>
                  {user ? (
                    <div className="border-border/70 bg-resting/50 flex h-9 items-center gap-1.5 rounded-xl border pr-1 pl-1.5">
                      <UserAvatar
                        username={user.username}
                        avatarUrl={user.avatarUrl}
                        size={20}
                      />
                      <span className="text-foreground hidden max-w-[100px] truncate text-xs font-semibold sm:inline">
                        {user.username}
                      </span>
                      <button
                        type="button"
                        onClick={signOut}
                        title="Sign out"
                        aria-label="Sign out"
                        className="text-muted-foreground hover:bg-card hover:text-foreground rounded-lg p-1.5 transition-colors"
                      >
                        <LogOut className="size-3.5" />
                      </button>
                    </div>
                  ) : (
                    <Link
                      href="/login"
                      className="btn-primary focus-ring inline-flex h-9 items-center justify-center rounded-xl px-4 text-[13px] font-semibold outline-none"
                    >
                      Sign in
                    </Link>
                  )}
                </div>

                <div className="flex items-center gap-1.5 xl:hidden">
                  <button
                    type="button"
                    onClick={() => setSearchOpen(true)}
                    aria-label="Open search"
                    className="border-border/70 bg-card/70 text-muted-foreground hover:bg-accent hover:text-foreground inline-flex size-9 items-center justify-center rounded-xl border transition-colors lg:hidden"
                  >
                    <Search className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen((v) => !v)}
                    aria-label="Toggle navigation menu"
                    aria-expanded={mobileMenuOpen}
                    className="border-border/70 bg-card/70 text-muted-foreground hover:bg-accent hover:text-foreground inline-flex size-9 items-center justify-center rounded-xl border transition-colors"
                  >
                    {mobileMenuOpen ? (
                      <X className="size-4" />
                    ) : (
                      <Menu className="size-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </nav>

        {mobileMenuOpen && (
          <div className="border-border/70 bg-card/95 pointer-events-auto mx-auto mt-2 max-w-[1500px] rounded-2xl border p-4 shadow-[0_28px_70px_-36px_hsl(var(--scrim)/0.65)] backdrop-blur-xl xl:hidden">
            <div className="mx-auto max-w-3xl space-y-3">
              <div className="flex items-center justify-between gap-2">
                {user ? (
                  <div className="flex items-center gap-2">
                    <UserAvatar
                      username={user.username}
                      avatarUrl={user.avatarUrl}
                      size={24}
                    />
                    <span className="text-foreground text-sm font-semibold">
                      {user.username}
                    </span>
                    <button
                      type="button"
                      onClick={signOut}
                      className="text-muted-foreground hover:text-foreground text-xs underline underline-offset-4"
                    >
                      Sign out
                    </button>
                  </div>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn-primary inline-flex h-9 items-center rounded-xl px-4 text-sm font-semibold"
                  >
                    Sign in
                  </Link>
                )}
                <div className="flex items-center gap-2">
                  <Link
                    href="/signal"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-muted-foreground hover:bg-resting hover:text-foreground rounded-full px-3 py-1.5 text-sm font-semibold transition-colors"
                  >
                    Signal
                  </Link>
                  <Link
                    href="/advertise"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-muted-foreground hover:bg-resting hover:text-foreground rounded-full px-3 py-1.5 text-sm font-semibold transition-colors"
                  >
                    Advertise
                  </Link>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label="Toggle color theme"
                    className="border-border/70 bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex size-9 items-center justify-center rounded-xl border transition-colors"
                  >
                    {theme === "dark" ? (
                      <Sun className="size-4" />
                    ) : (
                      <Moon className="size-4" />
                    )}
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openScanner();
                }}
                className="border-primary/30 bg-primary/10 text-primary hover:bg-primary/15 focus-ring inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors"
              >
                <ShieldCheck className="size-4" />
                Security Scan All Repositories
              </button>
              <SidebarNav onNavigate={() => setMobileMenuOpen(false)} />
            </div>
          </div>
        )}
      </div>

      {/* Main */}
      <main className="bg-field">
        {variant === "grid" && (
          <div className="border-border/60 bg-background/85 sticky top-[5.2rem] z-30 flex items-center border-y backdrop-blur-xl lg:hidden">
            <div className="relative min-w-0 flex-1 overflow-x-auto py-2">
              <div className="mx-auto flex w-max items-center gap-2 px-4">
                <a
                  href={SPONSORS[0].url}
                  target="_blank"
                  rel="sponsored noreferrer"
                  className="group flex shrink-0 items-center gap-1.5 rounded-full bg-sky-500/8 px-3 py-1.5 ring-1 ring-sky-500/25 ring-inset transition-colors hover:bg-sky-500/15"
                >
                  <span className="bg-background flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-md">
                    <img
                      src={SPONSORS[0].logo}
                      alt=""
                      width={14}
                      height={14}
                      className="h-3.5 w-3.5 object-contain"
                    />
                  </span>
                  <span className="text-foreground text-xs font-semibold">
                    {SPONSORS[0].name}
                  </span>
                </a>
                <a
                  href={SPONSORS[1].url}
                  target="_blank"
                  rel="sponsored noreferrer"
                  className="group flex shrink-0 items-center gap-1.5 rounded-full bg-violet-500/8 px-3 py-1.5 ring-1 ring-violet-500/25 ring-inset transition-colors hover:bg-violet-500/15"
                >
                  <span className="bg-background flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-md">
                    <img
                      src={SPONSORS[1].logo}
                      alt=""
                      width={14}
                      height={14}
                      className="h-3.5 w-3.5 object-contain"
                    />
                  </span>
                  <span className="text-foreground text-xs font-semibold">
                    {SPONSORS[1].name}
                  </span>
                </a>
              </div>
            </div>
          </div>
        )}

        {variant === "grid" ? (
          <div className="mx-auto max-w-[1500px] px-3 pt-5 pb-4 sm:px-4 lg:px-6 lg:pt-6 lg:pb-8">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-x-6 xl:grid-cols-[248px_minmax(0,1fr)_300px] 2xl:gap-x-8">
              <div className="hidden xl:block">
                <aside className="sticky top-[5.75rem] flex flex-col gap-5">
                  <SidebarNav />
                  <SidebarSignalCarousel posts={signalPosts} />
                </aside>
              </div>

              <div className="min-w-0">
                <MobileSignalCard post={signalPosts[0]} />
                {children}
              </div>

              <aside className="hidden lg:block">
                <div className="sticky top-[5.75rem] flex flex-col gap-4">
                  <FeaturedRail />
                </div>
              </aside>
            </div>
          </div>
        ) : (
          children
        )}
        <div id="mobile-dock-sentinel" aria-hidden="true" className="-mb-px h-px" />
      </main>

      <SiteFooter />
      <MobileDock />

      <SearchModal />
      <SubmitRepoModal />
      <SignInModal />
      <RepoModalHost />
      <AiAssistant />
    </div>
  );
}
