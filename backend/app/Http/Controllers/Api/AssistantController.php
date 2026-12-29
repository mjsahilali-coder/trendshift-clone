<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\TrendshiftService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Throwable;

class AssistantController extends Controller
{
    public function __construct(private readonly TrendshiftService $trendshift)
    {
    }

    public function chat(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'message' => 'required|string|max:500',
            'currentPath' => 'sometimes|nullable|string|max:200',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'error' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $rawMessage = trim((string) $request->input('message'));
        $lower = Str::lower($rawMessage);

        try {
            if ($this->matchesAny($lower, ['help', 'madad', 'kaise', 'kesy', 'how to', 'what can you', 'guide', 'features'])) {
                return response()->json($this->buildHelpResponse());
            }

            if ($this->matchesAny($lower, ['language', 'languages', 'stats', 'statistics', 'chart', 'zuban'])) {
                return response()->json($this->buildLanguageStatsResponse());
            }

            if ($this->matchesAny($lower, ['developer', 'developers', 'devs', 'coder', 'coders', 'author'])) {
                return response()->json($this->buildDevelopersResponse());
            }

            if ($this->matchesAny($lower, ['topic', 'topics', 'category', 'categories', 'tags'])) {
                return response()->json($this->buildTopicsResponse());
            }

            if ($this->matchesAny($lower, ['mention', 'mentions', 'signal', 'hackernews', 'reddit', 'news', 'posts'])) {
                return response()->json($this->buildSignalsAndMentionsResponse());
            }

            if ($this->matchesAny($lower, ['trending', 'daily', 'weekly', 'monthly', 'yearly', 'today', 'popular', 'aaj'])) {
                return response()->json($this->buildTrendingResponse($lower));
            }

            return response()->json($this->buildSearchResponse($rawMessage, $lower));
        } catch (Throwable $e) {
            return response()->json([
                'error' => 'Assistant request failed',
                'message' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }

    private function matchesAny(string $haystack, array $needles): bool
    {
        foreach ($needles as $needle) {
            if (str_contains($haystack, $needle)) {
                return true;
            }
        }

        return false;
    }

    private function buildHelpResponse(): array
    {
        return [
            'reply' => "I'm your Trendshift AI Assistant. I can help you explore live trending repositories, search by topic or tech stack, check top programming languages, find trending developers, and navigate the app.",
            'items' => [
                ['type' => 'link', 'title' => 'Daily Trending Feed', 'subtitle' => 'Top repositories trending today', 'href' => '/'],
                ['type' => 'link', 'title' => 'Topics Directory', 'subtitle' => 'Browse repositories by topic', 'href' => '/topics'],
                ['type' => 'link', 'title' => 'Language Stats', 'subtitle' => 'See language distribution & trends', 'href' => '/stats'],
                ['type' => 'link', 'title' => 'Trending Developers', 'subtitle' => 'Discover active open-source builders', 'href' => '/trending/developers'],
            ],
            'suggestions' => ['Top trending today', 'AI & LLM repos', 'Top languages', 'Trending developers'],
        ];
    }

    private function buildLanguageStatsResponse(): array
    {
        $languages = array_slice($this->trendshift->getLanguageStats(), 0, 6);
        $summary = collect($languages)
            ->map(function ($lang) {
                $name = $lang['name'] ?? $lang['language'] ?? 'Unknown';
                $count = $lang['repoCount'] ?? $lang['count'] ?? null;

                return $count !== null ? "{$name} ({$count} repos)" : $name;
            })
            ->implode(', ');

        return [
            'reply' => $summary !== ''
                ? "Here are the top languages currently tracked in Trendshift: {$summary}."
                : 'Language statistics are available on the Stats page.',
            'items' => [
                ['type' => 'link', 'title' => 'Open Language Stats', 'subtitle' => 'Full breakdown of languages & charts', 'href' => '/stats'],
                ['type' => 'link', 'title' => 'Open Insights', 'subtitle' => 'Monthly fragmentation & ecosystem insights', 'href' => '/insights'],
            ],
            'suggestions' => ['Top trending today', 'Python repos', 'TypeScript repos'],
        ];
    }

    private function buildDevelopersResponse(): array
    {
        $developers = array_slice($this->trendshift->getTrendingDevelopers(), 0, 4);
        $items = array_map(fn ($dev) => [
            'type' => 'developer',
            'title' => $dev['name'] ?? $dev['username'] ?? 'Developer',
            'subtitle' => '@' . ($dev['username'] ?? 'unknown') . (isset($dev['popularRepo']['name']) ? ' · ' . $dev['popularRepo']['name'] : ''),
            'href' => '/developers/' . urlencode((string) ($dev['id'] ?? $dev['username'] ?? '')),
        ], $developers);

        return [
            'reply' => count($items) > 0
                ? 'Here are some of the top trending developers right now:'
                : 'Browse all trending developers on the Developers page.',
            'items' => $items ?: [
                ['type' => 'link', 'title' => 'Trending Developers', 'subtitle' => 'View all trending developers', 'href' => '/trending/developers'],
            ],
            'suggestions' => ['Top trending today', 'Topics directory', 'Language stats'],
        ];
    }

    private function buildTopicsResponse(): array
    {
        $topics = array_slice($this->trendshift->getTopicsList(), 0, 5);
        $items = array_map(fn ($topic) => [
            'type' => 'topic',
            'title' => $topic['name'] ?? $topic['slug'] ?? 'Topic',
            'subtitle' => isset($topic['repoCount']) ? "{$topic['repoCount']} repositories" : 'Explore topic',
            'href' => '/topics/' . urlencode((string) ($topic['slug'] ?? '')),
        ], $topics);

        return [
            'reply' => count($items) > 0
                ? 'Here are popular topics you can explore:'
                : 'Explore all topics in the Topics Directory.',
            'items' => $items ?: [
                ['type' => 'link', 'title' => 'All Topics', 'subtitle' => 'Browse the full topics directory', 'href' => '/topics'],
            ],
            'suggestions' => ['AI & LLM repos', 'Top trending today', 'Trending developers'],
        ];
    }

    private function buildSignalsAndMentionsResponse(): array
    {
        $posts = array_slice($this->trendshift->getSignalPosts(), 0, 3);
        $items = array_map(fn ($post) => [
            'type' => 'link',
            'title' => $post['title'] ?? 'Signal Post',
            'subtitle' => $post['date'] ?? 'Signal analysis',
            'href' => '/signal/posts/' . urlencode((string) ($post['slug'] ?? '')),
        ], $posts);

        $items[] = [
            'type' => 'link',
            'title' => 'Live Mentions Feed',
            'subtitle' => 'Real-time Hacker News & Reddit mentions',
            'href' => '/live-mentions',
        ];

        return [
            'reply' => 'Here are the latest Signal posts and live social mentions:',
            'items' => $items,
            'suggestions' => ['Top trending today', 'Trending developers', 'Language stats'],
        ];
    }

    private function buildTrendingResponse(string $lower): array
    {
        $tier = 'daily';
        if (str_contains($lower, 'weekly')) {
            $tier = 'weekly';
        } elseif (str_contains($lower, 'monthly')) {
            $tier = 'monthly';
        } elseif (str_contains($lower, 'yearly')) {
            $tier = 'yearly';
        }

        $feed = $this->trendshift->getTrendingFeed($tier);
        $repos = array_slice($feed['repositories'] ?? [], 0, 4);

        return [
            'reply' => sprintf('Here are the top %s trending repositories right now:', $tier),
            'items' => $this->formatRepoItems($repos),
            'suggestions' => ['Weekly trending', 'Language stats', 'Trending developers'],
        ];
    }

    private function buildSearchResponse(string $rawMessage, string $lower): array
    {
        $stopWords = ['find', 'search', 'show', 'me', 'repos', 'repo', 'repositories', 'repository', 'about', 'for', 'best', 'top', 'give', 'tell', 'what', 'are', 'the', 'batao', 'dikhao', 'karo', 'kya', 'hai', 'hn'];
        $tokens = preg_split('/\s+/', preg_replace('/[^\p{L}\p{N}\-_.+\s]/u', ' ', $lower) ?? '') ?: [];
        $filtered = array_values(array_filter($tokens, fn ($t) => $t !== '' && !in_array($t, $stopWords, true)));
        $query = implode(' ', $filtered) ?: $rawMessage;

        $results = array_slice($this->trendshift->searchRepositories($query), 0, 4);
        if (count($results) > 0) {
            return [
                'reply' => "Here are repositories matching \"{$query}\":",
                'items' => $this->formatRepoItems($results),
                'suggestions' => ['Top trending today', 'Language stats', 'Topics directory'],
            ];
        }

        $fallback = array_slice(($this->trendshift->getTrendingFeed('daily'))['repositories'] ?? [], 0, 3);

        return [
            'reply' => "I couldn't find exact repository matches for \"{$query}\", but here are today's top trending repositories instead:",
            'items' => $this->formatRepoItems($fallback),
            'suggestions' => ['Help & guide', 'Topics directory', 'Top languages'],
        ];
    }

    private function formatRepoItems(array $repos): array
    {
        return array_map(fn ($repo) => [
            'type' => 'repo',
            'title' => $repo['fullName'] ?? $repo['name'] ?? 'Repository',
            'subtitle' => trim(implode(' · ', array_filter([
                $repo['language'] ?? null,
                isset($repo['stars']) ? '★ ' . $repo['stars'] : null,
            ]))) ?: ($repo['description'] ?? 'View repository details'),
            'href' => '/repositories/' . urlencode((string) ($repo['id'] ?? $repo['fullName'] ?? '')),
        ], $repos);
    }
}
