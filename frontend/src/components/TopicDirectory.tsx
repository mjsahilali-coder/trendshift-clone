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
    <div className="bg-card text-card-foreground border-border rounded-xl border">
      <div className="p-6 pt-6">
        <div className="relative mb-5 max-w-sm">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search topics..."
            aria-label="Search topics"
            className="focus-ring border-border placeholder:text-muted-foreground flex h-9 w-full rounded-md border bg-transparent px-3 py-1 pl-9 text-base outline-none md:text-sm"
          />
        </div>

        <div
          data-testid="topic-list-container"
          role="region"
          aria-label="All topics"
          className="focus-ring focus-visible:rounded-md"
        >
          <div className="-mx-6 flex flex-col pb-2">
            {groups.length === 0 ? (
              <p className="text-muted-foreground px-6 py-4 text-sm">
                No topics match &ldquo;{query}&rdquo;.
              </p>
            ) : (
              groups.map(([letter, items], groupIndex) => (
                <div
                  key={letter}
                  className={`flex gap-3 px-6 py-4 ${
                    groupIndex % 2 === 1 ? "bg-accent/60" : ""
                  }`}
                >
                  <div className="text-primary w-8 shrink-0 pt-1 text-lg font-bold">
                    {letter}
                  </div>
                  <div className="flex flex-wrap gap-3.5 sm:gap-3">
                    {items.map((topic) => (
                      <Link
                        key={topic.slug}
                        href={`/topics/${topic.slug}`}
                        className={`focus-ring border-primary/20 hover:bg-primary/10 flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors outline-none sm:text-sm ${
                          groupIndex % 2 === 1 ? "bg-card" : "bg-primary/5"
                        }`}
                      >
                        <span className="text-primary text-xs font-semibold sm:text-sm">
                          #
                        </span>
                        {topic.name}
                      </Link>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
