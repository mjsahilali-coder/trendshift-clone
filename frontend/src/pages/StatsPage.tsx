import React from "react";
import { Shell } from "@/components/Shell";
import { LanguageStats } from "@/components/LanguageStats";
import { PageError, PageLoading } from "@/components/PageStatus";
import { getLanguageStats } from "@/services/api";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

export default function StatsPage() {
  useDocumentTitle("Stats and charts based on GitHub engagement data | Trendshift");

  const { data: stats, error, loading, retry } = useAsyncData(
    (signal) => getLanguageStats(signal),
    []
  );

  return (
    <Shell>
      {stats ? (
        <LanguageStats stats={stats} />
      ) : loading ? (
        <PageLoading label="Loading language statistics..." />
      ) : (
        <PageError message={error ?? "Failed to load language statistics"} onRetry={retry} />
      )}
    </Shell>
  );
}
