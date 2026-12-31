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
    `group focus-ring hover:bg-accent hover:text-accent-foreground flex w-full items-center gap-2 rounded-lg p-2 text-base transition-colors outline-none ${
      active ? "text-secondary-foreground font-semibold" : "text-foreground"
    }`;

  const subClass = (active: boolean) =>
    `${itemClass(active)} pl-8`;

  const panelClass = (open: boolean) =>
    `grid transition-[grid-template-rows,opacity] duration-200 ${
      open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
    }`;

  return (
    <nav aria-label="Site" className="flex flex-col gap-1">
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
          className="bg-accent group-hover:bg-card text-secondary-foreground ml-auto rounded-full px-2 py-1 text-xs leading-none font-semibold"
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
      <div className="bg-card h-64 animate-pulse rounded-lg border p-4" />
    );
  }
  const safeIndex = index % items.length;
  const post = items[safeIndex];
  return (
    <section
      data-slot="surface"
      data-variant="list"
      aria-label="Newest Signal posts"
      className="bg-card text-card-foreground border-border has-[[data-teaser-headline]:hover]:border-primary has-[[data-teaser-headline]:hover]:bg-accent/50 relative overflow-hidden rounded-lg border transition-[border-color,background-color]"
    >
      <div className="p-4">
        <div className="flex items-center gap-1.5">
          <p className="text-secondary-foreground flex items-center text-xs font-semibold">
            Signal post
          </p>
          <div className="relative z-10 ml-auto flex items-center gap-1.5">
            <span className="text-muted-foreground font-mono text-xs">
              {safeIndex + 1} of {items.length}
            </span>
            <button
              type="button"
              aria-label="Previous Signal post"
              onClick={() =>
                setIndex((i) => (i - 1 + items.length) % items.length)
              }
              className="focus-ring border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex size-8 items-center justify-center rounded-md border transition-colors"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Next Signal post"
              onClick={() => setIndex((i) => (i + 1) % items.length)}
              className="focus-ring border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground inline-flex size-8 items-center justify-center rounded-md border transition-colors"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
        <div className="mt-2">
          <Link
            href={`/signal/posts/${post.slug}`}
            data-teaser-headline="true"
            className="text-muted-foreground focus-ring after:absolute after:inset-0 after:content-[''] line-clamp-6 text-sm/relaxed"
          >
            {post.title}
          </Link>
          <time className="text-muted-foreground/90 mt-3 block font-mono text-xs">
            {post.date}
          </time>
        </div>
      </div>
      <p className="border-border bg-field text-muted-foreground border-t px-4 py-3 text-xs/relaxed tracking-tight whitespace-nowrap">
        Every post is built on{" "}
        <Link
          className="text-secondary-foreground focus-ring relative font-medium hover:underline hover:underline-offset-4"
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
        className="bg-card text-card-foreground border-border has-[[data-teaser-headline]:hover]:border-primary has-[[data-teaser-headline]:hover]:bg-accent/50 relative rounded-lg border p-4 transition-[border-color,background-color]"
      >
        <p className="text-secondary-foreground flex items-center text-xs font-semibold">
          Signal post
          <time className="text-muted-foreground ml-auto font-mono font-normal">
            {post.date}
          </time>
        </p>
        <Link
          data-teaser-headline="true"
          href={`/signal/posts/${post.slug}`}
          className="text-muted-foreground focus-ring after:absolute after:inset-0 after:content-[''] mt-1.5 line-clamp-3 text-sm/relaxed"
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
    <div role="search" className="relative hidden w-full rounded-md lg:block">
      <div
        role="tablist"
        aria-label="Search mode"
        className="bg-muted absolute top-1/2 left-1 z-[1] grid shrink-0 -translate-y-1/2 grid-cols-2 rounded-md p-0.75"
      >
        <span
          aria-hidden="true"
          className={`bg-segment-thumb shadow-segment-thumb pointer-events-none absolute inset-y-[3px] left-[3px] w-[calc(50%-3px)] rounded-[4px] transition-transform duration-150 ${
            searchMode === "ai" ? "translate-x-full" : ""
          }`}
        />
        <button
          type="button"
          onClick={() => setSearchMode("basic")}
          aria-selected={searchMode === "basic"}
          className={`relative z-10 inline-flex h-[26px] items-center gap-1 rounded-[4px] px-2.5 text-xs font-medium transition-colors ${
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
          className={`relative z-10 inline-flex h-[26px] items-center gap-1 rounded-[4px] px-2.5 text-xs font-medium transition-colors ${
            searchMode === "ai"
              ? "text-foreground"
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
        className="focus-ring text-foreground placeholder:text-muted-foreground bg-background block w-full truncate rounded-lg py-2 pr-10 pl-[12.25rem] text-sm ring-1 ring-border"
      />
      <Search className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" />
    </div>
  );
}

function FeaturedRail() {
  const { bookmarkedRepos } = useAppState();
  const savedList = Object.values(bookmarkedRepos);
  return (
    <>
      <div className="bg-card animate-in fade-in duration-normal overflow-hidden rounded-lg border">
        <div className="bg-primary/4 border-primary/10 flex items-center gap-1.5 border-b px-3.5 pt-3 pb-2.5">
          <span
            aria-hidden="true"
            className="inline-block h-1.5 w-1.5 rounded-full bg-yellow-400"
          />
          <h3 className="text-muted-foreground text-label">Featured</h3>
        </div>
        <div className="flex flex-col gap-3 p-2">
          {SPONSORS.map((sp) => (
            <a
              key={sp.name}
              href={sp.url}
              target="_blank"
              rel="sponsored noreferrer"
              className={`group flex items-start gap-2.5 rounded-lg p-2.5 ring-1 transition-[background-color,box-shadow] ${sp.ringClass}`}
            >
              <div className="bg-background ring-border/60 group-hover:ring-ring/30 flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg ring-1 transition-shadow">
                <img
                  src={sp.logo}
                  alt=""
                  width={24}
                  height={24}
                  className="h-6 w-6 object-contain"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <span className="text-foreground text-sm font-medium">
                    {sp.name}
                  </span>
                  <ArrowUpRight className="text-muted-foreground size-[11px] opacity-40 transition-[opacity,transform] group-hover:translate-x-0.5 group-hover:opacity-100" />
                </div>
                {sp.badge && (
                  <p className="text-label -ml-1.25 mt-0.5 leading-5 text-balance">
                    <span
                      className={`box-decoration-clone rounded-sm px-1.25 py-px ${sp.badgeClass}`}
                    >
                      {sp.badge}
                    </span>
                  </p>
                )}
                <p className="text-foreground mt-0.5 text-xs leading-relaxed">
                  {sp.description}
                </p>
              </div>
            </a>
          ))}
        </div>
        <div className="border-border flex flex-col border-t px-3.5 py-3">
          <p className="text-foreground text-sm leading-snug font-semibold">
            300K+ monthly visitors
          </p>
          <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">
            Want to advertise your product to high-intent tech audiences at a
            simple, flat rate?
          </p>
          <Link
            href="/advertise"
            className="border-border text-foreground hover:border-primary/50 hover:bg-primary/5 hover:text-primary mt-2 inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
          >
            Advertise on Trendshift
          </Link>
        </div>
      </div>

      {savedList.length > 0 && (
        <div className="bg-card animate-in fade-in duration-normal overflow-hidden rounded-lg border">
          <div className="bg-primary/4 border-primary/10 flex items-center gap-1.5 border-b px-3.5 pt-3 pb-2.5">
            <Bookmark className="size-3.5 text-primary" />
            <h3 className="text-muted-foreground text-label">Bookmarked</h3>
            <span className="text-muted-foreground ml-auto font-mono text-xs">
              {savedList.length}
            </span>
          </div>
          <div className="flex flex-col gap-1 p-2">
            {savedList.slice(0, 6).map((repo) => (
              <Link
                key={repo.id}
                href={`/repositories/${repo.id}`}
                className="hover:bg-accent flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs transition-colors"
              >
                <span className="text-foreground truncate font-medium">
                  {repo.fullName}
                </span>
                <span className="text-muted-foreground shrink-0 font-mono">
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
    "flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors first:rounded-l-full last:rounded-r-full";
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom)_+_1rem)] lg:hidden">
      <nav
        aria-label="Products"
        className="border-border bg-background/90 pointer-events-auto flex items-center rounded-full border shadow-lg backdrop-blur"
      >
        <Link
          href="/signal"
          className={`${linkBase} ${
            isSignal
              ? "text-primary bg-primary/10"
              : "text-foreground hover:text-primary hover:bg-primary/5"
          }`}
        >
          <Sparkles className="size-4" />
          Signal
        </Link>
        <Link
          href="/advertise"
          className={`${linkBase} border-border border-l ${
            isAdvertise
              ? "text-primary bg-primary/10"
              : "text-foreground hover:text-primary hover:bg-primary/5"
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
      className="bg-secondary border-primary/15 border-t"
      aria-labelledby="footer-heading"
    >
      <h2 id="footer-heading" className="sr-only">
        Footer
      </h2>
      <div className="mx-auto max-w-7xl px-6 pt-8 pb-12 lg:px-8">
        <div className="xl:grid xl:grid-cols-3 xl:gap-16">
          <div>
            <button
              type="button"
              aria-label="Scroll to top"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="cursor-pointer"
            >
              <img
                src="/trendshift-logo.svg"
                alt="Trendshift"
                width={160}
                height={64}
                className="h-16 w-auto dark:invert dark:hue-rotate-180"
              />
            </button>
            <p className="text-muted-foreground mt-3 text-sm leading-6">
              Your go-to destination for discovering trending open-source
              projects and uncovering the insights that matter
            </p>
          </div>

          <div className="mt-16 grid grid-cols-2 gap-8 md:grid-cols-3 xl:col-span-2 xl:mt-0 xl:pt-4">
            <div>
              <h3 className="text-muted-foreground text-sm font-semibold">
                Legal
              </h3>
              <ul role="list" className="mt-6 flex flex-col gap-2">
                <li>
                  <Link
                    href="/tos"
                    className="text-muted-foreground hover:text-primary text-sm"
                  >
                    Terms and conditions
                  </Link>
                </li>
                <li>
                  <Link
                    href="/privacy-policy"
                    className="text-muted-foreground hover:text-primary text-sm"
                  >
                    Privacy policy
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-muted-foreground text-sm font-semibold">
                More
              </h3>
              <ul role="list" className="mt-6 flex flex-col gap-2">
                <li>
                  <Link
                    href="/signal"
                    className="text-muted-foreground hover:text-primary text-sm"
                  >
                    Pricing
                  </Link>
                </li>
                <li>
                  <Link
                    href="/advertise"
                    className="text-muted-foreground hover:text-primary text-sm"
                  >
                    Advertise
                  </Link>
                </li>
                <li>
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    href="https://github.com/liweiyi88/onedump"
                    className="text-muted-foreground hover:text-primary text-sm"
                  >
                    onedump
                  </a>
                </li>
                <li>
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    href="https://github.com/liweiyi88/gosnakego"
                    className="text-muted-foreground hover:text-primary text-sm"
                  >
                    gosnakego
                  </a>
                </li>
                <li>
                  <a
                    href="mailto:hello@trendshift.io"
                    className="text-muted-foreground hover:text-primary text-sm"
                  >
                    Contact us
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-muted-foreground text-sm font-semibold">
                Social
              </h3>
              <ul role="list" className="mt-6 flex flex-col gap-2">
                <li>
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    href="https://x.com/trendshift_io"
                    className="text-muted-foreground hover:text-primary inline-flex items-center gap-2 text-sm"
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
                    className="text-muted-foreground hover:text-primary inline-flex items-center gap-2 text-sm"
                  >
                    <Github className="size-4" />
                    GitHub
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-col items-center justify-center gap-4">
          <img
            src="/owl-clap.svg"
            alt=""
            width={168}
            height={168}
            className="h-auto w-42"
          />
          <div className="text-muted-foreground text-center text-xs leading-5">
            What they build speaks louder than words
            <div className="mt-1.5">
              © 2026 Trendshift, created by{" "}
              <a
                className="underline"
                href="https://julianli.co/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Julian Li
              </a>{" "}
              with ❤️
            </div>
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
    `group focus-ring relative rounded-md px-3 py-2 text-sm font-medium transition-colors outline-none ${
      active ? "text-primary" : "text-foreground hover:text-primary"
    }`;

  const sparkle = (
    <span
      className={`bg-primary absolute -bottom-1 left-0 h-0.5 w-full origin-left rounded-full transition-transform ${
        pathname.startsWith("/signal") ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
      }`}
    />
  );
  const advertiseUnderline = (
    <span
      className={`bg-primary absolute -bottom-1 left-0 h-0.5 w-full origin-left rounded-full transition-transform ${
        pathname.startsWith("/advertise") ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
      }`}
    />
  );

  return (
    <div className="bg-field flex min-h-screen flex-col">
      {/* Header */}
      <div className="pointer-events-none sticky top-0 z-40 lg:relative">
        <nav
          aria-label="Main"
          className="bg-secondary/80 border-primary/15 pointer-events-auto border-b backdrop-blur-sm"
        >
          <div className="mx-auto px-4 sm:px-6 lg:px-8">
            <div className="relative flex h-16 items-center justify-between gap-4 lg:grid lg:grid-cols-[minmax(160px,1fr)_minmax(0,48rem)_auto]">
              <div className="w-30 font-semibold sm:w-40">
                <Link href="/" aria-label="Trendshift home">
                  <img
                    src="/trendshift-logo.svg"
                    alt="Trendshift"
                    width={160}
                    height={64}
                    className="h-16 w-auto dark:invert dark:hue-rotate-180"
                  />
                </Link>
              </div>

              <HeaderSearch />

              <div className="flex items-center gap-2 sm:gap-3 lg:justify-self-end">
                <nav className="hidden shrink-0 items-center gap-2 lg:flex xl:gap-3">
                  <Link
                    href="/signal"
                    aria-current={pathname.startsWith("/signal") ? "page" : undefined}
                    className={navLinkClass(pathname.startsWith("/signal"))}
                  >
                    Signal
                    {sparkle}
                  </Link>
                  <Link
                    href="/advertise"
                    aria-current={pathname.startsWith("/advertise") ? "page" : undefined}
                    className={navLinkClass(pathname.startsWith("/advertise"))}
                  >
                    Advertise
                    {advertiseUnderline}
                  </Link>
                  <HeaderScanControl />
                </nav>

                <div className="lg:hidden">
                  <HeaderScanControl compact />
                </div>

                <div className="hidden items-center gap-2 lg:flex">
                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label="Toggle color theme"
                    className="text-muted-foreground hover:bg-accent hover:text-foreground inline-flex size-8 items-center justify-center rounded-md transition-colors"
                  >
                    {theme === "dark" ? (
                      <Sun className="size-4" />
                    ) : (
                      <Moon className="size-4" />
                    )}
                  </button>
                  {user ? (
                    <div className="border-border bg-background flex h-8 items-center gap-1.5 rounded-md border px-1.5">
                      <UserAvatar
                        username={user.username}
                        avatarUrl={user.avatarUrl}
                        size={20}
                      />
                      <span className="text-foreground hidden max-w-[100px] truncate text-xs font-medium sm:inline">
                        {user.username}
                      </span>
                      <button
                        type="button"
                        onClick={signOut}
                        title="Sign out"
                        aria-label="Sign out"
                        className="text-muted-foreground hover:bg-accent hover:text-foreground rounded p-1"
                      >
                        <LogOut className="size-3.5" />
                      </button>
                    </div>
                  ) : (
                    <Link
                      href="/login"
                      className="bg-primary text-primary-foreground hover:bg-primary-hover inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors"
                    >
                      Sign in
                    </Link>
                  )}
                </div>

                <div className="flex items-center gap-2 xl:hidden">
                  <button
                    type="button"
                    onClick={() => setSearchOpen(true)}
                    aria-label="Open search"
                    className="border-border bg-secondary text-muted-foreground hover:bg-accent hover:text-foreground flex items-center rounded border p-2 lg:hidden"
                  >
                    <Search className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen((v) => !v)}
                    aria-label="Toggle navigation menu"
                    aria-expanded={mobileMenuOpen}
                    className="border-border bg-secondary text-muted-foreground hover:bg-accent hover:text-foreground flex items-center rounded border p-2"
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
          <div className="pointer-events-auto border-b bg-background px-4 py-4 shadow-lg xl:hidden">
            <div className="mx-auto max-w-3xl space-y-3">
              <div className="flex items-center justify-between gap-2">
                {user ? (
                  <div className="flex items-center gap-2">
                    <UserAvatar
                      username={user.username}
                      avatarUrl={user.avatarUrl}
                      size={24}
                    />
                    <span className="text-foreground text-sm font-medium">
                      {user.username}
                    </span>
                    <button
                      type="button"
                      onClick={signOut}
                      className="text-muted-foreground hover:text-foreground text-xs underline"
                    >
                      Sign out
                    </button>
                  </div>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="bg-primary text-primary-foreground hover:bg-primary-hover inline-flex h-8 items-center rounded-md px-3 text-sm font-medium"
                  >
                    Sign in
                  </Link>
                )}
                <div className="flex items-center gap-3">
                  <Link
                    href="/signal"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-foreground hover:text-primary text-sm font-medium"
                  >
                    Signal
                  </Link>
                  <Link
                    href="/advertise"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-foreground hover:text-primary text-sm font-medium"
                  >
                    Advertise
                  </Link>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label="Toggle color theme"
                    className="text-muted-foreground hover:bg-accent hover:text-foreground inline-flex size-8 items-center justify-center rounded-md"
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
                className="border-primary/35 bg-primary/10 text-primary focus-ring inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border text-sm font-semibold"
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
          <div className="border-border/60 bg-background/95 sticky top-16 z-30 flex items-center border-b backdrop-blur-md lg:hidden">
            <div className="relative min-w-0 flex-1 overflow-x-auto py-2.5">
              <div className="mx-auto flex w-max items-center gap-4 px-4">
                <a
                  href={SPONSORS[0].url}
                  target="_blank"
                  rel="sponsored noreferrer"
                  className="group flex shrink-0 items-center gap-1.5 rounded-full bg-sky-500/8 px-3 py-1 ring-1 ring-sky-500/25 ring-inset transition-colors hover:bg-sky-500/15"
                >
                  <span className="bg-background flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded">
                    <img
                      src={SPONSORS[0].logo}
                      alt=""
                      width={14}
                      height={14}
                      className="h-3.5 w-3.5 object-contain"
                    />
                  </span>
                  <span className="text-foreground text-xs font-medium">
                    {SPONSORS[0].name}
                  </span>
                </a>
                <a
                  href={SPONSORS[1].url}
                  target="_blank"
                  rel="sponsored noreferrer"
                  className="group flex shrink-0 items-center gap-1.5 rounded-full bg-violet-500/8 px-3 py-1 ring-1 ring-violet-500/25 ring-inset transition-colors hover:bg-violet-500/15"
                >
                  <span className="bg-background flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded">
                    <img
                      src={SPONSORS[1].logo}
                      alt=""
                      width={14}
                      height={14}
                      className="h-3.5 w-3.5 object-contain"
                    />
                  </span>
                  <span className="text-foreground text-xs font-medium">
                    {SPONSORS[1].name}
                  </span>
                </a>
              </div>
            </div>
          </div>
        )}

        {variant === "grid" ? (
          <div className="mx-auto px-4 pt-12 pb-4 sm:px-6 lg:px-8 lg:pb-6">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-x-8 xl:grid-cols-[240px_minmax(0,1fr)_300px] 2xl:gap-x-10">
              <div className="hidden xl:block">
                <aside className="sticky top-6 flex flex-col gap-6">
                  <SidebarNav />
                  <SidebarSignalCarousel posts={signalPosts} />
                </aside>
              </div>

              <div className="min-w-0">
                <MobileSignalCard post={signalPosts[0]} />
                {children}
              </div>

              <aside className="hidden lg:block">
                <div className="sticky top-6 flex flex-col gap-4">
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
