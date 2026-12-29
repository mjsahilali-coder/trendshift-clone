export type TrendingTier = "daily" | "weekly" | "monthly" | "yearly";

export interface TopicTag {
  slug: string;
  label: string;
}

export interface MentionPlatform {
  platform: "x" | "hn" | "reddit";
  url?: string;
}

export interface TrendingRepo {
  id: string;
  rank: number;
  fullName: string; // e.g. "walidboulanouar/freefall"
  owner: string;
  name: string;
  description: string;
  language: string | null;
  languageColor?: string;
  stars: number;
  starsFormatted: string;
  forks: number;
  forksFormatted: string;
  gainedLabel: string; // e.g. "Gained today", "Gained this week"
  gainedStars?: number;
  isNewYear?: number | null; // e.g. 2026
  mentions: MentionPlatform[];
  likes: number;
  bookmarks: number;
  topics: TopicTag[];
  githubUrl: string;
  avatarUrl: string;
  createdAt?: string;
}

export interface FeaturedSponsor {
  name: string;
  tagline: string;
  description: string;
  url: string;
  badgeColor: "sky" | "violet" | "lime";
  logoText: string;
  afterRank?: number;
}

export interface SignalPostRepo {
  id: string;
  name: string;
}

export interface SignalPost {
  slug: string;
  title: string;
  date: string;
  summary?: string;
  category?: string;
  readTime?: string;
  repoCount?: number;
  content?: string[];
  datetime?: string;
  timeLabel?: string;
  featured?: boolean;
  repos?: SignalPostRepo[];
}

export interface LiveMentionItem {
  id: string;
  platform: "x" | "hn" | "reddit";
  title: string;
  author: string;
  repoFullName?: string;
  repoId?: string;
  url: string;
  score: string;
  timeAgo: string;
  snippet?: string;
}

export interface TrendingDeveloper {
  rank: number;
  id?: string;
  username: string;
  name: string;
  avatarUrl: string;
  popularRepo: string;
  popularRepoDesc: string;
  starsGained?: string;
  featuredCount?: number;
  githubUrl: string;
}

export interface LiveMentionCard {
  repo: TrendingRepo;
  platform: "x" | "hn" | "reddit";
  quote?: string;
  url?: string;
}

export interface GithubTrendingRepo extends TrendingRepo {
  featuredCount?: number;
}

export interface TopicOverview {
  slug: string;
  name: string;
  repoCount: number;
  description?: string;
}

export interface RepoActivityDay {
  date: string;
  stars: number | null;
  forks: number | null;
  merged_prs: number | null;
}

export interface RepoActivityMonth {
  year: number;
  month: number;
  stars: number | null;
  forks: number | null;
  merged_prs: number | null;
}

export interface RepoPlacement {
  trend_date: string;
  rank: number;
  trending_language?: string | null;
}

export interface SocialMention {
  id: string;
  repository_id: string;
  platform: "hackernews" | "x" | "reddit";
  title?: string | null;
  link: string;
  posted_at?: string | null;
  author_handle?: string | null;
  content?: string | null;
}

export interface SocialMentionsPayload {
  data: SocialMention[];
  next_cursor?: string | null;
}

export interface RepoDetailData {
  repo: TrendingRepo;
  homepage?: string;
  license?: string;
  licenseSpdx?: string;
  contributorsCount: number;
  lastCommitAt?: string | null;
  lastUserCommitAt?: string | null;
  createdAt: string;
  defaultBranch: string;
  dailyActivities: RepoActivityDay[];
  monthlyActivities: RepoActivityMonth[];
  placements: RepoPlacement[];
  socialMentions: SocialMentionsPayload;
  similarRepos: TrendingRepo[];
}

export interface TrendingFeedResponse {
  tier: TrendingTier;
  updatedAt: string;
  source: "trendshift-live" | "github-live";
  signalPost: SignalPost;
  sponsors: FeaturedSponsor[];
  repositories: TrendingRepo[];
  languages: string[];
}

export interface LanguageStat {
  name: string;
  color: string;
  repoCount?: number;
  totalStars?: number;
  totalForks?: number;
  historyAvailable?: boolean;
  monthlyStars: number[];
  monthlyForks: number[];
  yearlyStars: number[];
  yearlyForks: number[];
}

export interface AssistantItem {
  type: "repo" | "topic" | "developer" | "link";
  title: string;
  subtitle?: string;
  href: string;
}

export interface AssistantResponse {
  reply: string;
  items: AssistantItem[];
  suggestions: string[];
}
