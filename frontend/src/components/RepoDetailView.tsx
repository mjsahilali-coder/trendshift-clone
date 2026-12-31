import React from "react";
import { Link } from "@/components/AppLink";
import {
  Container,
  GitCommitHorizontal,
  GitFork,
  GitGraph,
  Scale,
  Star,
  Users,
  Zap,
} from "lucide-react";
import type { RepoDetailData } from "@/types/trendshift";
import { ActivityChart } from "./ActivityChart";
import { RepoDetailActions } from "./RepoDetailActions";
import { RepoMentions } from "./RepoMentions";
import { RelativeTime } from "./RelativeTime";
import { RepoSecurityScanControl } from "./RepoSecurityScanControl";
import { SignalFeaturedStrip } from "./SignalFeaturedStrip";

const GITHUB_ICON_PATH =
  "M9 19c-4.3 1.4 -4.3 -2.5 -6 -3m12 5v-3.5c0 -1 .1 -1.4 -.5 -2c2.8 -.3 5.5 -1.4 5.5 -6a4.6 4.6 0 0 0 -1.3 -3.2a4.2 4.2 0 0 0 -.1 -3.2s-1.1 -.3 -3.5 1.3a12.3 12.3 0 0 0 -6.2 0c-2.4 -1.6 -3.5 -1.3 -3.5 -1.3a4.2 4.2 0 0 0 -.1 3.2a4.6 4.6 0 0 0 -1.3 3.2c0 4.6 2.7 5.7 5.5 6c-.6 .6 -.6 1.2 -.5 2v3.5";

const VISIT_BUTTON_CLASSES =
  "inline-flex items-center justify-center whitespace-nowrap font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-ring aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive bg-foreground text-background hover:bg-foreground/80 h-8 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5 text-xs";

