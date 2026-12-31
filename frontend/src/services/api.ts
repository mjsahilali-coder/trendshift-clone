import type {
  AssistantResponse,
  GithubTrendingRepo,
  LanguageStat,
  LiveMentionCard,
  LiveMentionItem,
  RepoDetailData,
  RepositorySecurityScanPayload,
  SecurityScanAllResponse,
  SecurityScanDetailResponse,
  SecurityScanOverviewResponse,
  SecurityScanProjectFindingsResponse,
  SecurityScanStartResponse,
  SignalAccess,
  SignalPost,
  SocialMentionsPayload,
  TopicOverview,
  TrendingDeveloper,
  TrendingFeedResponse,
  TrendingRepo,
  TrendingTier,
} from "@/types/trendshift";
import { ApiError, apiRequest } from "./http";

export interface TrendingFeedOptions {
  language?: string;
  topicSlug?: string;
  period?: string;
  year?: number;
  month?: number;
  fresh?: boolean | string;
}

export interface LiveMentionsResponse {
  items: LiveMentionItem[];
  cards: LiveMentionCard[];
}

export interface TopicDetailResponse {
  topic: TopicOverview;
  feed: TrendingFeedResponse;
}

export interface DeveloperDetailResponse {
  developer: TrendingDeveloper;
  repositories: TrendingRepo[];
}

export async function getTrendingFeed(
  tier: TrendingTier = "daily",
  options: TrendingFeedOptions = {},
  signal?: AbortSignal
): Promise<TrendingFeedResponse> {
  const params = new URLSearchParams({ tier });
  if (options.language && options.language !== "all") {
    params.set("language", options.language);
  }
  if (options.topicSlug) {
    params.set("topic", options.topicSlug);
  }
  if (options.period) {
    params.set("period", options.period);
  } else if (options.year && options.month) {
    params.set(
      "period",
      `${options.year}-${String(options.month).padStart(2, "0")}`
    );
  }
  if (options.fresh === true || options.fresh === "1" || options.fresh === "true") {
    params.set("fresh", "1");
  }
  return apiRequest<TrendingFeedResponse>(`/trending?${params.toString()}`, {
    signal,
    cache: "no-store",
  });
}

export async function getTopicsList(signal?: AbortSignal): Promise<TopicOverview[]> {
  const data = await apiRequest<{ topics: TopicOverview[] }>("/topics", {
    signal,
    cache: "no-store",
  });
  return data.topics ?? [];
}

export async function getTopic(
  slug: string,
  signal?: AbortSignal
): Promise<TopicDetailResponse> {
  return apiRequest<TopicDetailResponse>(`/topics/${encodeURIComponent(slug)}`, {
    signal,
    cache: "no-store",
  });
}

