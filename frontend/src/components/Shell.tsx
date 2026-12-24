import React, { useEffect, useState } from "react";
import type { SignalPost } from "@/types/trendshift";
import { getSignalPosts } from "@/services/api";
import { SiteChrome } from "./SiteChrome";

let cachedPosts: SignalPost[] | null = null;
let cachedAt = 0;
const CACHE_TTL_MS = 60_000;

export function Shell({
  children,
  variant = "grid",
}: {
  children: React.ReactNode;
  variant?: "grid" | "standalone";
}) {
  const [signalPosts, setSignalPosts] = useState<SignalPost[]>(cachedPosts ?? []);

  useEffect(() => {
    let active = true;
    if (cachedPosts && Date.now() - cachedAt < CACHE_TTL_MS) {
      setSignalPosts(cachedPosts);
      return;
    }
    getSignalPosts()
      .then((posts) => {
        cachedPosts = posts;
        cachedAt = Date.now();
        if (active) setSignalPosts(posts);
      })
      .catch(() => {
        // sidebar renders a placeholder when posts are unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <SiteChrome signalPosts={signalPosts} variant={variant}>
      {children}
    </SiteChrome>
  );
}
