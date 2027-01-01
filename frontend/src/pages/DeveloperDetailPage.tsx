import React, { useState } from "react";
import { useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Sparkles } from "lucide-react";
import { Link } from "@/components/AppLink";
import { Shell } from "@/components/Shell";
import { RepoCard } from "@/components/RepoCard";
import { PageError, PageLoading } from "@/components/PageStatus";
import { getDeveloper } from "@/services/api";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

function Avatar({ src, username }: { src: string; username: string }) {
  const [failed, setFailed] = useState(false);
  const initials =
    username.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "GH";
  return (
    <span className="border-primary/25 from-primary/15 relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl border-2 bg-gradient-to-br to-amber-300/25 text-lg font-bold text-primary shadow-sm">
      <span aria-hidden="true">{initials}</span>
      {src && !failed && (
        <img
          src={src}
          alt={username}
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </span>
  );
}

export default function DeveloperDetailPage() {
  const { id = "" } = useParams<{ id: string }>();

  const { data, error, loading, retry } = useAsyncData(
    (signal) => getDeveloper(id, signal),
    [id]
  );

  const dev = data?.developer ?? null;
  const repos = data?.repositories ?? [];
  useDocumentTitle(
    `${dev?.username ?? id} | GitHub trending developers | Trendshift`
  );

  return (
    <Shell>
      {loading ? (
        <PageLoading label="Loading developer..." />
      ) : error ? (
        <PageError message={error} onRetry={retry} />
      ) : (
        <div className="animate-fade-in">
          <section className="mb-0">
            <div className="border-border/70 bg-card text-card-foreground overflow-hidden rounded-[1.75rem] border shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_32px_80px_-56px_hsl(var(--scrim)/0.45)]">
              <div className="hero-mesh border-border/60 relative overflow-hidden border-b px-5 py-6 sm:px-7 sm:py-8">
                <div
                  aria-hidden="true"
                  className="bg-primary/10 pointer-events-none absolute -top-24 -right-16 size-56 rounded-full blur-3xl"
                />
                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-center gap-4">
                    {dev && (
                      <Avatar src={dev.avatarUrl} username={dev.username} />
                    )}
                    <div className="min-w-0">
                      <div className="border-primary/20 bg-card/75 text-primary mb-2.5 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase shadow-sm backdrop-blur">
                        <Sparkles className="size-3.5" />
                        GitHub trending developer
                      </div>
                      <h1 className="text-3xl leading-[1.08] font-bold tracking-[-0.045em] break-all sm:text-4xl">
                        {dev?.username ?? id}
                      </h1>
                      {dev?.name && dev.name !== dev.username && (
                        <p className="text-muted-foreground mt-1 text-sm">
                          {dev.name}
                        </p>
                      )}
                      {dev && (
                        <p className="text-muted-foreground mt-2 flex flex-wrap items-center gap-1.5 text-xs sm:text-[13px]">
                          Featured on GitHub Trending
                          <span className="bg-primary/10 text-primary inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums">
                            {dev.featuredCount ?? 0}
                          </span>
                          times of all days
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {dev && (
                      <a
                        href={dev.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary focus-ring h-9 rounded-xl px-3.5 text-xs outline-none"
                      >
                        GitHub
                        <ArrowUpRight className="size-3.5" />
                      </a>
                    )}
                    <Link
                      href="/trending/developers"
                      className="btn-ghost focus-ring h-9 rounded-xl px-3.5 text-xs outline-none"
                    >
                      <ArrowLeft className="size-3.5" />
                      All developers
                    </Link>
                  </div>
                </div>
              </div>

              <div className="bg-resting/25 p-3 sm:p-4">
                {repos.length === 0 ? (
                  <div className="text-muted-foreground rounded-2xl border border-dashed border-border/80 bg-card/50 px-4 py-14 text-center text-sm">
                    No trending repositories tracked for this developer right
                    now.
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {repos.map((repo) => (
                      <RepoCard
                        key={`${repo.id}-${repo.fullName}`}
                        repo={repo}
                        showRank={false}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </Shell>
  );
}