export async function getRepoDetail(
  id: string,
  signal?: AbortSignal
): Promise<RepoDetailData | null> {
  try {
    return await apiRequest<RepoDetailData>(
      `/repositories/${encodeURIComponent(id)}`,
      { signal, cache: "no-store" }
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function getRepoMentionsPage(
  repositoryId: string,
  cursor: string,
  signal?: AbortSignal
): Promise<SocialMentionsPayload> {
  return apiRequest<SocialMentionsPayload>(
    `/repositories/${encodeURIComponent(repositoryId)}/mentions?cursor=${encodeURIComponent(cursor)}`,
    { signal, cache: "no-store" }
  );
}

export async function searchRepositories(
  query: string,
  signal?: AbortSignal
): Promise<TrendingRepo[]> {
  const data = await apiRequest<{ results: TrendingRepo[] }>(
    `/search?q=${encodeURIComponent(query)}`,
    { signal, cache: "no-store" }
  );
  return data.results ?? [];
}

export async function submitRepository(repo: string): Promise<TrendingRepo> {
  const data = await apiRequest<{ repo?: TrendingRepo }>("/submit", {
    method: "POST",
    body: JSON.stringify({ repo }),
    cache: "no-store",
  });
  if (!data.repo) {
    throw new Error("Could not fetch repository");
  }
  return data.repo;
}

export async function getSignalPosts(signal?: AbortSignal): Promise<SignalPost[]> {
  const data = await apiRequest<{ posts: SignalPost[] }>("/signal-posts", {
    signal,
    cache: "no-store",
  });
  return data.posts ?? [];
}

export async function getSignalPostDetail(
  slug: string,
  signal?: AbortSignal
): Promise<SignalPost | null> {
  try {
    return await apiRequest<SignalPost | null>(
      `/signal-posts/${encodeURIComponent(slug)}`,
      { signal, cache: "no-store" }
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function getLiveMentions(
  signal?: AbortSignal
): Promise<LiveMentionsResponse> {
  const data = await apiRequest<Partial<LiveMentionsResponse>>("/live-mentions", {
    signal,
    cache: "no-store",
  });
  return {
    items: data.items ?? [],
    cards: data.cards ?? [],
  };
}

export async function getLiveMentionCards(
  signal?: AbortSignal
): Promise<LiveMentionCard[]> {
  const data = await apiRequest<{ cards: LiveMentionCard[] }>("/live-mention-cards", {
    signal,
    cache: "no-store",
  });
  return data.cards ?? [];
}

export async function getTrendingDevelopers(
  signal?: AbortSignal
): Promise<TrendingDeveloper[]> {
  const data = await apiRequest<{ developers: TrendingDeveloper[] }>("/developers", {
    signal,
    cache: "no-store",
  });
  return data.developers ?? [];
}

export async function getDeveloper(
  id: string,
  signal?: AbortSignal
): Promise<DeveloperDetailResponse | null> {
  try {
    return await apiRequest<DeveloperDetailResponse>(
      `/developers/${encodeURIComponent(id)}`,
      { signal, cache: "no-store" }
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function getGithubTrendingRepositories(
  signal?: AbortSignal
): Promise<GithubTrendingRepo[]> {
  const data = await apiRequest<{ repositories: GithubTrendingRepo[] }>(
    "/github-trending-repositories",
    { signal, cache: "no-store" }
  );
  return data.repositories ?? [];
}

export async function getLanguageStats(
  signal?: AbortSignal
): Promise<LanguageStat[]> {
  const data = await apiRequest<{ languages: LanguageStat[] }>(
    "/stats/languages",
    { signal, cache: "no-store" }
  );
  return data.languages ?? [];
}


export interface AuthResponse {
  user: {
    id: number;
    name: string;
    email: string;
    is_admin?: boolean;
    created_at?: string;
  };
  token?: string;
}

export async function authRegister(payload: {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
    cache: "no-store",
  });
}

export async function authLogin(payload: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
    cache: "no-store",
  });
}

export async function authGoogle(payload: {
  access_token: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/auth/google", {
    method: "POST",
    body: JSON.stringify(payload),
    cache: "no-store",
  });
}

export async function authLogout(token: string): Promise<void> {
  await apiRequest<{ message: string }>("/auth/logout", {
    method: "POST",
    cache: "no-store",
  });
}

export async function getAuthUser(token: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/auth/me", {
    cache: "no-store",
  });
}

export async function toggleUserLike(
  token: string,
  repositoryId: string
): Promise<{ liked: boolean; repository_id: string }> {
  return apiRequest<{ liked: boolean; repository_id: string }>(
    "/user/likes/toggle",
    {
      method: "POST",
      body: JSON.stringify({ repository_id: repositoryId }),
      cache: "no-store",
    }
  );
}

export async function toggleUserBookmark(
  token: string,
  repositoryId: string
): Promise<{ bookmarked: boolean; repository_id: string }> {
  return apiRequest<{ bookmarked: boolean; repository_id: string }>(
    "/user/bookmarks/toggle",
    {
      method: "POST",
      body: JSON.stringify({ repository_id: repositoryId }),
      cache: "no-store",
    }
  );
}

export async function askAssistant(
  message: string,
  currentPath?: string,
  signal?: AbortSignal
): Promise<AssistantResponse> {
  return apiRequest<AssistantResponse>("/assistant", {
    method: "POST",
    body: JSON.stringify({ message, currentPath }),
    signal,
    cache: "no-store",
  });
}

export async function getSignalAccess(signal?: AbortSignal): Promise<SignalAccess> {
  return apiRequest<SignalAccess>("/signal/access", {
    signal,
    cache: "no-store",
  });
}

export async function getRepositorySecurityScan(
  repositoryId: string,
  signal?: AbortSignal
): Promise<RepositorySecurityScanPayload> {
  return apiRequest<RepositorySecurityScanPayload>(
    `/repositories/${encodeURIComponent(repositoryId)}/security-scan`,
    { signal, cache: "no-store" }
  );
}

export async function startRepositorySecurityScan(
  repositoryId: string
): Promise<SecurityScanStartResponse> {
  return apiRequest<SecurityScanStartResponse>(
    `/repositories/${encodeURIComponent(repositoryId)}/security-scan`,
    { method: "POST", cache: "no-store" }
  );
}

export async function getSecurityScan(
  scanId: number,
  signal?: AbortSignal
): Promise<SecurityScanDetailResponse> {
  return apiRequest<SecurityScanDetailResponse>(`/security-scans/${scanId}`, {
    signal,
    cache: "no-store",
  });
}

export async function getSecurityScanOverview(
  signal?: AbortSignal
): Promise<SecurityScanOverviewResponse> {
  return apiRequest<SecurityScanOverviewResponse>("/security-scans/overview", {
    signal,
    cache: "no-store",
  });
}

export async function getProjectSecurityFindings(
  options?: { page?: number; perPage?: number; severity?: string; category?: string; search?: string },
  signal?: AbortSignal
): Promise<SecurityScanProjectFindingsResponse> {
  const params = new URLSearchParams();
  if (options?.page) params.set("page", String(options.page));
  if (options?.perPage) params.set("per_page", String(options.perPage));
  if (options?.severity) params.set("severity", options.severity);
  if (options?.category) params.set("category", options.category);
  if (options?.search) params.set("search", options.search);
  const query = params.toString();
  return apiRequest<SecurityScanProjectFindingsResponse>(
    `/security-scans/project-findings${query ? `?${query}` : ""}`,
    { signal, cache: "no-store" }
  );
}

export async function startAllRepositorySecurityScans(): Promise<SecurityScanAllResponse> {
  return apiRequest<SecurityScanAllResponse>("/security-scans/scan-all", {
    method: "POST",
    cache: "no-store",
  });
}
