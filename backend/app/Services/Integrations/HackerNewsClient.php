<?php

namespace App\Services\Integrations;

use App\Services\HttpClient;

/**
 * Hacker News discussion search through the public Algolia index.
 */
class HackerNewsClient
{
    private const BASE = 'https://hn.algolia.com/api/v1';

    public function __construct(private readonly HttpClient $http)
    {
    }

    /**
     * @return array{items: array<int, array<string, mixed>>, nextPage: ?int}|null
     */
    public function mentions(string $fullName, int $page = 0, int $hitsPerPage = 20): ?array
    {
        $data = $this->http->tryJson(self::BASE.'/search', [], [
            'query' => '"'.$fullName.'"',
            'tags' => 'story',
            'page' => $page,
            'hitsPerPage' => $hitsPerPage,
        ], 20);

        if ($data === null) {
            return null;
        }

        $needle = strtolower($fullName);
        $items = [];

        foreach ($data['hits'] ?? [] as $hit) {
            if (! is_array($hit) || ! isset($hit['objectID'])) {
                continue;
            }

            $title = is_string($hit['title'] ?? null) ? $hit['title'] : null;
            $url = is_string($hit['url'] ?? null) ? $hit['url'] : null;
            $haystack = strtolower(($title ?? '').' '.($url ?? '').' '.($hit['story_text'] ?? ''));

            if (! str_contains($haystack, $needle)) {
                continue;
            }

            $items[] = [
                'id' => 'hn-'.$hit['objectID'],
                'platform' => 'hackernews',
                'title' => $title,
                'link' => 'https://news.ycombinator.com/item?id='.$hit['objectID'],
                'externalUrl' => $url,
                'postedAt' => $hit['created_at'] ?? null,
                'authorHandle' => $hit['author'] ?? null,
                'points' => isset($hit['points']) ? (int) $hit['points'] : null,
                'commentCount' => isset($hit['num_comments']) ? (int) $hit['num_comments'] : null,
            ];
        }

        $pages = (int) ($data['nbPages'] ?? 1);

        return [
            'items' => $items,
            'nextPage' => $page + 1 < $pages ? $page + 1 : null,
        ];
    }
}
