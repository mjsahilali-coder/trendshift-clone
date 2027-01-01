import { useParams } from "react-router-dom";
import { Link } from "@/components/AppLink";
import { ArrowLeft, Zap } from "lucide-react";
import { Shell } from "@/components/Shell";
import { SignalFeaturedStrip } from "@/components/SignalFeaturedStrip";
import { SignalPostCharts } from "@/components/SignalPostCharts";
import { SignalShareButtons } from "@/components/SignalShareButtons";
import { PageError, PageLoading, MissingContent } from "@/components/PageStatus";
import { getSignalPostDetail, getSignalPosts } from "@/services/api";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentTitle } from "@/lib/useDocumentTitle";
import type { SignalPost } from "@/types/trendshift";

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

function MorePostsList({ posts }: { posts: SignalPost[] }) {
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

export default function SignalPostDetailPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { data, error, loading, retry } = useAsyncData(
    async (signal) => {
      const [post, posts] = await Promise.all([
        getSignalPostDetail(slug, signal),
        getSignalPosts(signal),
      ]);
      return { post, posts };
    },
    [slug]
  );

  const post = data?.post ?? null;
  const posts = data?.posts ?? [];
  useDocumentTitle(post ? `${post.title} | Trendshift` : "Signal post | Trendshift");

  if (loading) {
    return (
      <Shell variant="standalone">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <PageLoading label="Loading signal post..." />
        </div>
      </Shell>
    );
  }

  if (error) {
    return (
      <Shell variant="standalone">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <PageError message={error} onRetry={retry} />
        </div>
      </Shell>
    );
  }

  if (!post) {
    return (
      <Shell variant="standalone">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <MissingContent
            title="Signal post not found"
            message="This signal post is not available right now."
            backHref="/signal/posts"
            backLabel="All signal posts"
          />
        </div>
      </Shell>
    );
  }

  const sorted = [...posts].sort((a, b) =>
    (b.datetime ?? "").localeCompare(a.datetime ?? "")
  );
  const idx = sorted.findIndex((p) => p.slug === post.slug);
  const more =
    idx >= 0
      ? sorted.slice(idx + 1, idx + 4)
      : sorted.filter((p) => p.slug !== post.slug).slice(0, 3);

  return (
    <Shell variant="standalone">
      <div className="max-w-360 animate-fade-in mx-auto px-4 pt-8 pb-4 sm:px-6 sm:pt-12 lg:px-8 lg:pb-6">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-col gap-10">
            <article className="hero-mesh border-border/70 bg-card relative overflow-hidden rounded-[2rem] border px-5 py-6 shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_32px_80px_-56px_hsl(var(--scrim)/0.45)] sm:px-8 sm:py-10">
              <div
                aria-hidden="true"
                className="bg-primary/10 pointer-events-none absolute -top-24 -right-16 size-56 rounded-full blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 left-1/3 size-48 rounded-full bg-amber-400/10 blur-3xl"
              />
              <div className="relative">
                <div className="flex flex-wrap items-center gap-3">
                  <nav aria-label="Breadcrumb">
                    <Link
                      className="btn-ghost focus-ring h-9 rounded-xl px-3.5 text-[13px] outline-none"
                      href="/signal/posts"
                    >
                      <ArrowLeft className="size-4" />
                      Signal posts
                    </Link>
                  </nav>
                  <div role="none" className="bg-border h-4 w-[1px] shrink-0" />
                  <time
                    dateTime={post.datetime}
                    className="border-primary/15 bg-primary/[0.07] text-primary inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium"
                  >
                    <span aria-hidden="true" className="bg-primary size-1.5 rounded-full" />
                    {post.date}
                  </time>
                </div>

                <h1 className="mt-4 max-w-[24em] text-[1.625rem]/[1.2] font-bold tracking-[-0.035em] text-balance sm:text-4xl/[1.15]">
                  {post.title}
                </h1>

                <div className="text-foreground/85 mt-6 flex max-w-[62ch] flex-col gap-3.5 text-[15px]/[1.75] text-pretty sm:text-base/[1.75] md:text-[17px]/[1.75]">
                  {(post.content ?? []).map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>

                <SignalShareButtons title={post.title} slug={post.slug} />
              </div>
            </article>

            <section
              aria-label="Where the figures come from"
              className="flex flex-col gap-4"
            >
              <article
                data-slot="surface"
                data-variant="panel"
                className="border-border/70 bg-card text-card-foreground overflow-hidden rounded-[1.75rem] border p-0 shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_24px_56px_-48px_hsl(var(--scrim)/0.42)]"
              >
                <SignalPostCharts
                  repos={post.repos}
                  datetime={post.datetime}
                  slug={post.slug}
                />
              </article>

              <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(150deg,#0d2118,#143425_55%,#1b4630)] px-5 py-6 md:px-8 md:py-8">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-24 -right-16 size-56 rounded-full bg-amber-400/15 blur-3xl"
                />
                <div className="relative">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] text-amber-200 uppercase">
                    <Zap className="size-3.5" />
                    Trendshift Signal
                  </span>
                  <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-pretty text-white/85 md:text-lg">
                    Every signal post is built on Trendshift Signal, which lets
                    your AI agent answer the open-source questions a web search
                    can&apos;t
                  </p>
                  <div
                    data-testid="pitch-actions"
                    className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap"
                  >
                    <Link
                      data-slot="button"
                      href="/signal"
                      className="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold whitespace-nowrap text-[#0d2118] shadow-[0_12px_28px_-14px_rgba(255,255,255,0.5)] transition-all duration-200 outline-none hover:-translate-y-0.5 hover:bg-white/90"
                    >
                      Explore Trendshift Signal
                    </Link>
                    <a
                      href="https://x.com/intent/follow?screen_name=trendshift_io"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Follow @trendshift_io on X"
                      data-slot="button"
                      className="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-5 text-sm font-semibold whitespace-nowrap text-white transition-colors outline-none hover:bg-white/10"
                    >
                      Follow @trendshift_io on
                      <XLogo />
                    </a>
                  </div>
                </div>
              </div>
            </section>

            <section
              aria-label="More signal posts"
              className="flex flex-col gap-5"
            >
              <div className="flex flex-wrap items-center gap-3 px-1">
                <h2 className="text-2xl leading-tight font-bold tracking-[-0.035em] sm:text-3xl">
                  More signal{" "}
                  <span className="font-display text-primary font-normal tracking-[-0.01em] italic">
                    posts
                  </span>
                </h2>
                <span className="text-muted-foreground text-sm">
                  The 3 posts before this one
                </span>
              </div>
              <SignalFeaturedStrip />
              {more.length > 0 && <MorePostsList posts={more} />}
            </section>
          </div>
        </div>
      </div>
    </Shell>
  );
}
