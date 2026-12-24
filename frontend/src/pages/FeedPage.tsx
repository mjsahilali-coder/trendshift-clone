import React from "react";
import { Shell } from "@/components/Shell";
import { TrendingFeedView } from "@/components/TrendingFeedView";
import { PageError, PageLoading } from "@/components/PageStatus";
import { getTrendingFeed } from "@/services/api";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentTitle } from "@/lib/useDocumentTitle";
import type { TrendingTier } from "@/types/trendshift";

const PAGE_COPY: Record<
  TrendingTier,
  { title: string; heading?: string; subtitle?: string }
> = {
  daily: {
    title: "Live trending GitHub repositories — daily momentum ranking | Trendshift",
  },
  weekly: {
    title: "Weekly trending GitHub repositories | Trendshift",
    heading: "Weekly trending repositories",
    subtitle:
      "Weekly trending repositories with sustained momentum, not one-day spikes. An alternative to GitHub Trending's weekly view",
  },
  monthly: {
    title: "Monthly trending GitHub repositories | Trendshift",
    heading: "Monthly trending repositories",
    subtitle:
      "Monthly trending repositories with sustained momentum across the full month, not just one strong week",
  },
  yearly: {
    title: "Yearly trending GitHub repositories | Trendshift",
    heading: "Yearly trending repositories",
    subtitle:
      "Yearly trending repositories with sustained momentum across the full year, not just one strong month",
  },
};

export function FeedPage({ tier }: { tier: TrendingTier }) {
  const copy = PAGE_COPY[tier];
  useDocumentTitle(copy.title);

  const { data, error, loading, retry } = useAsyncData(
    (signal) => getTrendingFeed(tier, {}, signal),
    [tier]
  );

  return (
    <Shell>
      {data ? (
        <TrendingFeedView
          key={tier}
          initialData={data}
          heading={copy.heading}
          subtitle={copy.subtitle}
        />
      ) : loading ? (
        <PageLoading label="Loading trending repositories..." />
      ) : (
        <PageError message={error ?? "Failed to load trending repositories"} onRetry={retry} />
      )}
    </Shell>
  );
}
