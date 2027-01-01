import React from "react";
import { Link } from "@/components/AppLink";
import {
  Activity,
  ArrowRight,
  Container,
  GitBranch,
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

const META_CHIP_CLASS =
  "border-border/70 bg-card/70 text-muted-foreground inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium shadow-sm backdrop-blur [&_svg]:size-3.5 [&_svg]:shrink-0";

const CARD_CLASS =
  "border-border/70 bg-card text-card-foreground overflow-hidden rounded-[1.75rem] border shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_24px_60px_-46px_hsl(var(--scrim)/0.4)]";

export function RepoDetailView({ detail }: { detail: RepoDetailData }) {
  const { repo } = detail;
  const languageColor = repo.languageColor ?? "#6e7681";
  const owner = repo.owner || repo.fullName.split("/")[0] || "";
  const name =
    repo.name || repo.fullName.split("/").slice(1).join("/") || repo.fullName;

  return (
    <div className="animate-fade-in mx-auto w-full max-w-360 px-4 pt-6 pb-16 sm:px-6 sm:pt-10 lg:px-8">
      <div className="flex flex-col gap-8">
        <section
          aria-label="Repository overview"
          className="hero-mesh border-border/70 bg-card relative overflow-hidden rounded-[1.75rem] border px-5 py-6 shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_32px_80px_-56px_hsl(var(--scrim)/0.45)] sm:px-7 sm:py-8"
        >
          <div
            aria-hidden="true"
            className="bg-primary/10 pointer-events-none absolute -top-24 -right-16 size-56 rounded-full blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/3 size-48 rounded-full bg-amber-400/10 blur-3xl"
          />
          <div className="relative">
            <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card/75 px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] text-primary uppercase shadow-sm backdrop-blur">
              <GitBranch className="size-3.5" />
              GitHub repository
            </div>

            <div className="flex items-start gap-4">
              <span className="border-border/70 from-primary/15 to-amber-300/20 ring-card/80 relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl border bg-gradient-to-br shadow-sm ring-2 sm:size-16">
                <span className="text-primary text-lg font-bold uppercase">
                  {name.slice(0, 2)}
                </span>
                {repo.avatarUrl && (
                  <img
                    src={repo.avatarUrl}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 size-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = "none";
                    }}
                  />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl leading-[1.1] font-bold tracking-[-0.045em] break-all sm:text-4xl">
                  {owner ? (
                    <>
                      <span className="text-muted-foreground font-medium">
                        {owner}/
                      </span>
                    </>
                  ) : null}
                  <span className="font-display text-primary font-normal tracking-[-0.01em] italic">
                    {name}
                  </span>
                </h1>
                {repo.description && (
                  <p className="text-muted-foreground mt-2.5 max-w-2xl text-sm leading-6 sm:text-[15px]">
                    {repo.description}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <a
                href={repo.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-primary focus-ring inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-[13px] font-semibold whitespace-nowrap outline-none"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-4 shrink-0"
                >
                  <path stroke="none" d="M0 0h24v24H0z" fill="none" />
                  <path d={GITHUB_ICON_PATH} />
                </svg>
                Visit GitHub
              </a>
              <RepoDetailActions repo={repo} />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              {repo.language && (
                <span className={META_CHIP_CLASS}>
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: languageColor }}
                  />
                  <span className="text-foreground">{repo.language}</span>
                </span>
              )}
              <span
                className={`${META_CHIP_CLASS} border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300`}
              >
                <Star className="fill-current" />
                <span className="font-semibold tabular-nums">
                  {repo.starsFormatted}
                </span>
              </span>
              <span className={META_CHIP_CLASS}>
                <GitFork />
                <span className="tabular-nums">
                  {repo.forksFormatted || String(repo.forks ?? 0)}
                </span>
              </span>
              <span className={META_CHIP_CLASS}>
                <Users />
                <span className="tabular-nums">
                  {detail.contributorsCount} contributors
                </span>
              </span>
              {detail.license && (
                <span className={META_CHIP_CLASS}>
                  <Scale />
                  {detail.license}
                </span>
              )}
              <span className={META_CHIP_CLASS}>
                <RelativeTime
                  date={detail.lastCommitAt}
                  prefix="last commit "
                  icon={<GitGraph />}
                />
              </span>
              <span className={META_CHIP_CLASS}>
                <RelativeTime
                  date={detail.lastUserCommitAt}
                  prefix="last user commit "
                  icon={<GitCommitHorizontal />}
                />
              </span>
              <span className={META_CHIP_CLASS}>
                <RelativeTime
                  date={detail.createdAt}
                  prefix="created "
                  icon={<Container />}
                />
              </span>
            </div>

            <RepoSecurityScanControl
              repositoryId={repo.id}
              repositoryFullName={repo.fullName}
            />
          </div>
        </section>

        <section aria-label="Momentum" className="flex flex-col gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-[-0.03em] sm:text-2xl">
              Momentum &amp;{" "}
              <span className="font-display text-primary font-normal italic">
                activity
              </span>
            </h2>
            <p className="text-muted-foreground mt-1 text-sm leading-6">
              How fast {repo.fullName} is gaining stars, and where it lands on
              Trendshift and GitHub Trending
            </p>
          </div>
          <article className={CARD_CLASS}>
            <header className="border-border/60 bg-resting/20 flex items-center gap-3 border-b px-4 py-4 sm:px-6">
              <span className="from-primary/15 text-primary grid size-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br to-amber-300/20 shadow-sm">
                <Activity className="size-4.5" />
              </span>
              <div>
                <h3 className="text-base font-semibold tracking-[-0.02em]">
                  Activity and trending
                </h3>
                <p className="text-muted-foreground mt-0.5 text-xs leading-5 sm:text-[13px]">
                  Stars, forks and merged pull requests each day or month, lined
                  up with the repository&apos;s rank on Trendshift Trending
                </p>
              </div>
            </header>
            <div className="p-4 sm:p-6">
              <ActivityChart
                dailyActivities={detail.dailyActivities}
                monthlyActivities={detail.monthlyActivities}
                placements={detail.placements}
              />
            </div>
          </article>
        </section>

        <aside
          aria-label="Trendshift Signal"
          className="@container relative overflow-hidden rounded-[2rem] bg-[linear-gradient(150deg,#0d2118,#143425_55%,#1b4630)] p-6 text-white sm:p-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-10 size-56 rounded-full bg-amber-400/15 blur-3xl"
          />
          <div className="relative flex flex-col gap-5 @2xl:flex-row @2xl:items-center @2xl:justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-300 to-amber-400 px-3 py-1 text-[10px] font-bold tracking-[0.14em] text-emerald-950 uppercase">
                <Zap className="size-3.5" aria-hidden />
                Trendshift Signal
              </p>
              <h2 className="mt-3 font-display text-2xl leading-tight font-normal text-balance sm:text-3xl">
                Catch the signal behind the open source trends
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-white/70">
                Power your AI with Trendshift intelligence from 300K+ tracked
                repositories
              </p>
            </div>
            <Link
              href="/signal"
              className="focus-ring inline-flex h-10 shrink-0 items-center justify-center gap-1.5 self-start rounded-full bg-gradient-to-r from-amber-300 to-amber-400 px-5 text-[13px] font-bold whitespace-nowrap text-emerald-950 shadow-[0_12px_26px_-14px_rgba(251,191,36,0.9)] transition-all outline-none hover:-translate-y-0.5 hover:brightness-105 @2xl:self-auto"
            >
              Get started
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </aside>

        <section aria-label="Social mentions" className="flex flex-col gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-[-0.03em] sm:text-2xl">
              Social{" "}
              <span className="font-display text-primary font-normal italic">
                mentions
              </span>
            </h2>
            <p className="text-muted-foreground mt-1 text-sm leading-6">
              Recent discussions about this repository across the web
            </p>
          </div>
          <div className={`${CARD_CLASS} p-4 sm:p-6`}>
            <RepoMentions
              repositoryId={repo.id}
              initialData={detail.socialMentions}
            />
          </div>
        </section>

        <section aria-label="You might also like" className="flex flex-col gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-[-0.03em] sm:text-2xl">
              You might also{" "}
              <span className="font-display text-primary font-normal italic">
                like
              </span>
            </h2>
            <p className="text-muted-foreground mt-1 text-sm leading-6">
              Repositories close to {repo.fullName}
            </p>
          </div>
          <SignalFeaturedStrip className="hidden lg:block" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {detail.similarRepos.map((similar) => (
              <Link
                key={`${similar.id}-${similar.fullName}`}
                href={`/repositories/${similar.id}`}
                className="group border-border/70 bg-card hover:border-primary/30 relative flex flex-col gap-2.5 rounded-2xl border p-4 shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_20px_44px_-36px_hsl(var(--scrim)/0.35)] transition-all duration-300 outline-none hover:-translate-y-0.5 hover:shadow-[0_28px_54px_-34px_hsl(var(--primary)/0.45)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-foreground group-hover:text-primary min-w-0 text-sm font-semibold tracking-[-0.015em] break-all transition-colors">
                    {similar.fullName}
                  </h3>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/10 px-2 py-1 text-xs font-semibold text-amber-700 tabular-nums dark:text-amber-300">
                    <Star className="size-3 fill-current" />
                    {similar.starsFormatted}
                  </span>
                </div>
                <p className="text-muted-foreground line-clamp-2 text-[13px] leading-5">
                  {similar.description || "No description provided."}
                </p>
                <div className="text-muted-foreground mt-auto flex flex-wrap items-center gap-2 pt-1 text-xs">
                  {similar.language && (
                    <span className="border-border/70 bg-resting/40 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1">
                      <span
                        className="size-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor: similar.languageColor ?? "#6e7681",
                        }}
                      />
                      {similar.language}
                    </span>
                  )}
                  {similar.forksFormatted && (
                    <span className="border-border/70 bg-resting/40 inline-flex items-center gap-1 rounded-full border px-2.5 py-1">
                      <GitFork className="size-3" />
                      {similar.forksFormatted}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
