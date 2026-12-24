<?php

namespace App\Services\Integrations;

use App\Services\HttpClient;
use App\Support\Html;
use App\Support\NextPayload;
use DOMElement;
use DOMNode;
use DOMXPath;

/**
 * Read-only client for the public Trendshift data sources: the JSON
 * recommendation/statistics endpoints and the server rendered pages that embed
 * their data in the Next.js payload.
 */
class TrendshiftClient
{
    private const BASE = 'https://trendshift.io';

    private const JSON_HEADERS = ['Accept' => 'application/json'];

    private const HTML_HEADERS = ['Accept' => 'text/html,application/xhtml+xml'];

    public function __construct(private readonly HttpClient $http)
    {
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function recommendations(string $tier, array $query = []): array
    {
        $rows = $this->http->json(self::BASE.'/api/recommendations/'.$tier, self::JSON_HEADERS, $query);

        return array_values(array_filter(
            $rows,
            fn ($row) => is_array($row) && isset($row['repository_id'], $row['full_name'], $row['rank']),
        ));
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function languageStatsMonthly(int $year, int $month, string $metric): array
    {
        $rows = $this->http->json(self::BASE.'/api/stats/languages/monthly', self::JSON_HEADERS, [
            'year' => $year,
            'month' => $month,
            'metric' => $metric,
        ]);

        return array_values(array_filter(
            $rows,
            fn ($row) => is_array($row) && array_key_exists('language', $row) && array_key_exists($metric, $row),
        ));
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function languageStatsYearly(int $year, string $language): array
    {
        $rows = $this->http->json(self::BASE.'/api/stats/languages/yearly', self::JSON_HEADERS, [
            'year' => $year,
            'language' => $language,
        ]);

        return array_values(array_filter(
            $rows,
            fn ($row) => is_array($row) && isset($row['month']) && array_key_exists('stars', $row),
        ));
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function topics(): array
    {
        $html = $this->page('/topics');

        if ($html === null) {
            return [];
        }

        $tags = NextPayload::array(NextPayload::fromHtml($html), 'tags') ?? [];

        return array_values(array_filter(
            $tags,
            fn ($tag) => is_array($tag) && isset($tag['id'], $tag['slug'], $tag['display_name']),
        ));
    }

    /**
     * @return array{repositories: array<int, array<string, mixed>>, description: ?string}|null
     */
    public function topic(string $slug): ?array
    {
        $html = $this->page('/topics/'.rawurlencode($slug));

        if ($html === null) {
            return null;
        }

        $payload = NextPayload::fromHtml($html);
        $repositories = NextPayload::array($payload, 'initialRepositories') ?? [];

        $description = null;
        if (preg_match('/<meta name="description" content="([^"]*)"/', $html, $matches) === 1) {
            $description = html_entity_decode($matches[1], ENT_QUOTES | ENT_HTML5);
        }

        return [
            'repositories' => array_values(array_filter(
                $repositories,
                fn ($repo) => is_array($repo) && isset($repo['repository_id'], $repo['full_name']),
            )),
            'description' => $description,
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function signalPosts(): array
    {
        $html = $this->page('/signal/posts');

        if ($html === null) {
            return [];
        }

        $posts = NextPayload::array(NextPayload::fromHtml($html), 'posts') ?? [];

        return array_values(array_filter(
            $posts,
            fn ($post) => is_array($post) && isset($post['slug'], $post['title']),
        ));
    }

    /**
     * @return array{title: string, publishedAt: ?string, paragraphs: array<int, array<string, mixed>>}|null
     */
    public function signalPost(string $slug): ?array
    {
        $html = $this->page('/signal/posts/'.rawurlencode($slug));

        if ($html === null) {
            return null;
        }

        $xpath = Html::xpath($html);
        $article = $xpath->query('//article')->item(0);

        if (! $article instanceof DOMElement) {
            return null;
        }

        $title = Html::text($xpath->query('.//h1', $article)->item(0));

        if ($title === '') {
            return null;
        }

        $time = $xpath->query('.//time[@datetime]', $article)->item(0);
        $publishedAt = $time instanceof DOMElement ? $time->getAttribute('datetime') : null;

        $paragraphs = [];

        foreach ($xpath->query('.//p', $article) as $paragraph) {
            $text = Html::text($paragraph);

            if ($text === '') {
                continue;
            }

            $links = [];

            foreach ($xpath->query('.//a[@href]', $paragraph) as $link) {
                if (! $link instanceof DOMElement) {
                    continue;
                }

                $href = $link->getAttribute('href');
                $repositoryId = preg_match('#/repositories/(\d+)#', $href, $matches) === 1 ? (int) $matches[1] : null;

                $links[] = [
                    'label' => Html::text($link),
                    'href' => $href,
                    'repositoryId' => $repositoryId,
                ];
            }

            $paragraphs[] = ['text' => $text, 'links' => $links];
        }

        return [
            'title' => $title,
            'publishedAt' => $publishedAt !== '' ? $publishedAt : null,
            'paragraphs' => $paragraphs,
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function developers(string $range, ?string $language, int $limit): array
    {
        $payload = $this->pagePayload('/trending/developers', [
            'trending-range' => $range,
            'trending-limit' => (string) $limit,
        ] + ($language !== null && $language !== '' && $language !== 'all' ? ['trending-language' => $language] : []));

        if ($payload === null) {
            return [];
        }

        $rows = NextPayload::array($payload, 'developers') ?? [];

        $developers = array_values(array_filter(
            $rows,
            fn ($row) => is_array($row) && isset($row['developer_id'], $row['login']),
        ));

        foreach ($developers as $index => $developer) {
            unset($developers[$index]['email']);
        }

        return $developers;
    }

    /**
     * @return array{login: string, trendings: array<int, array<string, mixed>>}|null
     */
    public function developer(int $id): ?array
    {
        $payload = $this->pagePayload('/developers/'.$id);

        if ($payload === null) {
            return null;
        }

        if (preg_match('/\{"id":(\d+),"name":"([^"]+)","type":"developer"\}/', $payload, $matches) !== 1) {
            return null;
        }

        if ((int) $matches[1] !== $id) {
            return null;
        }

        $trendings = NextPayload::array($payload, 'trendings') ?? [];
        $placements = [];

        foreach ($trendings as $trending) {
            if (! is_array($trending) || ! isset($trending['trend_date'], $trending['rank'])) {
                continue;
            }

            $placements[] = [
                'date' => $trending['trend_date'],
                'language' => $trending['trending_language'] ?? null,
                'rank' => (int) $trending['rank'],
            ];
        }

        return ['login' => $matches[2], 'trendings' => $placements];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function githubTrending(string $range, ?string $language, int $limit): array
    {
        $payload = $this->pagePayload('/github-trending-repositories', [
            'trending-range' => $range,
            'trending-limit' => (string) $limit,
        ] + ($language !== null && $language !== '' && $language !== 'all' ? ['trending-language' => $language] : []));

        if ($payload === null) {
            return [];
        }

        $rows = NextPayload::array($payload, 'repositories') ?? [];

        return array_values(array_filter(
            $rows,
            fn ($row) => is_array($row) && isset($row['repository_id'], $row['full_name']),
        ));
    }

    /**
     * @return array{items: array<int, array<string, mixed>>, nextCursor: ?string}|null
     */
    public function liveMentions(?string $cursor): ?array
    {
        $payload = $this->pagePayload('/live-mentions', $cursor !== null && $cursor !== '' ? ['cursor' => $cursor] : []);

        if ($payload === null) {
            return null;
        }

        $initial = NextPayload::object($payload, 'initialData');

        if ($initial === null) {
            return null;
        }

        $items = is_array($initial['data'] ?? null) ? $initial['data'] : [];

        return [
            'items' => array_values(array_filter(
                $items,
                fn ($item) => is_array($item) && isset($item['repository_id'], $item['full_name']),
            )),
            'nextCursor' => is_string($initial['next_cursor'] ?? null) ? $initial['next_cursor'] : null,
        ];
    }

    /**
     * @return array{available: bool, topics: array<int, array<string, mixed>>}|null
     */
    public function fragmentation(int $year, int $month): ?array
    {
        $html = $this->page('/insights/fragmentation/'.$year.'/'.$month);

        if ($html === null) {
            return null;
        }

        if (str_contains($html, 'No data for this month yet')) {
            return ['available' => false, 'topics' => []];
        }

        $xpath = Html::xpath($html);
        $cards = $xpath->query('//div[contains(@class,"bg-card")][.//div[@role="img"][starts-with(@aria-label,"Star share:")]]');
        $topics = [];

        foreach ($cards as $card) {
            if (! $card instanceof DOMElement) {
                continue;
            }

            $name = Html::text($xpath->query('.//h2', $card)->item(0));

            if ($name === '') {
                continue;
            }

            $metrics = $xpath->query('.//div[contains(@class,"items-baseline")]/span', $card);
            $indexBlock = $metrics->item(0);
            $deltaBlock = $metrics->item(1);

            $bar = $xpath->query('.//div[@role="img"]', $card)->item(0);
            $ariaLabel = $bar instanceof DOMElement ? $bar->getAttribute('aria-label') : '';

            $shares = [];
            $othersShare = null;

            foreach ($xpath->query('.//div[contains(@class,"space-y-1.5")]/div', $card) as $row) {
                if (! $row instanceof DOMElement) {
                    continue;
                }

                $share = null;
                $delta = null;

                foreach ($xpath->query('./span', $row) as $span) {
                    $text = Html::text($span);

                    if ($share === null && str_ends_with($text, '%')) {
                        $share = $text;

                        continue;
                    }

                    if ($share !== null && $delta === null && $text !== '') {
                        $delta = $text;
                    }
                }

                if ($share === null) {
                    continue;
                }

                $link = $xpath->query('.//a[@href]', $row)->item(0);

                if ($link instanceof DOMElement) {
                    $href = $link->getAttribute('href');
                    $repositoryId = preg_match('#/repositories/(\d+)#', $href, $matches) === 1 ? (int) $matches[1] : null;

                    $shares[] = [
                        'repositoryId' => $repositoryId,
                        'fullName' => Html::text($link),
                        'share' => $this->toFloat($share),
                        'delta' => $delta !== null ? $this->toFloat($delta) : null,
                    ];

                    continue;
                }

                if (str_contains(Html::text($row), 'Others')) {
                    $othersShare = $this->toFloat($share);
                }
            }

            $repoCount = null;
            $totalStars = null;

            foreach ($xpath->query('.//div[contains(@class,"border-t")]/span', $card) as $footerSpan) {
                $text = Html::text($footerSpan);

                if (preg_match('/([\d,]+)\s*repos/i', $text, $matches) === 1) {
                    $repoCount = $this->toInt($matches[1]);
                } elseif (preg_match('/([\d,]+)\s*stars/i', $text, $matches) === 1) {
                    $totalStars = $this->toInt($matches[1]);
                }
            }

            $topics[] = [
                'name' => $name,
                'index' => $this->toFloat($this->nodeText($xpath, './span[1]', $indexBlock)),
                'indexLabel' => $this->nodeText($xpath, './span[2]', $indexBlock),
                'delta' => $this->toFloat($this->nodeText($xpath, './span[1]', $deltaBlock)),
                'deltaLabel' => $this->nodeText($xpath, './span[2]', $deltaBlock),
                'shareSummary' => $ariaLabel,
                'shares' => $shares,
                'othersShare' => $othersShare,
                'repoCount' => $repoCount,
                'totalStars' => $totalStars,
            ];
        }

        return ['available' => $topics !== [], 'topics' => $topics];
    }

    /**
     * @return array<int, array{year: int, month: int}>
     */
    public function insightMonths(): array
    {
        $html = $this->page('/insights');

        if ($html === null) {
            return [];
        }

        preg_match_all('#/insights/fragmentation/(\d{4})/(\d{1,2})#', $html, $matches, PREG_SET_ORDER);

        $months = [];

        foreach ($matches as $match) {
            $key = $match[1].'-'.str_pad($match[2], 2, '0', STR_PAD_LEFT);
            $months[$key] = ['year' => (int) $match[1], 'month' => (int) $match[2]];
        }

        krsort($months);

        return array_values($months);
    }

    private function page(string $path, array $query = []): ?string
    {
        return $this->http->tryText(self::BASE.$path, self::HTML_HEADERS, $query, 25);
    }

    private function nodeText(DOMXPath $xpath, string $expression, ?DOMNode $context = null): string
    {
        $nodes = $context === null ? $xpath->query($expression) : $xpath->query($expression, $context);

        return $nodes === false ? '' : Html::text($nodes->item(0));
    }

    private function pagePayload(string $path, array $query = []): ?string
    {
        $html = $this->page($path, $query);

        return $html === null ? null : NextPayload::fromHtml($html);
    }

    private function toFloat(string $value): ?float
    {
        $clean = str_replace(['%', '+', ','], '', trim($value));

        return $clean === '' || ! is_numeric($clean) ? null : (float) $clean;
    }

    private function toInt(string $value): ?int
    {
        $clean = str_replace(',', '', trim($value));

        return $clean === '' || ! is_numeric($clean) ? null : (int) $clean;
    }
}
