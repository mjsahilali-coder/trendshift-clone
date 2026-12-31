import { Link } from "@/components/AppLink";
import { Shell } from "@/components/Shell";
import { SignalFeaturedStrip } from "@/components/SignalFeaturedStrip";
import { getSignalPosts } from "@/services/api";
import { PageError, PageLoading } from "@/components/PageStatus";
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
      className="bg-card text-card-foreground border-border overflow-hidden rounded-lg border"
    >
      <div className="px-4 py-5 md:px-6 md:py-7">
        <time
          dateTime={post.datetime}
          className="text-muted-foreground font-mono text-xs"
        >
          {post.timeLabel ?? post.date}
        </time>
        <h3 className="text-title mt-2 tracking-[-0.01em] text-pretty md:text-[1.375rem]/[1.35]">
          <Link
            className="hover:text-primary transition-colors"
            href={`/signal/posts/${post.slug}`}
          >
            {post.title}
          </Link>
        </h3>
        {paragraphs.length > 0 && (
          <div className="text-foreground/80 mt-4 flex flex-col gap-3 text-base/[1.7] text-pretty">
            {paragraphs.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

function CompactList({ posts }: { posts: SignalPost[] }) {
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
      <div className="max-w-360 mx-auto px-4 pt-12 pb-4 sm:px-6 sm:pt-16 lg:px-8 lg:pb-6">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-col gap-12">
            <header>
              <h1 className="text-display text-balance">Signal posts</h1>
              <div className="mt-4">
                <p className="text-muted-foreground max-w-[62ch] text-base leading-relaxed text-pretty md:text-lg">
                  A few short findings a day on what&apos;s moving in open
                  source, each from a different aspect. Every post is built on
                  Trendshift Signal, which lets your AI agent answer the
                  open-source questions a web search can&apos;t
                </p>
                <div
                  data-testid="pitch-actions"
                  className="mt-7 flex flex-col gap-2 sm:flex-row sm:flex-wrap"
                >
                  <Link
                    data-slot="button"
                    href="/signal"
                    className="bg-primary text-primary-foreground hover:bg-primary-hover focus-ring inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors"
                  >
                    Explore Trendshift Signal
                  </Link>
                  <a
                    href="https://x.com/intent/follow?screen_name=trendshift_io"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Follow @trendshift_io on X"
                    data-slot="button"
                    className="border bg-background hover:bg-accent hover:text-accent-foreground dark:border-input focus-ring inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors"
                  >
                    Follow @trendshift_io on
                    <XLogo />
                  </a>
                </div>
              </div>
            </header>

            <SignalFeaturedStrip />

            {groups.length === 0 ? (
              <div
                data-slot="surface"
                data-variant="list"
                className="bg-card text-card-foreground border-border text-muted-foreground rounded-lg border p-6 text-sm"
              >
                No signal posts yet. Check back soon.
              </div>
            ) : (
              <div className="flex flex-col gap-12">
                {groups.map((group) => {
                  const featured = group.posts.filter((p) => p.featured);
                  const compact = group.posts.filter((p) => !p.featured);
                  return (
                    <section
                      key={group.key}
                      aria-label={group.heading}
                      className="flex flex-col gap-6"
                    >
                      <div>
                        <h2 className="text-title md:text-headline mb-1.5">
                          {group.heading}
                        </h2>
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
