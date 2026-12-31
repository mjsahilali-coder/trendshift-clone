import { useParams } from "react-router-dom";
import { Link } from "@/components/AppLink";
import { ArrowLeft } from "lucide-react";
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
      className="bg-card text-card-foreground border-border overflow-hidden rounded-lg border"
    >
      <ol className="divide-border/70 divide-y">
        {posts.map((post) => (
          <li
            key={post.slug}
            className="grid gap-x-6 gap-y-1 px-4 py-5 md:grid-cols-[9.5rem_minmax(0,1fr)] md:px-6 md:py-7"
          >
            <time
              dateTime={post.datetime}
              className="text-muted-foreground font-mono text-xs whitespace-nowrap md:pt-1"
            >
              {post.timeLabel ?? post.date}
            </time>
            <div className="min-w-0">
              <h3 className="text-base/[1.45] font-semibold text-pretty">
                <Link
                  className="hover:text-primary transition-colors"
                  href={`/signal/posts/${post.slug}`}
                >
                  {post.title}
                </Link>
              </h3>
              {post.summary && (
                <p className="text-foreground/80 mt-2 text-sm/relaxed text-pretty">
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
        <MissingContent
          title="Signal post not found"
          message="This signal post is not available right now."
          backHref="/signal/posts"
          backLabel="All signal posts"
        />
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
      <div className="max-w-360 mx-auto px-4 pt-12 pb-4 sm:px-6 sm:pt-16 lg:px-8 lg:pb-6">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-col gap-12">
            <article>
              <div className="flex items-center gap-3.5">
                <nav aria-label="Breadcrumb">
                  <Link
                    className="text-primary hover:text-primary-hover focus-ring -ml-1 inline-flex h-9 items-center gap-2 rounded-sm px-1 text-[0.9375rem] font-medium outline-none hover:underline hover:underline-offset-4"
                    href="/signal/posts"
                  >
                    <ArrowLeft className="size-4" />
                    Signal posts
                  </Link>
                </nav>
                <div
                  role="none"
                  className="bg-border h-4 w-[1px] shrink-0"
                />
                <time
                  dateTime={post.datetime}
                  className="text-muted-foreground font-mono text-[0.8125rem]"
                >
                  {post.date}
                </time>
              </div>

              <h1 className="mt-3 max-w-[22em] text-[1.625rem]/[1.25] font-semibold tracking-[-0.015em] text-balance md:text-[2rem]/[1.25]">
                {post.title}
              </h1>

              <div className="text-foreground/80 mt-6 flex max-w-[62ch] flex-col gap-3 text-base/[1.75] text-pretty md:text-[1.0625rem]/[1.75]">
                {(post.content ?? []).map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>

              <SignalShareButtons title={post.title} slug={post.slug} />
            </article>

            <section
              aria-label="Where the figures come from"
              className="flex flex-col gap-4"
            >
              <article
                data-slot="surface"
                data-variant="panel"
                className="bg-card text-card-foreground border-border rounded-lg border p-0"
              >
                <SignalPostCharts
                  repos={post.repos}
                  datetime={post.datetime}
                  slug={post.slug}
                />
              </article>

              <div className="bg-foreground text-background rounded-lg px-4 py-5 md:px-6 md:py-7">
                <p className="max-w-[62ch] text-base leading-relaxed text-pretty opacity-85 md:text-lg">
                  Every signal post is built on Trendshift Signal, which lets
                  your AI agent answer the open-source questions a web search
                  can&apos;t
                </p>
                <div
                  data-testid="pitch-actions"
                  className="mt-7 flex flex-col gap-2 sm:flex-row sm:flex-wrap"
                >
                  <Link
                    data-slot="button"
                    href="/signal"
                    className="bg-background text-foreground hover:bg-background/90 focus-ring inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors"
                  >
                    Explore Trendshift Signal
                  </Link>
                  <a
                    href="https://x.com/intent/follow?screen_name=trendshift_io"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Follow @trendshift_io on X"
                    data-slot="button"
                    className="hover:bg-background/12 focus-ring inline-flex h-9 items-center justify-center gap-2 rounded-md border border-background/50 bg-transparent px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors"
                  >
                    Follow @trendshift_io on
                    <XLogo />
                  </a>
                </div>
              </div>
            </section>

            <section
              aria-label="More signal posts"
              className="flex flex-col gap-6"
            >
              <div>
                <h2 className="text-title md:text-headline mb-1.5">
                  More signal posts
                </h2>
                <div className="text-muted-foreground text-sm">
                  The 3 posts before this one
                </div>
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
