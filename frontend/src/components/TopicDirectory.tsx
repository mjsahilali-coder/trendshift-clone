import React, { useMemo, useState } from "react";
import { Link } from "@/components/AppLink";
import { Search } from "lucide-react";
import type { TopicOverview } from "@/types/trendshift";

export function TopicDirectory({
  topics,
  excludeSlug,
}: {
  topics: TopicOverview[];
  excludeSlug?: string;
}) {
  const [query, setQuery] = useState("");

  const filteredCount = useMemo(() => {
    const q = query.trim().toLowerCase();
    return topics.filter(
      (t) =>
        t.slug !== excludeSlug &&
        (q === "" ||
          t.name.toLowerCase().includes(q) ||
          t.slug.toLowerCase().includes(q))
    ).length;
  }, [topics, excludeSlug, query]);

  const groups = useMemo(() => {
    const filtered = topics
      .filter((t) => t.slug !== excludeSlug)
      .filter((t) =>
        query.trim() === ""
          ? true
          : t.name.toLowerCase().includes(query.trim().toLowerCase()) ||
            t.slug.toLowerCase().includes(query.trim().toLowerCase())
      )
      .sort((a, b) => a.name.localeCompare(b.name));

    const map = new Map<string, TopicOverview[]>();
    for (const topic of filtered) {
      const letter = topic.name.charAt(0).toUpperCase();
      const list = map.get(letter) ?? [];
      list.push(topic);
      map.set(letter, list);
    }
    return Array.from(map.entries());
  }, [topics, excludeSlug, query]);

  return (
    <div className="border-border/70 bg-card text-card-foreground overflow-hidden rounded-[1.75rem] border shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_28px_70px_-52px_hsl(var(--scrim)/0.4)]">
      <div className="border-border/60 bg-resting/20 flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="relative w-full sm:max-w-sm">
          <Search className="text-primary pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search topics..."
            aria-label="Search topics"
            className="focus-ring border-border/70 bg-background/75 placeholder:text-muted-foreground hover:border-primary/40 focus:border-primary/50 h-11 w-full rounded-xl border pr-3.5 pl-10 text-sm transition-all outline-none"
          />
        </div>
        <span className="text-muted-foreground text-xs font-medium tabular-nums">
          {filteredCount} {filteredCount === 1 ? "topic" : "topics"}
        </span>
      </div>

      <div
        data-testid="topic-list-container"
        role="region"
        aria-label="All topics"
        className="focus-ring focus-visible:rounded-b-[1.75rem]"
      >
        <div className="flex flex-col gap-0.5 p-2 sm:p-3">
          {groups.length === 0 ? (
            <div className="text-muted-foreground px-4 py-14 text-center text-sm">
              No topics match{" "}
              <span className="text-foreground font-medium">
                &ldquo;{query}&rdquo;
              </span>
              .
            </div>
          ) : (
            groups.map(([letter, items]) => (
              <div
                key={letter}
                className="hover:bg-resting/30 flex gap-3 rounded-2xl px-3 py-3 transition-colors sm:gap-4 sm:px-4 sm:py-3.5"
              >
                <div className="flex w-7 shrink-0 justify-center pt-0.5 sm:w-9">
                  <span className="font-display text-primary bg-primary/10 grid size-7 place-items-center rounded-xl text-base leading-none sm:size-8 sm:text-lg">
                    {letter}
                  </span>
                </div>
                <div className="flex flex-wrap content-start gap-2">
                  {items.map((topic) => (
                    <Link
                      key={topic.slug}
                      href={`/topics/${topic.slug}`}
                      className="focus-ring group border-border/70 bg-card hover:border-primary/40 hover:bg-accent/70 inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-all duration-200 outline-none hover:-translate-y-px"
                    >
                      <span className="text-primary font-semibold">#</span>
                      <span>{topic.name}</span>
                      {typeof topic.repoCount === "number" && topic.repoCount > 0 && (
                        <span className="text-muted-foreground bg-resting/70 group-hover:bg-card ml-1 rounded-full px-1.5 py-px text-[10px] font-semibold tabular-nums transition-colors">
                          {topic.repoCount}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
