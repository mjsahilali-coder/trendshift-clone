import { Link } from "@/components/AppLink";
import { Shell } from "@/components/Shell";
import { SignalFeaturedStrip } from "@/components/SignalFeaturedStrip";
import { getSignalPosts } from "@/services/api";
import { PageError, PageLoading } from "@/components/PageStatus";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentTitle } from "@/lib/useDocumentTitle";
import type { SignalPost } from "@/types/trendshift";
import { ArrowUpRight, Radio } from "lucide-react";

function XLogo() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="size-3.5 shrink-0"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function FeaturedArticle({ post }: { post: SignalPost }) {
  const paragraphs = (
    post.content && post.content.length > 0
      ? post.content
      : post.summary
        ? [post.summary]
        : []
  ).slice(0, 4);

  return (
    <article
      data-slot="surface"
      data-variant="list"
      className="group border-border/70 bg-card text-card-foreground hover:border-primary/30 relative overflow-hidden rounded-[1.75rem] border shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_24px_60px_-48px_hsl(var(--scrim)/0.45)] transition-all duration-300 hover:-translate-y-0.5"
    >
      <div
        aria-hidden="true"
        className="from-primary/[0.07] pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b to-transparent"
      />
      <div className="relative px-5 py-6 sm:px-7 sm:py-8">
        <time
          dateTime={post.datetime}
          className="border-primary/15 bg-primary/[0.07] text-primary inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium"
        >
          <span aria-hidden="true" className="bg-primary size-1.5 rounded-full" />
          {post.timeLabel ?? post.date}
        </time>
        <h3 className="mt-3 text-pretty text-xl leading-[1.3] font-semibold tracking-[-0.025em] sm:text-2xl/[1.3]">
          <Link
            className="hover:text-primary focus-ring rounded-sm transition-colors outline-none"
            href={`/signal/posts/${post.slug}`}
          >
            {post.title}
          </Link>
        </h3>
        {paragraphs.length > 0 && (
          <div className="text-foreground/80 mt-4 flex flex-col gap-3 text-[15px]/[1.75] text-pretty sm:text-base/[1.75]">
            {paragraphs.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        )}
        <Link
          href={`/signal/posts/${post.slug}`}
          className="text-primary focus-ring mt-5 inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold outline-none"
        >
          Read the post
          <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </Link>
      </div>
    </article>
  );
}

function CompactList({ posts }: { posts: SignalPost[] }) {
  return (
    <div
      data-slot="surface"
      data-variant="list"
      className="border-border/70 bg-card text-card-foreground overflow-hidden rounded-[1.75rem] border shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_24px_60px_-48px_hsl(var(--scrim)/0.4)]"
    >
      <ol className="divide-border/60 divide-y">
        {posts.map((post) => (
          <li
            key={post.slug}
            className="hover:bg-resting/25 group grid gap-x-6 gap-y-1.5 px-5 py-5 transition-colors md:grid-cols-[9.5rem_minmax(0,1fr)] md:px-7 md:py-6"
          >
            <time
              dateTime={post.datetime}
              className="text-muted-foreground font-mono text-[11px] whitespace-nowrap md:pt-1.5"
            >
              {post.timeLabel ?? post.date}
            </time>
            <div className="min-w-0">
              <h3 className="text-base/[1.45] font-semibold tracking-[-0.015em] text-pretty">
                <Link
                  className="hover:text-primary focus-ring rounded-sm transition-colors outline-none"
                  href={`/signal/posts/${post.slug}`}
                >
                  {post.title}
                </Link>
              </h3>
              {post.summary && (
                <p className="text-muted-foreground mt-1.5 text-sm/relaxed text-pretty">
                  {post.summary}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function SignalPostsPage() {
  useDocumentTitle("Signal posts | Trendshift");
  const { data, error, loading, retry } = useAsyncData(
    (signal) => getSignalPosts(signal),
    []
  );
  const posts = data ?? [];
  const sorted = [...posts].sort((a, b) =>
    (b.datetime ?? "").localeCompare(a.datetime ?? "")
  );

  const groups: Array<{
    key: string;
    heading: string;
    posts: SignalPost[];
  }> = [];
  for (const post of sorted) {
    const dt = post.datetime ? new Date(post.datetime) : null;
    const valid = dt && !Number.isNaN(dt.getTime());
    const key = valid ? dt.toISOString().slice(0, 10) : post.date;
    let group = groups.find((g) => g.key === key);
    if (!group) {
      group = {
        key,
        heading: valid
          ? dt.toLocaleDateString("en-US", {
              weekday: "long",
              month: "short",
              day: "numeric",
              year: "numeric",
              timeZone: "UTC",
            })
          : post.date,
        posts: [],
      };
      groups.push(group);
    }
    group.posts.push(post);
  }

  return (
    <Shell variant="standalone">
      {loading && !data ? (
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <PageLoading label="Loading signal posts..." />
        </div>
      ) : error && !data ? (
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <PageError message={error} onRetry={retry} />
        </div>
      ) : (
        <div className="max-w-360 animate-fade-in mx-auto px-4 pt-8 pb-4 sm:px-6 sm:pt-12 lg:px-8 lg:pb-6">
          <div className="mx-auto max-w-5xl">
            <div className="flex flex-col gap-10">
              <header className="hero-mesh border-border/70 bg-card relative overflow-hidden rounded-[2rem] border px-5 py-7 shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_32px_80px_-56px_hsl(var(--scrim)/0.45)] sm:px-8 sm:py-10">
                <div
                  aria-hidden="true"
                  className="bg-primary/10 pointer-events-none absolute -top-24 -right-16 size-56 rounded-full blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-24 left-1/3 size-48 rounded-full bg-amber-400/10 blur-3xl"
                />
                <div className="relative">
                  <div className="border-primary/20 bg-card/75 text-primary mb-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase shadow-sm backdrop-blur">
                    <Radio className="size-3.5" />
                    Signal dispatches
                  </div>
                  <h1 className="text-3xl leading-[1.05] font-bold tracking-[-0.045em] text-balance sm:text-5xl">
                    Signal{" "}
                    <span className="font-display text-primary font-normal tracking-[-0.01em] italic">
                      posts
                    </span>
                  </h1>
                  <div className="mt-4">
                    <p className="text-muted-foreground max-w-[62ch] text-[15px] leading-relaxed text-pretty sm:text-base md:text-lg">
                      A few short findings a day on what&apos;s moving in open
                      source, each from a different aspect. Every post is built
                      on Trendshift Signal, which lets your AI agent answer the
                      open-source questions a web search can&apos;t
                    </p>
                    <div
                      data-testid="pitch-actions"
                      className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap"
                    >
                      <Link
                        data-slot="button"
                        href="/signal"
                        className="btn-primary focus-ring h-11 px-5 text-sm whitespace-nowrap outline-none"
                      >
                        Explore Trendshift Signal
                      </Link>
                      <a
                        href="https://x.com/intent/follow?screen_name=trendshift_io"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Follow @trendshift_io on X"
                        data-slot="button"
                        className="btn-ghost focus-ring h-11 px-5 text-sm whitespace-nowrap outline-none"
                      >
                        Follow @trendshift_io on
                        <XLogo />
                      </a>
                    </div>
                  </div>
                </div>
              </header>

              <SignalFeaturedStrip />

              {groups.length === 0 ? (
                <div
                  data-slot="surface"
                  data-variant="list"
                  className="border-border/70 bg-card text-muted-foreground rounded-[1.75rem] border border-dashed p-10 text-center text-sm"
                >
                  No signal posts yet. Check back soon.
                </div>
              ) : (
                <div className="flex flex-col gap-10">
                  {groups.map((group) => {
                    const featured = group.posts.filter((p) => p.featured);
                    const compact = group.posts.filter((p) => !p.featured);
                    return (
                      <section
                        key={group.key}
                        aria-label={group.heading}
                        className="flex flex-col gap-5"
                      >
                        <div className="flex flex-wrap items-center gap-3 px-1">
                          <h2 className="text-xl leading-tight font-bold tracking-[-0.035em] sm:text-2xl">
                            {group.heading}
                          </h2>
                          <span className="border-border/70 bg-card/70 text-muted-foreground inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums shadow-sm backdrop-blur">
                            <span className="bg-primary size-1.5 rounded-full" />
                            {group.posts.length}{" "}
                            {group.posts.length === 1 ? "post" : "posts"}
                          </span>
                        </div>
                        <div className="flex flex-col gap-4">
                          {featured.map((post) => (
                            <FeaturedArticle key={post.slug} post={post} />
                          ))}
                          {compact.length > 0 && <CompactList posts={compact} />}
                        </div>
                      </section>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
