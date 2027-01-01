import React, { useEffect, useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { SocialMention, SocialMentionsPayload } from "@/types/trendshift";
import { getRepoMentionsPage } from "@/services/api";
import {
  formatDistance,
  formatDistanceToNow,
  parseDateValue,
  startOfLocalDay,
} from "@/lib/relative-time";
import { HackerNewsIcon, RedditIcon, XPlatformIcon } from "./Icons";

const PHONE_LIMIT = 5;
const MAX_SNIPPET_LENGTH = 200;
const HIDDEN_ON_PHONE = "max-md:hidden";

function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  rsquo: "’",
  lsquo: "‘",
  ldquo: "“",
  rdquo: "”",
  copy: "©",
  reg: "®",
  trade: "™",
  middot: "·",
  bull: "•",
};

function decodeEntities(input: string): string {
  return input.replace(
    /&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/gi,
    (match, entity: string) => {
      if (entity[0] === "#") {
        const code =
          entity[1]?.toLowerCase() === "x"
            ? parseInt(entity.slice(2), 16)
            : parseInt(entity.slice(1), 10);
        if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
          try {
            return String.fromCodePoint(code);
          } catch {
            return match;
          }
        }
        return match;
      }
      return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
    }
  );
}

function truncateSnippet(text: string): string {
  if (text.length <= MAX_SNIPPET_LENGTH) return text;
  const head = text.slice(0, MAX_SNIPPET_LENGTH);
  const lastSpace = head.lastIndexOf(" ");
  const cut = lastSpace > MAX_SNIPPET_LENGTH * 0.6 ? head.slice(0, lastSpace) : head;
  return `${cut.trimEnd()}…`;
}

function cleanMentionText(raw: string | null | undefined): string {
  if (!raw) return "";
  let text = decodeEntities(raw);
  text = text.replace(/^\s*RT\s+@[A-Za-z0-9_]+\s*:\s*/i, "");
  text = text.replace(/^\s*(?:@[A-Za-z0-9_.-]+\s+)+/, "");
  text = text.replace(/https?:\/\/t\.co\/\S+/gi, " ");
  text = text.replace(/\s+/g, " ").trim();
  return truncateSnippet(text);
}

