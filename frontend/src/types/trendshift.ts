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

export interface SignalAccess {
  authenticated: boolean;
  has_access: boolean;
  is_admin: boolean;
  access_type: "admin_free" | "requires_subscription";
  requires_subscription: boolean;
  price_monthly: number;
  message: string;
}

export type SecuritySeverity = "critical" | "high" | "medium" | "low";
export type SecurityConfidence = "confirmed" | "potential";
export type SecurityOverallStatus = "secure" | "warning" | "critical";
export type SecurityScanStatus = "queued" | "running" | "completed" | "failed";

export interface SecurityScanCounts {
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface SecurityFinding {
  id: number;
  fingerprint: string;
  category: string;
  severity: SecuritySeverity;
  confidence: SecurityConfidence;
  title: string;
  description: string;
  recommendation: string;
  file_path: string | null;
  line_number: number | null;
  package_name: string | null;
  package_version: string | null;
  vulnerability_id: string | null;
  evidence_redacted: string | null;
  references: string[];
}

export interface SecurityScanDifference {
  previous_scan_id: number;
  previous_score: number | null;
  previous_scanned_at: string | null;
  score_delta: number;
  counts_delta: SecurityScanCounts;
  new_count: number;
  resolved_count: number;
  new_findings: SecurityFinding[];
  resolved_findings: SecurityFinding[];
}

export interface SecurityScanReport {
  id: number;
  repository_id: string;
  repository_full_name: string;
  status: SecurityScanStatus;
  score: number | null;
  overall_status: SecurityOverallStatus | null;
  counts: SecurityScanCounts;
  total_findings: number;
  files_scanned: number;
  dependencies_checked: number;
  duration_ms: number | null;
  trigger_type: string;
  scanner_version: string;
  previous_scan_id: number | null;
  scanned_at: string | null;
  started_at: string | null;
  created_at: string | null;
  requested_by: { id: number; name: string; is_admin: boolean } | null;
  error_message: string | null;
  metadata: Record<string, unknown> | null;
  findings: SecurityFinding[];
  difference: SecurityScanDifference | null;
}

export interface RepositorySecurityScanPayload {
  repository: { id: string; full_name: string; github_url: string | null };
  latest: SecurityScanReport | null;
  history: SecurityScanReport[];
}

export interface SecurityScanStartResponse {
  scan: SecurityScanReport;
  started: boolean;
  deduplicated: boolean;
  message?: string;
}

export interface SecurityScanDetailResponse {
  scan: SecurityScanReport;
}

export interface SecurityScanOverviewScan {
  id: number;
  repository_id: string;
  repository_full_name: string;
  status: SecurityScanStatus;
  score: number | null;
  overall_status: SecurityOverallStatus | null;
  counts: SecurityScanCounts;
  total_findings: number;
  files_scanned: number;
  dependencies_checked: number;
  duration_ms: number | null;
  scanned_at: string | null;
  started_at: string | null;
  created_at: string | null;
  error_message: string | null;
}

export interface SecurityScanOverviewRepository {
  id: string;
  full_name: string;
  github_url: string | null;
  stars: number;
  language: string | null;
  scan: SecurityScanOverviewScan | null;
}

export interface SecurityScanOverviewSummary {
  total_repositories: number;
  scanned: number;
  unscanned: number;
  queued: number;
  running: number;
  failed: number;
  secure: number;
  warning: number;
  critical: number;
  total_findings: number;
  average_score: number | null;
}

export interface SecurityScanOverviewHistoryItem {
  id: number;
  repository_id: string;
  repository_full_name: string;
  status: SecurityScanStatus;
  score: number | null;
  overall_status: SecurityOverallStatus | null;
  total_findings: number;
  scanned_at: string | null;
  started_at: string | null;
  created_at: string | null;
  trigger_type: string;
  error_message: string | null;
  requested_by: { id: number; name: string; is_admin: boolean } | null;
}

export interface SecurityScanOverviewResponse {
  summary: SecurityScanOverviewSummary;
  repositories: SecurityScanOverviewRepository[];
  recent_scans: SecurityScanOverviewHistoryItem[];
}

export interface SecurityScanAllResponse {
  total: number;
  started: number;
  skipped: number;
  failed: number;
  message: string;
}

export interface SecurityScanProjectFinding {
  id: number;
  security_scan_id: number;
  repository_id: string;
  repository_full_name: string;
  fingerprint: string;
  category: string;
  severity: SecuritySeverity;
  confidence: SecurityConfidence;
  title: string;
  description: string;
  recommendation: string;
  file_path: string | null;
  line_number: number | null;
  package_name: string | null;
  package_version: string | null;
  vulnerability_id: string | null;
  evidence_redacted: string | null;
  references: string[];
  scanned_at: string | null;
}

export interface SecurityScanProjectFindingsSummary {
  critical: number;
  high: number;
  medium: number;
  low: number;
  total: number;
}

export interface SecurityScanProjectFindingsResponse {
  summary: SecurityScanProjectFindingsSummary;
  findings: SecurityScanProjectFinding[];
  page: number;
  per_page: number;
  filtered_total: number;
  has_more: boolean;
}