export function RepoDetailView({ detail }: { detail: RepoDetailData }) {
  const { repo } = detail;
  const languageColor = repo.languageColor ?? "#6e7681";

  return (
    <div className="min-h-screen">
      <div className="mx-auto px-4 sm:px-6 lg:px-8 max-w-360 pt-12 sm:pt-16 pb-14 sm:pb-16">
        <section className="mb-0">
          <div className="flex flex-wrap items-start gap-x-12 gap-y-8">
            <div className="min-w-0 flex-[1_1_35rem]">
              <h1 className="text-primary text-title break-words">
                {repo.fullName}
              </h1>

              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
                <div className="flex items-center">
                  <a
                    href={repo.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={VISIT_BUTTON_CLASSES}
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="shrink-0 h-3.5 w-3.5"
                    >
                      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
                      <path d={GITHUB_ICON_PATH} />
                    </svg>
                    Visit GitHub
                  </a>
                </div>
                <RepoDetailActions repo={repo} />
              </div>

              <RepoSecurityScanControl
                repositoryId={repo.id}
                repositoryFullName={repo.fullName}
              />

              <div className="mt-5">
                <div className="grid grid-cols-2 items-center gap-4 text-xs md:grid-cols-3 lg:flex lg:flex-wrap 2xl:grid-cols-1">
                  {repo.language && (
                    <div className="text-muted-foreground flex items-center text-xs md:text-xs">
                      <span
                        className="mr-1 h-[10px] w-[10px] shrink-0 rounded-full md:h-3 md:w-3"
                        style={{ backgroundColor: languageColor }}
                      />
                      {repo.language}
                    </div>
                  )}

                  <div className="flex items-center gap-1">
                    <Star className="shrink-0 text-yellow-400" size={16} />
                    {repo.starsFormatted}
                  </div>

                  <div className="flex items-center gap-1">
                    <GitFork className="shrink-0" size={16} />
                    {repo.forksFormatted || String(repo.forks ?? 0)}
                  </div>

                  <div className="flex items-center gap-1">
                    <Users className="shrink-0" size={16} />
                    {detail.contributorsCount}
                    {" contributors"}
                  </div>

                  <RelativeTime
                    date={detail.lastCommitAt}
                    prefix="last commit "
                    icon={<GitGraph className="shrink-0" size={16} />}
                  />

                  <RelativeTime
                    date={detail.lastUserCommitAt}
                    prefix="last user commit "
                    icon={<GitCommitHorizontal className="shrink-0" size={16} />}
                  />

                  {detail.license && (
                    <div className="flex items-center gap-1">
                      <Scale className="shrink-0" size={16} />
                      {detail.license}
                    </div>
                  )}

                  <RelativeTime
                    date={detail.createdAt}
                    prefix="created "
                    icon={<Container className="shrink-0" size={16} />}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section
        data-band-tone="tinted"
        className="group/band border-border/70 bg-accent/50 border-y last:border-b-0"
      >
        <div className="mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 max-w-360 group-last/band:pb-4">
          <SignalFeaturedStrip className="mb-12 hidden lg:block" />
          <div>
            <h2 className="text-title md:text-headline mb-1.5">Momentum</h2>
            <div className="text-muted-foreground text-sm">
              How fast {repo.fullName} is gaining stars, and where it lands on
              Trendshift and GitHub Trending
            </div>
          </div>
          <div className="mt-6 flex flex-col gap-6">
            <article className="bg-card text-card-foreground border-border rounded-lg border p-0">
              <header className="border-border/70 border-b px-4 py-3.5 md:px-6 md:py-4">
                <h3 className="text-base font-semibold">
                  Activity and trending
                </h3>
                <p className="text-muted-foreground mt-0.5 text-sm">
                  Stars, forks and merged pull requests each day or month, lined
                  up with the repository&apos;s rank on Trendshift Trending
                </p>
              </header>
              <div className="p-4 md:p-6">
                <ActivityChart
                  dailyActivities={detail.dailyActivities}
                  monthlyActivities={detail.monthlyActivities}
                  placements={detail.placements}
                />
              </div>
            </article>
          </div>
        </div>
      </section>

      <section
        data-band-tone="pitch"
        className="group/band border-border/70 bg-card border-b"
      >
        <div className="mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 max-w-360 group-last/band:pb-4">
          <aside aria-label="Trendshift Signal" className="@container">
            <div className="flex flex-col gap-4 @2xl:flex-row @2xl:items-center @2xl:justify-between @2xl:gap-8">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-secondary-foreground">
                  <Zap className="size-3.5" aria-hidden />
                  Trendshift Signal
                </p>
                <h2 className="mt-2.5 text-lg/snug font-semibold text-pretty">
                  Catch the signal behind the open source trends
                </h2>
                <p className="mt-2 text-sm/relaxed text-pretty text-muted-foreground">
                  Power your AI with Trendshift intelligence from 300K+ tracked
                  repositories
                </p>
              </div>
              <Link
                href="/signal"
                prefetch={false}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-ring aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive bg-primary text-primary-foreground hover:bg-primary-hover h-9 px-4 py-2 has-[>svg]:px-3 @2xl:flex-none self-start @2xl:self-auto"
              >
                Get started
              </Link>
            </div>
          </aside>
        </div>
      </section>

      <section className="group/band">
        <div className="mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 max-w-360 group-last/band:pb-4">
          <div>
            <h2 className="text-title md:text-headline mb-1.5">
              Social mentions
            </h2>
            <div className="text-muted-foreground text-sm">
              Recent discussions about this repository across the web
            </div>
          </div>
          <div className="mt-6">
            <RepoMentions
              repositoryId={repo.id}
              initialData={detail.socialMentions}
            />
          </div>
        </div>
      </section>

      <section
        data-band-tone="tinted"
        className="group/band border-border/70 bg-accent/50 border-y last:border-b-0"
      >
        <div className="mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 max-w-360 group-last/band:pb-4">
          <div>
            <h2 className="text-title md:text-headline mb-1.5">
              You might also like
            </h2>
            <div className="text-muted-foreground text-sm">
              Repositories close to {repo.fullName}
            </div>
          </div>
          <SignalFeaturedStrip className="mt-6 hidden lg:block" />
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {detail.similarRepos.map((similar) => (
              <Link
                key={`${similar.id}-${similar.fullName}`}
                href={`/repositories/${similar.id}`}
                className="bg-card text-card-foreground border-border group focus-ring hover:border-primary hover:ring-primary/15 relative flex flex-col gap-2 rounded-lg border p-4 outline-none transition-[border-color,box-shadow] hover:ring-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-foreground group-hover:text-primary min-w-0 text-sm font-semibold break-all transition-colors">
                    {similar.fullName}
                  </h3>
                  <span className="text-muted-foreground inline-flex shrink-0 items-center gap-1 text-xs tabular-nums">
                    <Star className="size-3.5 text-yellow-400" />
                    {similar.starsFormatted}
                  </span>
                </div>
                <p className="text-muted-foreground line-clamp-2 text-xs leading-5">
                  {similar.description || "No description provided."}
                </p>
                <div className="text-muted-foreground mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs">
                  {similar.language && (
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: similar.languageColor ?? "#6e7681",
                        }}
                      />
                      {similar.language}
                    </span>
                  )}
                  {similar.forksFormatted && (
                    <span className="inline-flex items-center gap-1">
                      <GitFork className="size-3.5" />
                      {similar.forksFormatted}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