function formatAuthor(
  platform: SocialMention["platform"],
  handle: string | null | undefined
): string | null {
  const trimmed = (handle ?? "").trim();
  if (!trimmed) return null;
  if (platform === "reddit") {
    const name = trimmed.replace(/^\/?u\//i, "").replace(/^@/, "");
    return name ? `u/${name}` : null;
  }
  const name = trimmed.replace(/^@+/, "");
  return name ? `@${name}` : null;
}

function platformDisplayName(platform: SocialMention["platform"]): string {
  if (platform === "reddit") return "Reddit";
  if (platform === "hackernews") return "Hacker News";
  return "X";
}

function sourceLabel(platform: SocialMention["platform"], link: string): string {
  if (platform === "hackernews") return "Hacker News";
  try {
    const url = new URL(link);
    const host = url.hostname.replace(/^www\./i, "");
    if (platform === "reddit") {
      if (/^(?:(?:www|old|new)\.)?reddit\.com$|^redd\.it$/i.test(url.hostname)) {
        const match = url.pathname.match(/^\/r\/([^/?#]+)/i);
        if (match) return `r/${decodeURIComponent(match[1])}`;
      }
      return host;
    }
    return host;
  } catch {
    return platformDisplayName(platform);
  }
}

function chipClass(platform: SocialMention["platform"]): string {
  if (platform === "reddit") return "bg-platform-reddit/15";
  if (platform === "hackernews") return "bg-platform-hackernews/15";
  return "bg-foreground/10";
}

function platformBadge(platform: SocialMention["platform"]) {
  if (platform === "reddit") {
    return <RedditIcon className="size-3.5" />;
  }
  if (platform === "hackernews") {
    return <HackerNewsIcon className="size-3.5" />;
  }
  return <XPlatformIcon className="size-3.5" />;
}

function postCount(count: number): string {
  return count === 1 ? "1 post" : `${count} posts`;
}

function formatDayLabel(dayStart: number, now: Date): string {
  const date = new Date(dayStart);
  const sameYear = date.getFullYear() === now.getFullYear();
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(date);
}

function formatIsoDay(dayStart: number): string {
  const date = new Date(dayStart);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

type MentionGroup =
  | {
      kind: "day";
      key: string;
      label: string;
      count: string;
      mentions: SocialMention[];
    }
  | {
      kind: "gap";
      key: string;
      label: string;
    };

function buildGroups(mentions: SocialMention[], now: Date): MentionGroup[] {
  const buckets: Array<{ start: number | null; mentions: SocialMention[] }> = [];
  for (const mention of mentions) {
    const parsed = parseDateValue(mention.posted_at);
    const start = parsed ? startOfLocalDay(parsed) : null;
    const last = buckets[buckets.length - 1];
    if (last && last.start === start) {
      last.mentions.push(mention);
    } else {
      buckets.push({ start, mentions: [mention] });
    }
  }

  const groups: MentionGroup[] = [];
  buckets.forEach((bucket, index) => {
    const previousStart = index > 0 ? buckets[index - 1].start : null;
    if (
      previousStart !== null &&
      bucket.start !== null &&
      Math.abs(bucket.start - previousStart) >= 7 * 86_400_000
    ) {
      const distance = formatDistance(previousStart, bucket.start);
      groups.push({
        kind: "gap",
        key: `gap-${bucket.start}`,
        label: `${distance ?? "A while"} earlier`,
      });
    }
    if (bucket.start === null) {
      groups.push({
        kind: "day",
        key: `undated-${index}`,
        label: "Undated",
        count: postCount(bucket.mentions.length),
        mentions: bucket.mentions,
      });
    } else {
      groups.push({
        kind: "day",
        key: formatIsoDay(bucket.start),
        label: formatDayLabel(bucket.start, now),
        count: postCount(bucket.mentions.length),
        mentions: bucket.mentions,
      });
    }
  });
  return groups;
}

function MentionRow({
  mention,
  now,
  className,
}: {
  mention: SocialMention;
  now: number;
  className?: string;
}) {
  const author = formatAuthor(mention.platform, mention.author_handle);
  const content =
    cleanMentionText(mention.content ?? mention.title) ||
    cleanMentionText(mention.title) ||
    "Untitled mention";
  const displayName = platformDisplayName(mention.platform);
  const source = sourceLabel(mention.platform, mention.link);
  const timeLabel = formatDistanceToNow(mention.posted_at, now);

  return (
    <li
      className={cn(
        "group/mention has-[a:hover]:bg-resting/45 relative my-1.5 rounded-xl px-3 py-3 transition-colors sm:px-3.5",
        className
      )}
    >
      <span
        aria-hidden
        className="bg-card ring-border group-has-[a:hover]/mention:ring-primary/40 absolute top-3 -left-[38px] flex size-6.5 items-center justify-center rounded-full shadow-sm ring-2 transition-shadow sm:-left-[46px]"
      >
        {platformBadge(mention.platform)}
      </span>
      <p className="text-foreground text-body max-w-[68ch] break-words">
        {content}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <a
          href={mention.link}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            "text-foreground inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all hover:-translate-y-px hover:brightness-95 dark:hover:brightness-110",
            chipClass(mention.platform)
          )}
        >
          Read full on {displayName}
          {author && <span className="sr-only">, posted by {author}</span>}
          <ArrowUpRight className="size-3" />
        </a>
        <p className="text-muted-foreground text-xs">
          {author && <span className="text-foreground font-mono">{author}</span>}
          {author && " · "}
          {source}
          {timeLabel && ` · ${timeLabel}`}
        </p>
      </div>
    </li>
  );
}

export function RepoMentions({
  repositoryId,
  initialData,
}: {
  repositoryId: string;
  initialData: SocialMentionsPayload;
}) {
  const [items, setItems] = useState<SocialMention[]>(initialData.data);
  const [nextCursor, setNextCursor] = useState<string | null>(
    initialData.next_cursor ?? null
  );
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setItems(initialData.data);
    setNextCursor(initialData.next_cursor ?? null);
    setExpanded(false);
  }, [initialData]);

  const groups = useMemo(() => buildGroups(items, new Date(now)), [items, now]);

  const groupStartCounts = useMemo(() => {
    let running = 0;
    return groups.map((group) => {
      const start = running;
      if (group.kind === "day") running += group.mentions.length;
      return start;
    });
  }, [groups]);

  if (items.length === 0) {
    return (
      <div className="text-muted-foreground rounded-2xl border border-dashed border-border/80 bg-resting/20 px-4 py-10 text-center text-sm">
        No mentions found
      </div>
    );
  }

  const limited =
    !expanded && items.length <= initialData.data.length && items.length > PHONE_LIMIT;
  const phoneLimit = limited ? PHONE_LIMIT : undefined;
  const hasNextPage = Boolean(nextCursor);

  const loadNextPage = async () => {
    if (!nextCursor || loading) return;
    setLoading(true);
    try {
      const page = await getRepoMentionsPage(repositoryId, nextCursor);
      setItems((prev) => {
        const seen = new Set(prev.map((mention) => mention.id));
        return [...prev, ...page.data.filter((mention) => !seen.has(mention.id))];
      });
      setNextCursor(page.next_cursor ?? null);
    } catch {
      // keep the current page and cursor so the user can retry
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <ol className="flex flex-col">
        {groups.map((group, groupIndex) => {
          const startCount = groupStartCounts[groupIndex];
          const hiddenOnPhone =
            phoneLimit !== undefined && startCount >= phoneLimit;

          if (group.kind === "gap") {
            return (
              <li
                key={group.key}
                className={cn(
                  "grid grid-cols-1 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-x-5",
                  hiddenOnPhone && HIDDEN_ON_PHONE
                )}
              >
                <span aria-hidden className="hidden sm:block" />
                <span className="border-border text-muted-foreground ml-3 border-l-2 border-dashed py-2.5 pl-6 text-xs font-medium sm:ml-0 sm:pl-8">
                  {group.label}
                </span>
              </li>
            );
          }

          const visibleCount =
            phoneLimit === undefined
              ? group.mentions.length
              : Math.max(0, Math.min(group.mentions.length, phoneLimit - startCount));
          const truncated = !hiddenOnPhone && visibleCount < group.mentions.length;

          return (
            <li
              key={group.key}
              className={cn(
                "grid grid-cols-1 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-x-5",
                "animate-fade-in",
                hiddenOnPhone && HIDDEN_ON_PHONE
              )}
              style={{ animationDelay: `${0.04 * Math.min(groupIndex, 8)}s` }}
            >
              <div className="flex items-baseline gap-2 pt-3 pb-1 sm:block sm:pt-3.5 sm:pb-0 sm:text-right">
                <time
                  dateTime={group.key.startsWith("undated-") ? undefined : group.key}
                  className="text-primary block font-mono text-sm font-semibold tabular-nums"
                >
                  {group.label}
                </time>
                <span className="text-muted-foreground block text-xs sm:mt-0.5">
                  {truncated ? (
                    <>
                      <span className="md:hidden">{postCount(visibleCount)}</span>
                      <span className={HIDDEN_ON_PHONE}>{group.count}</span>
                    </>
                  ) : (
                    group.count
                  )}
                </span>
              </div>
              <ul className="border-border ml-3 border-l-2 py-1 pl-6 sm:ml-0 sm:pl-8">
                {group.mentions.map((mention, mentionIndex) => (
                  <MentionRow
                    key={mention.id}
                    mention={mention}
                    now={now}
                    className={
                      mentionIndex >= visibleCount ? HIDDEN_ON_PHONE : undefined
                    }
                  />
                ))}
              </ul>
            </li>
          );
        })}
      </ol>

      {limited && (
        <div className="mt-5 text-center md:hidden">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="btn-ghost focus-ring inline-flex h-9 min-w-36 items-center justify-center rounded-xl px-4 text-[13px] font-semibold outline-none"
          >
            Load more
          </button>
        </div>
      )}

      {hasNextPage && (
        <div className={cn("mt-5 text-center", limited && HIDDEN_ON_PHONE)}>
          <button
            type="button"
            onClick={loadNextPage}
            disabled={loading}
            className="btn-ghost focus-ring inline-flex h-9 min-w-36 items-center justify-center rounded-xl px-4 text-[13px] font-semibold outline-none disabled:pointer-events-none disabled:opacity-50"
          >
            {loading ? "Loading..." : "Load more"}
          </button>
        </div>
      )}
    </div>
  );
}
