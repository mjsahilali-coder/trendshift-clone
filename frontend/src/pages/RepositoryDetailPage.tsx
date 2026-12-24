import React from "react";
import { useParams } from "react-router-dom";
import { Shell } from "@/components/Shell";
import { RepoDetailView } from "@/components/RepoDetailView";
import { MissingContent, PageError, PageLoading } from "@/components/PageStatus";
import { getRepoDetail } from "@/services/api";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

export default function RepositoryDetailPage() {
  const { id = "" } = useParams<{ id: string }>();

  const { data: detail, error, loading, retry } = useAsyncData(
    (signal) => getRepoDetail(id, signal),
    [id]
  );

  useDocumentTitle(
    detail
      ? `${detail.repo.fullName} — GitHub trending stats & insights | Trendshift`
      : "Repository | Trendshift"
  );

  if (loading) {
    return (
      <Shell variant="standalone">
        <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
          <PageLoading label="Loading repository insights..." />
        </div>
      </Shell>
    );
  }

  if (error) {
    return (
      <Shell variant="standalone">
        <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
          <PageError message={error} onRetry={retry} />
        </div>
      </Shell>
    );
  }

  if (!detail) {
    return (
      <Shell variant="standalone">
        <MissingContent
          title="Repository not found"
          message="This repository is not available in the live Trendshift or GitHub data."
          backHref="/"
          backLabel="Back to trending"
        />
      </Shell>
    );
  }

  const { repo } = detail;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: repo.fullName,
    codeRepository: repo.githubUrl,
    url: repo.githubUrl,
    programmingLanguage: repo.language ?? undefined,
    author: {
      "@type": "Person",
      name: repo.owner,
      url: `https://github.com/${repo.owner}`,
    },
    license: detail.license || undefined,
    dateCreated: detail.createdAt,
    dateModified: detail.lastUserCommitAt || detail.lastCommitAt || undefined,
    interactionStatistic: [
      {
        "@type": "InteractionCounter",
        interactionType: { "@type": "LikeAction" },
        userInteractionCount: repo.likes,
      },
      {
        "@type": "InteractionCounter",
        interactionType: { "@type": "CreateAction" },
        userInteractionCount: repo.forks,
      },
    ],
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `https://trendshift.io/repositories/${repo.id}`,
    },
  };

  return (
    <Shell variant="standalone">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <RepoDetailView detail={detail} />
    </Shell>
  );
}
