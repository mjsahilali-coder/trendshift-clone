import React, { useState } from "react";
import { Heart, Bookmark } from "lucide-react";
import type { TrendingRepo } from "@/types/trendshift";
import { useAppState } from "./AppStateProvider";

const MARK_BASE =
  "focus-ring relative z-10 inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-semibold tabular-nums transition-all outline-none [&_svg]:size-4";

export function RepoDetailActions({ repo }: { repo: TrendingRepo }) {
  const { likedIds, bookmarkedRepos, toggleLike, toggleBookmark } = useAppState();
  const isLiked = Boolean(likedIds[repo.id]);
  const isBookmarked = Boolean(bookmarkedRepos[repo.id]);
  const [likePopping, setLikePopping] = useState(false);
  const [bookmarkPopping, setBookmarkPopping] = useState(false);

  const likeCount = repo.likes + (isLiked ? 1 : 0);
  const bookmarkCount = repo.bookmarks + (isBookmarked ? 1 : 0);
  const likeLabel =
    likeCount === 1
      ? `Like ${repo.fullName}, 1 like`
      : `Like ${repo.fullName}, ${likeCount.toLocaleString("en-US")} likes`;
  const bookmarkLabel =
    bookmarkCount === 1
      ? `Bookmark ${repo.fullName}, 1 bookmark`
      : `Bookmark ${repo.fullName}, ${bookmarkCount.toLocaleString("en-US")} bookmarks`;

  return (
    <>
      <button
        type="button"
        aria-pressed={isLiked}
        onClick={() => {
          if (!isLiked) setLikePopping(true);
          toggleLike(repo.id);
        }}
        className={`${MARK_BASE} ${
          isLiked
            ? "border-like/45 bg-like/10 text-like shadow-[0_6px_16px_-10px_hsl(var(--like)/0.7)]"
            : "border-border/70 bg-background/70 text-muted-foreground hover:-translate-y-0.5 hover:border-like/45 hover:bg-like/10 hover:text-like dark:border-border"
        }`}
      >
        <span
          aria-hidden
          onAnimationEnd={() => setLikePopping(false)}
          className={`inline-flex ${likePopping ? "mark-pop" : ""}`}
        >
          <Heart className={isLiked ? "fill-current" : ""} />
        </span>
        <span className="sr-only">{likeLabel}</span>
        <span aria-hidden className="min-w-[2ch] text-left">
          {likeCount}
        </span>
      </button>

      <button
        type="button"
        aria-pressed={isBookmarked}
        onClick={() => {
          if (!isBookmarked) setBookmarkPopping(true);
          toggleBookmark(repo);
        }}
        className={`${MARK_BASE} ${
          isBookmarked
            ? "border-primary/50 bg-primary/10 text-mark-on shadow-[0_6px_16px_-10px_hsl(var(--primary)/0.7)]"
            : "border-border/70 bg-background/70 text-muted-foreground hover:-translate-y-0.5 hover:border-primary/50 hover:bg-primary/10 hover:text-mark-on dark:border-border"
        }`}
      >
        <span
          aria-hidden
          onAnimationEnd={() => setBookmarkPopping(false)}
          className={`inline-flex ${bookmarkPopping ? "mark-pop" : ""}`}
        >
          <Bookmark className={isBookmarked ? "fill-current" : ""} />
        </span>
        <span className="sr-only">{bookmarkLabel}</span>
        <span aria-hidden className="min-w-[2ch] text-left">
          {bookmarkCount}
        </span>
      </button>
    </>
  );
}
