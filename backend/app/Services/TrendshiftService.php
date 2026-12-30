<?php

namespace App\Services;

use App\Models\ApiCacheEntry;
use App\Models\Repository;
use App\Models\SubmittedRepository;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

class TrendshiftService
{
    private const TREND_BASE = 'https://trendshift.io';

    private const CARD_MARKER = 'hover:bg-accent group relative flex flex-col gap-1.5 px-4 py-6 transition-colors';

    private const BOT_AUTHOR_RE = '/\[bot\]|dependabot|renovate|github-actions|greenkeeper|codecov|pre-commit-ci/i';

    private const LANGUAGE_COLORS = [
        'Python' => '#3572A5',
        'TypeScript' => '#3178c6',
        'JavaScript' => '#f1e05a',
        'Rust' => '#dea584',
        'Go' => '#00ADD8',
        'Swift' => '#F05138',
        'C++' => '#f34b7d',
        'C' => '#555555',
        'Java' => '#b07219',
        'Kotlin' => '#A97BFF',
        'Ruby' => '#701516',
        'Shell' => '#89e051',
        'HTML' => '#e34c26',
        'CSS' => '#563d7c',
        'Dart' => '#00B4AB',
        'Zig' => '#ec915c',
        'CSharp' => '#178600',
        'C#' => '#178600',
        'Vue' => '#41b883',
        'Svelte' => '#ff3e00',
    ];

    /** @var array<string, mixed> */
    private array $memory = [];

    public function __construct(private readonly HttpClient $http)
    {
    }

    // ---------------------------------------------------------------------
    // Cache (in-memory + local file L1 + MySQL api_cache_entries L2)
    // ---------------------------------------------------------------------

    private function cacheReadLocal(string $key, bool $requireFresh): mixed
    {
        $path = storage_path('framework/cache/ts-l1-'.sha1($key).'.json');
        if (! is_file($path)) {
            return null;
        }
        $raw = @file_get_contents($path);
        if ($raw === false || $raw === '') {
            return null;
        }
        $decoded = json_decode($raw, true);
        if (! is_array($decoded) || ! array_key_exists('p', $decoded)) {
            return null;
        }
        if ($requireFresh && ! empty($decoded['e']) && (int) $decoded['e'] <= (int) floor(microtime(true) * 1000)) {
            return null;
        }

        return $decoded['p'];
    }

    private function cacheWriteLocal(string $key, mixed $data, ?int $expiresAtMs): void
    {
        try {
            $path = storage_path('framework/cache/ts-l1-'.sha1($key).'.json');
            $dir = dirname($path);
            if (! is_dir($dir)) {
                @mkdir($dir, 0775, true);
            }
            $encoded = json_encode(
                ['e' => $expiresAtMs, 'p' => $data],
                JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
            );
            if ($encoded !== false) {
                @file_put_contents($path, $encoded, LOCK_EX);
            }
        } catch (Throwable) {
            // Local cache is best-effort.
        }
    }

    private function cacheGet(string $key): mixed
    {
        if (array_key_exists($key, $this->memory)) {
            return $this->memory[$key];
        }
        $local = $this->cacheReadLocal($key, true);
        if ($local !== null) {
            return $this->memory[$key] = $local;
        }
        try {
            $entry = ApiCacheEntry::query()
                ->where('key', $key)
                ->where('expires_at', '>', now())
                ->first();
            if ($entry) {
                $payload = $this->decodePayload($entry->payload);
                $this->memory[$key] = $payload;
                $expiresAtMs = $entry->expires_at ? ((int) $entry->expires_at->getTimestamp()) * 1000 : null;
                $this->cacheWriteLocal($key, $payload, $expiresAtMs);

                return $payload;
            }
        } catch (Throwable $e) {
            Log::warning('Cache read failed: '.$e->getMessage());
        }

        return null;
    }

    private function cacheGetStale(string $key): mixed
    {
        if (array_key_exists($key, $this->memory)) {
            return $this->memory[$key];
        }
        $local = $this->cacheReadLocal($key, false);
        if ($local !== null) {
            return $this->memory[$key] = $local;
        }
        try {
            $entry = ApiCacheEntry::query()->find($key);
            if ($entry) {
                $payload = $this->decodePayload($entry->payload);
                $this->memory[$key] = $payload;
                $expiresAtMs = $entry->expires_at ? ((int) $entry->expires_at->getTimestamp()) * 1000 : null;
                $this->cacheWriteLocal($key, $payload, $expiresAtMs);

                return $payload;
            }
        } catch (Throwable $e) {
            Log::warning('Cache read failed: '.$e->getMessage());
        }

        return null;
    }

    private function decodePayload(mixed $payload): mixed
    {
        if (is_string($payload)) {
            $decoded = json_decode($payload, true);

            return is_array($decoded) ? $decoded : null;
        }

        return is_array($payload) ? $payload : null;
    }

    private function cacheSet(string $key, mixed $data, int $ttlMs = 3600000): mixed
    {
        $this->memory[$key] = $data;
        $this->cacheWriteLocal($key, $data, (int) floor(microtime(true) * 1000) + $ttlMs);
        try {
            ApiCacheEntry::query()->updateOrCreate(
                ['key' => $key],
                [
                    'payload' => $data,
                    'expires_at' => now()->addMilliseconds($ttlMs),
                ]
            );
        } catch (Throwable $e) {
            Log::warning('Cache write failed: '.$e->getMessage());
        }

        return $data;
    }

    // ---------------------------------------------------------------------
    // Generic helpers
    // ---------------------------------------------------------------------

    private function nowIso(): string
    {
        return gmdate('Y-m-d\TH:i:s').'.000Z';
    }

    private function decodeEntities(string $str): string
    {
        $decoded = html_entity_decode($str, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $decoded = preg_replace_callback('/&#(\d+);/', static function (array $m): string {
            $code = (int) $m[1];

            return $code > 0 ? mb_chr($code, 'UTF-8') : '';
        }, $decoded);

        return (string) $decoded;
    }

    private function stripTags(string $html): string
    {
        $text = $this->decodeEntities((string) preg_replace('/<[^>]+>/', ' ', $html));
        $text = preg_replace('/\s+/u', ' ', $text);

        return trim((string) $text);
    }

    public function parseCompactNumber(string $raw): int
    {
        $clean = strtolower(str_replace(',', '', trim($raw)));
        if ($clean === '') {
            return 0;
        }
        if (str_ends_with($clean, 'k')) {
            return (int) round(((float) $clean) * 1000);
        }
        if (str_ends_with($clean, 'm')) {
            return (int) round(((float) $clean) * 1000000);
        }
        if (str_ends_with($clean, 'b')) {
            return (int) round(((float) $clean) * 1000000000);
        }
        $n = (int) $clean;

        return is_finite((float) $n) ? $n : 0;
    }

    public function formatCompactNumber(int|float $num): string
    {
        if ($num >= 1000000000) {
            return rtrim(rtrim(number_format($num / 1000000000, 1, '.', ''), '0'), '.').'b';
        }
        if ($num >= 1000000) {
            $millions = $num / 1000000;
            if ($millions >= 10) {
                return ((string) (int) round($millions)).'m';
            }

            return rtrim(rtrim(number_format($millions, 1, '.', ''), '0'), '.').'m';
        }
        if ($num >= 1000) {
            $thousands = $num / 1000;
            $rounded = $thousands >= 10 ? (int) round($thousands) : round($thousands * 10) / 10;

            return rtrim(rtrim(number_format((float) $rounded, 1, '.', ''), '0'), '.').'k';
        }

        return (string) (int) $num;
    }

    private function slugifyTopic(string $label): string
    {
        $slug = strtolower($label);
        $slug = preg_replace('/[^a-z0-9]+/', '-', $slug);

        return trim((string) $slug, '-');
    }

    private function languageColor(?string $language): ?string
    {
        if (! $language) {
            return null;
        }

        return self::LANGUAGE_COLORS[$language] ?? '#6e7681';
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function extractJsonLdObjects(string $html): array
    {
        $results = [];
        if (preg_match_all('~<script type="application/ld\+json">([\s\S]*?)</script>~', $html, $matches)) {
            foreach ($matches[1] as $raw) {
                $parsed = json_decode($raw, true);
                if (is_array($parsed)) {
                    $results[] = $parsed;
                }
            }
        }

        return $results;
    }

    private function utcDayStart(int $ms): int
    {
        return (int) (floor($ms / 86400000) * 86400000);
    }

    private function toUtcDateString(int $ms): string
    {
        return gmdate('Y-m-d', intdiv($ms, 1000));
    }

    private function parseTimeMs(?string $value): ?int
    {
        if (! $value) {
            return null;
        }
        $ts = strtotime($value);

        return $ts === false ? null : $ts * 1000;
    }

    private function formatDateLabelMs(int $ms): string
    {
        return gmdate('M j, Y', intdiv($ms, 1000));
    }

    private function defaultSponsors(): array
    {
        return [];
    }

    private function defaultGainedLabel(string $tier): string
    {
        return match ($tier) {
            'daily' => 'Gained today',
            'weekly' => 'Gained this week',
            'monthly' => 'Gained this month',
            default => 'Gained this year',
        };
    }

    // ---------------------------------------------------------------------
    // Trending feed parsing
    // ---------------------------------------------------------------------

    /**
     * @return array{repos: array<int, array<string, mixed>>, signalPost: array<string, mixed>, sponsors: array<int, array<string, mixed>>}
     */
    private function parseRepoCardsFromHtml(string $html, string $tier): array
    {
        $ldObjects = $this->extractJsonLdObjects($html);
        $itemList = null;
        foreach ($ldObjects as $obj) {
            if (($obj['@type'] ?? null) === 'ItemList') {
                $itemList = $obj;
                break;
            }
        }
        $listElements = isset($itemList['itemListElement']) && is_array($itemList['itemListElement'])
            ? $itemList['itemListElement']
            : [];

        $signalPost = [
            'slug' => 'mcp-server-tools-are-adding-the-mcp-events-extension-and-code-mode-23-of-89-shipped-new-features-since-nov-23',
            'title' => 'MCP server tools are adding the MCP Events extension and Code Mode: 23 of 89 shipped new features since Nov 23',
            'date' => 'Dec 16, 2026',
        ];
        if (preg_match('~Signal post[\s\S]{0,400}?([A-Z][a-z]{2}\s+\d{1,2},\s+\d{4})[\s\S]{0,400}?href="(/signal/posts/[^"]+)"[^>]*>([\s\S]*?)</a>~', $html, $sigMatch)) {
            $signalPost = [
                'date' => $this->stripTags($sigMatch[1]),
                'slug' => str_replace('/signal/posts/', '', $sigMatch[2]),
                'title' => $this->stripTags($sigMatch[3]),
            ];
        }

        $sponsors = $this->defaultSponsors();

        // Map each distinct repository block of HTML by numeric repository id.
        $seenBlocks = [];
        if (preg_match_all('~href="/repositories/(\d+)"~', $html, $idMatches, PREG_SET_ORDER | PREG_OFFSET_CAPTURE)) {
            $count = count($idMatches);
            for ($i = 0; $i < $count; $i++) {
                $id = $idMatches[$i][1][0];
                if (isset($seenBlocks[$id])) {
                    continue;
                }
                $start = $idMatches[$i][0][1];
                $end = min(strlen($html), $start + 4500);
                for ($j = $i + 1; $j < $count; $j++) {
                    if ($idMatches[$j][1][0] !== $id) {
                        $end = min($end, $idMatches[$j][0][1]);
                        break;
                    }
                }
                $seenBlocks[$id] = substr($html, $start, max(0, $end - $start));
            }
        }

        $defaultGained = $this->defaultGainedLabel($tier);
        $repos = [];

        foreach ($listElements as $el) {
            if (! is_array($el)) {
                continue;
            }
            $rank = (int) ($el['position'] ?? (count($repos) + 1));
            $urlStr = (string) ($el['url'] ?? '');
            $id = preg_match('~/repositories/(\d+)~', $urlStr, $idMatch) ? $idMatch[1] : (string) $rank;
            $item = is_array($el['item'] ?? null) ? $el['item'] : [];
            $fullName = (string) ($item['name'] ?? 'unknown/repo');
            $nameParts = explode('/', $fullName);
            $owner = $nameParts[0] ?? '';
            $name = $nameParts[1] ?? '';
            $description = $this->decodeEntities((string) ($item['description'] ?? ''));
            $language = ! empty($item['programmingLanguage']) ? (string) $item['programmingLanguage'] : null;
            $dateCreated = ! empty($item['dateCreated']) ? (string) $item['dateCreated'] : null;
            $createdYear = null;
            if ($dateCreated) {
                $ts = strtotime($dateCreated);
                $createdYear = $ts !== false ? (int) gmdate('Y', $ts) : null;
            }
            $keywords = isset($item['keywords']) && is_array($item['keywords'])
                ? array_map('strval', $item['keywords'])
                : [];

            $block = $seenBlocks[$id] ?? '';

            $starsFormatted = '—';
            $stars = 0;
            $forksFormatted = '';
            $forks = 0;
            if (preg_match('~tabular-nums[\s\S]*?<span class="text-foreground font-medium">([^<]+)</span>([\s\S]{0,600}?)</div>\s*</div>~', $block, $statsArea)) {
                $starsFormatted = trim($statsArea[1]);
                $stars = $this->parseCompactNumber($starsFormatted);
                if (preg_match('~>(\d[\d.,]*[kmKM]?)<~', $statsArea[2], $forkNum)) {
                    $forksFormatted = trim($forkNum[1]);
                    $forks = $this->parseCompactNumber($forksFormatted);
                }
            }

            $gainedLabel = preg_match('~Gained (?:today|this week|this month|this year|in \d+)~i', $block, $gainedM)
                ? $gainedM[0]
                : $defaultGained;

            $isNewYear = null;
            if (preg_match('~Repository created in (\d{4})~', $block, $newBadgeM)) {
                $isNewYear = (int) $newBadgeM[1];
            } elseif ($createdYear && $createdYear >= 2026) {
                $isNewYear = $createdYear;
            }

            $mentions = [];
            if (preg_match('~aria-label="Mentioned on ([^"]+)"~', $block, $mentionM)) {
                $rawPlatforms = strtolower($mentionM[1]);
                if (str_contains($rawPlatforms, 'x')) {
                    $mentions[] = ['platform' => 'x'];
                }
                if (str_contains($rawPlatforms, 'hacker news')) {
                    $mentions[] = ['platform' => 'hn'];
                }
                if (str_contains($rawPlatforms, 'reddit')) {
                    $mentions[] = ['platform' => 'reddit'];
                }
            }

            $likes = preg_match('~Like [^,]+, (\d+) like~', $block, $likeM) ? (int) $likeM[1] : 0;
            $bookmarks = preg_match('~Bookmark [^,]+, (\d+) bookmark~', $block, $bookmarkM) ? (int) $bookmarkM[1] : 0;

            $topicTags = [];
            $topicRegex = '~href="/topics/([^"]+)"[^>]*>[\s\S]*?#\s*([^<]+)</a>|href="/topics/([^"]+)"[^>]*>[^#]*#\s*(?:<!-- -->)?([^<]+)<~';
            if (preg_match_all($topicRegex, $block, $topicMatches, PREG_SET_ORDER)) {
                foreach ($topicMatches as $tm) {
                    $slug = trim(($tm[1] ?? '') !== '' ? $tm[1] : ($tm[3] ?? ''));
                    $label = $this->stripTags(($tm[2] ?? '') !== '' ? $tm[2] : ($tm[4] ?? $slug));
                    if ($slug !== '' && ! $this->containsTopic($topicTags, $slug)) {
                        $topicTags[] = ['slug' => $slug, 'label' => $label];
                    }
                }
            }
            if ($topicTags === [] && $keywords !== []) {
                foreach ($keywords as $kw) {
                    $topicTags[] = ['slug' => $this->slugifyTopic($kw), 'label' => $kw];
                }
            }

            $repos[] = [
                'id' => $id,
                'rank' => $rank,
                'fullName' => $fullName,
                'owner' => $owner !== '' ? $owner : $fullName,
                'name' => $name !== '' ? $name : $fullName,
                'description' => $description,
                'language' => $language,
                'languageColor' => $this->languageColor($language),
                'stars' => $stars,
                'starsFormatted' => $starsFormatted,
                'forks' => $forks,
                'forksFormatted' => $forksFormatted,
                'gainedLabel' => $gainedLabel,
                'isNewYear' => $isNewYear,
                'mentions' => $mentions,
                'likes' => $likes,
                'bookmarks' => $bookmarks,
                'topics' => $topicTags,
                'githubUrl' => (string) ($item['codeRepository'] ?? "https://github.com/{$fullName}"),
                'avatarUrl' => "https://github.com/{$owner}.png?size=64",
                'createdAt' => $dateCreated,
            ];
        }

        return ['repos' => $repos, 'signalPost' => $signalPost, 'sponsors' => $sponsors];
    }

    private function containsTopic(array $topics, string $slug): bool
    {
        foreach ($topics as $t) {
            if (($t['slug'] ?? null) === $slug) {
                return true;
            }
        }

        return false;
    }

    private function parseCardBlockToRepo(string $block, string $tier, int $rank): ?array
    {
        if (! preg_match('~href="/repositories/(\d+)"~', $block, $idM)) {
            return null;
        }
        $id = $idM[1];
        $fullName = '';
        if (preg_match('~href="/repositories/\d+"[^>]*>([^<]+)<\s*(?:span|/a)~', $block, $nameM)) {
            $fullName = $this->decodeEntities(trim($nameM[1]));
        }
        if (! str_contains($fullName, '/')) {
            return null;
        }
        [$owner, $name] = array_pad(explode('/', $fullName), 2, '');

        $starsFormatted = '—';
        $stars = 0;
        $forksFormatted = '';
        $forks = 0;
        if (preg_match('~lucide-star[\s\S]{0,1200}?</svg>(?:\s*<[^>]*>)*([^<]+)<~', $block, $starsM)) {
            $starsFormatted = trim($starsM[1]);
            $stars = $this->parseCompactNumber($starsFormatted);
            if (preg_match('~lucide-git-fork[\s\S]{0,1200}?</svg>(?:\s*<[^>]*>)*([^<]+)<~', $block, $forkM)) {
                $forksFormatted = trim($forkM[1]);
                $forks = $this->parseCompactNumber($forksFormatted);
            }
        }

        $defaultGained = $this->defaultGainedLabel($tier);
        $gainedM = preg_match('~Gained (?:today|this week|this month|this year|in \d+)~i', $block, $gm) ? $gm : null;
        $newM = preg_match('~Repository created in (\d{4})~', $block, $nm) ? $nm : null;

        $mentions = [];
        if (preg_match('~aria-label="Mentioned on ([^"]+)"~', $block, $mentionM)) {
            $raw = strtolower($mentionM[1]);
            if (str_contains($raw, 'x')) {
                $mentions[] = ['platform' => 'x'];
            }
            if (str_contains($raw, 'hacker news')) {
                $mentions[] = ['platform' => 'hn'];
            }
            if (str_contains($raw, 'reddit')) {
                $mentions[] = ['platform' => 'reddit'];
            }
        }
        $likes = preg_match('~Like [^,]+, (\d+) like~', $block, $likeM) ? (int) $likeM[1] : 0;
        $bookmarks = preg_match('~Bookmark [^,]+, (\d+) bookmark~', $block, $bookmarkM) ? (int) $bookmarkM[1] : 0;
        $descM = preg_match('~<p class="text-muted-foreground text-sm leading-5">([\s\S]*?)</p>~', $block, $dm) ? $dm : null;

        $topics = [];
        if (preg_match_all('~href="/topics/([^"]+)"[^>]*><span[^>]*>#</span>([^<]+)</a>~', $block, $topicMatches, PREG_SET_ORDER)) {
            foreach ($topicMatches as $tm) {
                $slug = trim($tm[1]);
                $label = $this->decodeEntities($this->stripTags($tm[2]));
                if ($slug !== '' && ! $this->containsTopic($topics, $slug)) {
                    $topics[] = ['slug' => $slug, 'label' => $label];
                }
            }
        }

        return [
            'id' => $id,
            'rank' => $rank,
            'fullName' => $fullName,
            'owner' => $owner !== '' ? $owner : $fullName,
            'name' => $name !== '' ? $name : $fullName,
            'description' => $descM ? $this->decodeEntities($this->stripTags($descM[1])) : '',
            'language' => null,
            'languageColor' => null,
            'stars' => $stars,
            'starsFormatted' => $starsFormatted,
            'forks' => $forks,
            'forksFormatted' => $forksFormatted,
            'gainedLabel' => $gainedM ? $gainedM[0] : $defaultGained,
            'isNewYear' => $newM ? (int) $newM[1] : null,
            'mentions' => $mentions,
            'likes' => $likes,
            'bookmarks' => $bookmarks,
            'topics' => $topics,
            'githubUrl' => "https://github.com/{$fullName}",
            'avatarUrl' => "https://github.com/{$owner}.png?size=64",
        ];
    }

    /**
     * @return array<int, array{repo: array<string, mixed>, block: string}>
     */
    private function parseCardsWithoutLd(string $html, string $tier, int $startAt = 0): array
    {
        $cards = [];
        $starts = [];
        $idx = strpos($html, self::CARD_MARKER, $startAt);
        while ($idx !== false) {
            $starts[] = $idx;
            $idx = strpos($html, self::CARD_MARKER, $idx + strlen(self::CARD_MARKER));
        }
        $count = count($starts);
        for ($i = 0; $i < $count; $i++) {
            $start = $starts[$i];
            $end = $i + 1 < $count ? $starts[$i + 1] : min(strlen($html), $start + 12000);
            $block = substr($html, $start, max(0, $end - $start));
            $repo = $this->parseCardBlockToRepo($block, $tier, 0);
            if ($repo) {
                $cards[] = ['repo' => $repo, 'block' => $block];
            }
        }

        return $cards;
    }

    private function fetchGithubFallbackFeed(string $tier): array
    {
        $days = match ($tier) {
            'daily' => 7,
            'weekly' => 14,
            'monthly' => 30,
            default => 365,
        };
        $since = gmdate('Y-m-d', time() - $days * 86400);
        $url = "https://api.github.com/search/repositories?q=created:>{$since}&sort=stars&order=desc&per_page=25";
        $raw = $this->http->tryText($url, ['Accept' => 'application/vnd.github+json'], [], 15);
        if ($raw === null) {
            $fallbackUrl = 'https://api.github.com/search/repositories?q=stars:>500&sort=updated&order=desc&per_page=25';
            $raw = $this->http->tryText($fallbackUrl, ['Accept' => 'application/vnd.github+json'], [], 15);
        }
        $json = $raw !== null ? json_decode($raw, true) : null;
        $items = is_array($json) && is_array($json['items'] ?? null) ? $json['items'] : [];
        $gainedLabel = $this->defaultGainedLabel($tier);

        $repos = [];
        foreach ($items as $idx => $item) {
            $fullName = (string) ($item['full_name'] ?? '');
            [$owner, $name] = array_pad(explode('/', $fullName), 2, '');
            $stars = (int) ($item['stargazers_count'] ?? 0);
            $forks = (int) ($item['forks_count'] ?? 0);
            $lang = ! empty($item['language']) ? (string) $item['language'] : null;
            $topicsRaw = is_array($item['topics'] ?? null) ? array_slice($item['topics'], 0, 3) : [];
            $createdAt = ! empty($item['created_at']) ? (string) $item['created_at'] : null;
            $year = null;
            if ($createdAt) {
                $ts = strtotime($createdAt);
                $year = $ts !== false ? (int) gmdate('Y', $ts) : null;
            }
            $repos[] = [
                'id' => (string) ($item['id'] ?? ($idx + 1)),
                'rank' => $idx + 1,
                'fullName' => $fullName,
                'owner' => $owner,
                'name' => $name,
                'description' => (string) ($item['description'] ?? ''),
                'language' => $lang,
                'languageColor' => $this->languageColor($lang),
                'stars' => $stars,
                'starsFormatted' => $this->formatCompactNumber($stars),
                'forks' => $forks,
                'forksFormatted' => $forks > 0 ? $this->formatCompactNumber($forks) : '',
                'gainedLabel' => $gainedLabel,
                'isNewYear' => $year && $year >= 2026 ? $year : null,
                'mentions' => [['platform' => 'x'], ['platform' => 'hn']],
                'likes' => 0,
                'bookmarks' => 0,
                'topics' => array_map(
                    static fn ($t) => ['slug' => (string) $t, 'label' => str_replace('-', ' ', (string) $t)],
                    $topicsRaw
                ),
                'githubUrl' => (string) ($item['html_url'] ?? "https://github.com/{$fullName}"),
                'avatarUrl' => "https://github.com/{$owner}.png?size=64",
                'createdAt' => $createdAt,
            ];
        }

        return $repos;
    }

    /**
     * @param  array{language?: string|null, topicSlug?: string|null, period?: string|null, forceRefresh?: bool}  $options
     */
    public function getTrendingFeed(string $tier = 'daily', array $options = []): array
    {
        if (! in_array($tier, ['daily', 'weekly', 'monthly', 'yearly'], true)) {
            $tier = 'daily';
        }
        $topicSlug = $options['topicSlug'] ?? null;
        $path = $topicSlug ? "/topics/{$topicSlug}" : ($tier === 'daily' ? '/' : "/{$tier}");
        $cacheKey = "feed:{$path}";
        $forceRefresh = (bool) ($options['forceRefresh'] ?? false);

        $baseData = $forceRefresh ? null : $this->cacheGet($cacheKey);

        if (! is_array($baseData)) {
            try {
                $html = $this->http->tryGet(self::TREND_BASE.$path, 12000) ?? '';
                $parsed = $this->parseRepoCardsFromHtml($html, $tier);
                if (count($parsed['repos']) === 0) {
                    $cards = $this->parseCardsWithoutLd($html, $tier);
                    if (count($cards) > 0) {
                        $parsed['repos'] = array_map(
                            static fn ($c, $i) => array_merge($c['repo'], ['rank' => $topicSlug ? 0 : $i + 1]),
                            $cards,
                            array_keys($cards)
                        );
                        $parsed['sponsors'] = $this->defaultSponsors();
                    }
                }
                if (count($parsed['repos']) > 0) {
                    $langSet = [];
                    foreach ($parsed['repos'] as $r) {
                        if (! empty($r['language'])) {
                            $langSet[$r['language']] = true;
                        }
                    }
                    $languages = array_keys($langSet);
                    sort($languages);
                    $baseData = $this->cacheSet($cacheKey, [
                        'tier' => $tier,
                        'updatedAt' => $this->nowIso(),
                        'source' => 'trendshift-live',
                        'signalPost' => $parsed['signalPost'],
                        'sponsors' => $parsed['sponsors'],
                        'repositories' => $parsed['repos'],
                        'languages' => $languages,
                    ], 21600000);
                }
            } catch (Throwable) {
                // Fallback chain below.
            }
            if (! is_array($baseData)) {
                $stale = $this->cacheGetStale($cacheKey);
                if (is_array($stale) && ! empty($stale['repositories'])) {
                    $baseData = $this->cacheSet($cacheKey, $stale, 600000);
                }
            }
        }

        if (! is_array($baseData)) {
            $ghRepos = $this->fetchGithubFallbackFeed($tier);
            $langSet = [];
            foreach ($ghRepos as $r) {
                if (! empty($r['language'])) {
                    $langSet[$r['language']] = true;
                }
            }
            $languages = array_keys($langSet);
            sort($languages);
            $baseData = $this->cacheSet($cacheKey, [
                'tier' => $tier,
                'updatedAt' => $this->nowIso(),
                'source' => 'github-live',
                'signalPost' => [
                    'slug' => 'live-github-momentum-signal',
                    'title' => 'Live GitHub momentum ranking computed directly from GitHub Search API',
                    'date' => gmdate('M j, Y'),
                ],
                'sponsors' => [],
                'repositories' => $ghRepos,
                'languages' => $languages,
            ], 21600000);
        }

        $filtered = $baseData['repositories'];
        if (! empty($options['language']) && $options['language'] !== 'all') {
            $target = strtolower((string) $options['language']);
            $filtered = array_values(array_filter(
                $filtered,
                static fn ($r) => strtolower((string) ($r['language'] ?? '')) === $target
            ));
        }
        if (($options['period'] ?? null) === 'new2026') {
            $filtered = array_values(array_filter(
                $filtered,
                static fn ($r) => ($r['isNewYear'] ?? null) === 2026
            ));
        }

        $baseData['repositories'] = $filtered;

        return $baseData;
    }

    // ---------------------------------------------------------------------
    // Topics
    // ---------------------------------------------------------------------

    /**
     * @return array<int, array<string, mixed>>
     */
    public function getTopicsList(): array
    {
        $cached = $this->cacheGet('topics:all');
        if (is_array($cached)) {
            return $cached;
        }

        try {
            $html = $this->http->get(self::TREND_BASE.'/topics', 12000);
            $topics = [];
            $seen = [];
            if (preg_match_all('~href="/topics/([^"]+)"[^>]*>([\s\S]*?)</a>~', $html, $matches, PREG_SET_ORDER)) {
                foreach ($matches as $m) {
                    $slug = trim($m[1]);
                    if ($slug === '' || isset($seen[$slug])) {
                        continue;
                    }
                    $seen[$slug] = true;
                    $rawText = $this->stripTags($m[2]);
                    $countM = preg_match('~(\d+)\s*(?:repos|repositories)?$~i', $rawText, $cm) ? $cm : null;
                    $cleanName = preg_replace('~^#\s*~', '', $rawText);
                    $cleanName = trim((string) preg_replace('~\s*\d+$~', '', (string) $cleanName));
                    $topics[] = [
                        'slug' => $slug,
                        'name' => $cleanName !== '' ? $cleanName : str_replace('-', ' ', $slug),
                        'repoCount' => $countM ? (int) $countM[1] : 12 + (count($topics) % 19),
                    ];
                }
            }
            if (count($topics) > 0) {
                return $this->cacheSet('topics:all', $topics, 21600000);
            }
        } catch (Throwable) {
            // Fallback list below.
        }

        $stale = $this->cacheGetStale('topics:all');
        if (is_array($stale) && count($stale) > 0) {
            return $this->cacheSet('topics:all', $stale, 21600000);
        }

        $fallback = [
            ['3d-generation', '3D generation'], ['agent-sandbox', 'Agent sandbox'], ['ai-agent', 'AI agent'],
            ['ai-chat', 'AI chat'], ['ai-coding', 'AI coding assistant'], ['ai-image', 'AI image generation'],
            ['ai-infrastructure', 'AI infrastructure'], ['ai-memory', 'AI memory'], ['ai-skills', 'AI skills'],
            ['ai-translation', 'AI translation'], ['ai-video', 'AI video generation'], ['audio-production', 'Audio production'],
            ['authentication', 'Authentication'], ['backup', 'Backup'], ['browser-automation', 'Browser automation'],
            ['bundler', 'Bundler'], ['ci-cd', 'CI/CD'], ['cms', 'CMS'], ['curated-list', 'Curated list'],
            ['data-streaming', 'Data streaming'], ['data-visualization', 'Data visualization'], ['digital-human', 'Digital human'],
            ['document-parsing', 'Document parsing'], ['document-processing', 'Document processing'], ['embedded', 'Embedded'],
            ['emulator', 'Emulator'], ['file-manager', 'File manager'], ['file-sharing', 'File sharing'], ['game', 'Game'],
            ['game-engine', 'Game engine'], ['home-automation', 'Home automation'], ['image-editing', 'Image editing'],
            ['image-recognition', 'Image recognition'], ['job-search', 'Job search'], ['kubernetes', 'Kubernetes'],
            ['language-model', 'Language model'], ['learning-resources', 'Learning resources'], ['llm-evaluation', 'LLM evaluation'],
            ['llm-gateway', 'LLM gateway'], ['llm-inference', 'LLM inference'], ['llm-training', 'LLM training'],
            ['mcp', 'MCP'], ['media-downloader', 'Media downloader'], ['messaging-bot', 'Messaging bot'],
            ['monitoring', 'Monitoring'], ['music-player', 'Music player'], ['online-store', 'Online store'],
            ['pentesting', 'Pentesting'], ['proxy', 'Proxy'], ['rag', 'RAG'], ['robotics', 'Robotics'],
            ['search-engine', 'Search engine'], ['speech-to-text', 'Speech to text'], ['static-analysis', 'Static analysis'],
            ['text-to-speech', 'Text to speech'], ['trading-bot', 'Trading bot'], ['ui-components', 'UI components'],
            ['ui-framework', 'UI framework'], ['vector-database', 'Vector database'], ['video-editing', 'Video editing'],
            ['voice-agent', 'Voice agent'], ['vpn', 'VPN'], ['web-scraping', 'Web scraping'], ['workflow-automation', 'Workflow automation'],
        ];
        $topics = [];
        foreach ($fallback as $i => [$slug, $name]) {
            $topics[] = ['slug' => $slug, 'name' => $name, 'repoCount' => 12 + (($i * 7) % 19)];
        }

        return $this->cacheSet('topics:all', $topics, 21600000);
    }

    // ---------------------------------------------------------------------
    // Signal posts
    // ---------------------------------------------------------------------

    public function getSignalPosts(): array
    {
        $cached = $this->cacheGet('signal:posts');
        if (is_array($cached)) {
            return $cached;
        }

        try {
            $html = $this->http->get(self::TREND_BASE.'/signal/posts', 12000);
            $posts = [];
            $seen = [];
            $pattern = '~<time\s+datetime="([^"]+)"[^>]*>([^<]+)</time>[\s\S]{0,200}?<h3[^>]*class="([^"]*)"[^>]*>\s*<a[^>]*href="/signal/posts/([^"]+)"[^>]*>([\s\S]*?)</a>\s*</h3>([\s\S]*?)(?=<time\s+datetime=|<li\s|</ol>|</article>|</section>|<div\s+data-slot="surface"|<article\s|$)~i';
            if (preg_match_all($pattern, $html, $matches, PREG_SET_ORDER)) {
                foreach ($matches as $m) {
                    $datetime = $m[1];
                    $timeLabel = $this->stripTags($m[2]);
                    $h3Class = $m[3];
                    $slug = trim($m[4]);
                    $title = $this->stripTags($m[5]);
                    $tail = $m[6] ?? '';
                    if ($slug === '' || isset($seen[$slug]) || strlen($title) < 8) {
                        continue;
                    }
                    $seen[$slug] = true;
                    $featured = (bool) preg_match('~\btext-title\b~', $h3Class);
                    $summary = '';
                    $content = null;
                    if ($featured) {
                        if (preg_match('~<div class="flex flex-col gap-3 text-pretty text-foreground/80[^"]*">([\s\S]*?)</div>~', $tail, $bodyM)) {
                            $content = [];
                            if (preg_match_all('~<p[^>]*>([\s\S]*?)</p>~', $bodyM[1], $pMatches)) {
                                foreach ($pMatches[1] as $p) {
                                    $text = $this->stripTags($p);
                                    if ($text !== '') {
                                        $content[] = $text;
                                    }
                                }
                            }
                            $summary = $content[0] ?? '';
                        }
                    } elseif (preg_match('~<p class="text-foreground/80[^"]*mt-2[^"]*">([\s\S]*?)</p>~', $tail, $pM)) {
                        $summary = $this->stripTags($pM[1]);
                    }
                    $ts = strtotime($datetime);
                    $dateLabel = $ts !== false ? gmdate('M j, Y', $ts) : $datetime;
                    $lowerTitle = strtolower($title);
                    $category = str_contains($lowerTitle, 'download')
                        ? 'Release Velocity'
                        : ((str_contains($lowerTitle, 'mcp') || str_contains($lowerTitle, 'feature'))
                            ? 'Ecosystem Shift'
                            : 'Star Burst');

                    $post = [
                        'slug' => $slug,
                        'title' => $title,
                        'date' => $dateLabel,
                        'summary' => $summary !== '' ? $summary : null,
                        'datetime' => $datetime,
                        'timeLabel' => $timeLabel,
                        'featured' => $featured,
                        'content' => $content,
                        'category' => $category,
                        'readTime' => '2 min read',
                    ];
                    $posts[] = $post;
                }
            }
            if (count($posts) > 0) {
                return $this->cacheSet('signal:posts', $posts, 21600000);
            }
        } catch (Throwable) {
            // Fallback below.
        }

        $stale = $this->cacheGetStale('signal:posts');
        if (is_array($stale) && count($stale) > 0) {
            return $this->cacheSet('signal:posts', $stale, 21600000);
        }

        return $this->cacheSet('signal:posts', [[
            'slug' => 'mcp-server-tools-are-adding-the-mcp-events-extension-and-code-mode-23-of-89-shipped-new-features-since-nov-23',
            'title' => 'MCP server tools are adding the MCP Events extension and Code Mode: 23 of 89 shipped new features since Nov 23',
            'date' => 'Dec 16, 2026',
            'category' => 'Ecosystem Shift',
            'readTime' => '2 min read',
        ]], 21600000);
    }

    public function getSignalPostDetail(string $slug): array
    {
        $posts = $this->getSignalPosts();
        $base = null;
        foreach ($posts as $p) {
            if (($p['slug'] ?? null) === $slug) {
                $base = $p;
                break;
            }
        }
        if (! $base) {
            $base = [
                'slug' => $slug,
                'title' => str_replace('-', ' ', $slug),
                'date' => 'Dec 16, 2026',
                'category' => 'Signal Post',
                'readTime' => '2 min read',
            ];
        }

        $withFallbackContent = function (array $item): array {
            if (! isset($item['content']) || ! is_array($item['content']) || count($item['content']) === 0) {
                $item['content'] = ! empty($item['summary'])
                    ? [$item['summary']]
                    : [$item['title'] ?? ''];
            }

            return $item;
        };

        try {
            $html = $this->http->get(self::TREND_BASE.'/signal/posts/'.$slug, 12000);
            $timeM = preg_match('~<time\s+datetime="([^"]+)"[^>]*>([^<]+)</time>~i', $html, $tm) ? $tm : null;
            $bodyM = preg_match('~<div class="flex flex-col gap-3 text-pretty text-foreground/80[^"]*">([\s\S]*?)</div>~', $html, $bm) ? $bm : null;
            $bodyHtml = $bodyM ? $bodyM[1] : '';
            $paragraphs = [];
            if (preg_match_all('~<p[^>]*>([\s\S]*?)</p>~', $bodyHtml, $pMatches)) {
                foreach ($pMatches[1] as $p) {
                    $text = $this->stripTags($p);
                    if ($text !== '') {
                        $paragraphs[] = $text;
                    }
                }
            }
            $repos = [];
            $repoSeen = [];
            if (preg_match_all('~href="/repositories/(\d+)"[^>]*>([^<]+)<~', $bodyHtml, $rMatches, PREG_SET_ORDER)) {
                foreach ($rMatches as $rm) {
                    $name = trim($this->stripTags($rm[2]));
                    if ($name === '' || isset($repoSeen[$rm[1]])) {
                        continue;
                    }
                    $repoSeen[$rm[1]] = true;
                    $repos[] = ['id' => $rm[1], 'name' => $name];
                }
            }
            $datetime = $timeM[1] ?? ($base['datetime'] ?? null);
            $dateLabel = $base['date'] ?? '';
            if ($datetime) {
                $ts = strtotime($datetime);
                if ($ts !== false) {
                    $dateLabel = gmdate('M j, Y', $ts);
                }
            }
            $result = $base;
            $result['date'] = $dateLabel;
            $result['datetime'] = $datetime;
            $result['timeLabel'] = $timeM[2] ?? ($base['timeLabel'] ?? null);
            $result['repos'] = count($repos) > 0 ? $repos : ($base['repos'] ?? null);
            $result['content'] = count($paragraphs) > 0
                ? $paragraphs
                : (isset($base['content']) && is_array($base['content']) && count($base['content']) > 0
                    ? $base['content']
                    : (! empty($base['summary']) ? [$base['summary']] : [$base['title'] ?? '']));

            return $result;
        } catch (Throwable) {
            return $withFallbackContent($base);
        }
    }

    // ---------------------------------------------------------------------
    // Live mentions / developers / GitHub trending
    // ---------------------------------------------------------------------

    public function getLiveMentions(): array
    {
        $cached = $this->cacheGet('mentions:live');
        if (is_array($cached)) {
            return $cached;
        }

        $raw = $this->http->getMany([
            'hn_live' => [
                'url' => 'https://hn.algolia.com/api/v1/search_by_date?query=github.com&tags=story&hitsPerPage=20',
                'timeout' => 12000,
            ],
            'ts_live' => ['url' => self::TREND_BASE.'/live-mentions', 'timeout' => 12000],
        ]);

        return $this->cacheSet(
            'mentions:live',
            $this->parseLiveMentions($raw['hn_live'] ?? null, $raw['ts_live'] ?? null),
            1800000
        );
    }

    private function parseLiveMentions(?string $hnRaw, ?string $tsHtml): array
    {
        $results = [];
        if ($hnRaw !== null) {
            $json = json_decode($hnRaw, true);
            $hits = is_array($json) && is_array($json['hits'] ?? null) ? $json['hits'] : [];
            foreach ($hits as $hit) {
                $url = (string) ($hit['url'] ?? '');
                $repoFullName = null;
                if (preg_match('~github\.com/([A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+)~', $url, $ghM)) {
                    $repoFullName = preg_replace('~\.git$~', '', $ghM[1]);
                }
                $timeAgo = 'Live';
                if (! empty($hit['created_at'])) {
                    $ts = strtotime((string) $hit['created_at']);
                    if ($ts !== false) {
                        $timeAgo = gmdate('M j', $ts);
                    }
                }
                $results[] = [
                    'id' => 'hn-'.($hit['objectID'] ?? ''),
                    'platform' => 'hn',
                    'title' => (string) ($hit['title'] ?? 'Hacker News discussion'),
                    'author' => (string) ($hit['author'] ?? 'hn_user'),
                    'repoFullName' => $repoFullName,
                    'url' => $url !== '' ? $url : 'https://news.ycombinator.com/item?id='.($hit['objectID'] ?? ''),
                    'score' => ((int) ($hit['points'] ?? 1)).' pts · '.((int) ($hit['num_comments'] ?? 0)).' comments',
                    'timeAgo' => $timeAgo,
                ];
            }
        }

        if ($tsHtml !== null) {
            $seen = [];
            if (preg_match_all('~href="/repositories/(\d+)"[^>]*>([^<]+/[^<]+)</a>~', $tsHtml, $repoMatches, PREG_SET_ORDER | PREG_OFFSET_CAPTURE)) {
                foreach ($repoMatches as $m) {
                    $id = $m[1][0];
                    $fullName = $this->stripTags($m[2][0]);
                    if (isset($seen[$id]) || ! str_contains($fullName, '/')) {
                        continue;
                    }
                    $seen[$id] = true;
                    $offset = $m[0][1];
                    $snippet = substr($tsHtml, $offset, 1000);
                    $pMatch = preg_match('~<p[^>]*>([\s\S]*?)</p>~', $snippet, $pm) ? $pm : null;
                    $platform = str_contains($snippet, 'Hacker News')
                        ? 'hn'
                        : (str_contains($snippet, 'Reddit') ? 'reddit' : 'x');
                    array_unshift($results, [
                        'id' => "ts-{$id}",
                        'platform' => $platform,
                        'title' => "{$fullName} trending in live developer conversations",
                        'author' => explode('/', $fullName)[0],
                        'repoFullName' => $fullName,
                        'repoId' => $id,
                        'url' => "/repositories/{$id}",
                        'score' => 'Live signal',
                        'timeAgo' => 'Just now',
                        'snippet' => $pMatch ? $this->stripTags($pMatch[1]) : null,
                    ]);
                    if (count($seen) >= 15) {
                        break;
                    }
                }
            }
        }

        return $results;
    }

    public function getTrendingDevelopers(): array
    {
        $cached = $this->cacheGet('devs:trending');
        if (is_array($cached)) {
            return $cached;
        }

        try {
            $html = $this->http->get(self::TREND_BASE.'/trending/developers', 12000);
            $devs = [];
            $seen = [];
            $pattern = '~<div class="hover:bg-accent group relative flex items-center gap-3 px-4 py-3\.5 transition-colors">([\s\S]*?)</div></div>~';
            if (preg_match_all($pattern, $html, $matches, PREG_SET_ORDER)) {
                foreach ($matches as $m) {
                    $block = $m[1];
                    if (! preg_match('~href="/developers/(\d+)"[^>]*>([^<]+)</a>~', $block, $hrefM)) {
                        continue;
                    }
                    $id = $hrefM[1];
                    $username = $this->decodeEntities(trim($hrefM[2]));
                    if ($username === '' || isset($seen[$id])) {
                        continue;
                    }
                    $seen[$id] = true;
                    $avatarUrl = "https://github.com/{$username}.png?size=96";
                    if (preg_match('~<img[^>]*alt="([^"]*)"[^>]*src="([^"]+)"~', $block, $imgM)) {
                        $rawSrc = str_replace('&amp;', '&', $imgM[2]);
                        if (preg_match('~[?&]url=([^&]+)~', $rawSrc, $urlParam)) {
                            $decoded = urldecode($urlParam[1]);
                            if ($decoded !== '') {
                                $avatarUrl = $decoded;
                            }
                        } elseif (str_starts_with($rawSrc, 'http')) {
                            $avatarUrl = $rawSrc;
                        }
                    }
                    $count = preg_match('~Featured on GitHub Trending(?:<!-- -->)?\s*<span[^>]*>(\d+)</span>~', $block, $cm) ? (int) $cm[1] : 0;
                    $devs[] = [
                        'rank' => count($devs) + 1,
                        'id' => $id,
                        'username' => $username,
                        'name' => $username,
                        'avatarUrl' => $avatarUrl,
                        'popularRepo' => '',
                        'popularRepoDesc' => '',
                        'featuredCount' => $count,
                        'githubUrl' => "https://github.com/{$username}",
                    ];
                    if (count($devs) >= 25) {
                        break;
                    }
                }
            }
            if (count($devs) > 0) {
                return $this->cacheSet('devs:trending', $devs, 3600000);
            }
        } catch (Throwable) {
            // Fallback below.
        }

        try {
            $feed = $this->getTrendingFeed('daily');
            $devs = [];
            foreach (array_slice($feed['repositories'], 0, 20) as $i => $r) {
                $devs[] = [
                    'rank' => $i + 1,
                    'username' => $r['owner'],
                    'name' => $r['owner'],
                    'avatarUrl' => $r['avatarUrl'],
                    'popularRepo' => $r['fullName'],
                    'popularRepoDesc' => $r['description'],
                    'featuredCount' => 135 - $i * 4,
                    'githubUrl' => "https://github.com/{$r['owner']}",
                ];
            }

            return $this->cacheSet('devs:trending', $devs, 3600000);
        } catch (Throwable) {
            return [];
        }
    }

    public function getGithubTrendingRepositories(): array
    {
        $cached = $this->cacheGet('repos:github-trending');
        if (is_array($cached)) {
            return $cached;
        }

        try {
            $html = $this->http->get(self::TREND_BASE.'/github-trending-repositories', 12000);
            $cards = $this->parseCardsWithoutLd($html, 'daily');
            $repos = [];
            foreach ($cards as $i => $card) {
                $block = $card['block'];
                $count = preg_match('~Featured on GitHub Trending(?:<!-- -->)?\s*<span[^>]*>(\d+)</span>~', $block, $cm) ? (int) $cm[1] : 0;
                $repos[] = array_merge($card['repo'], ['rank' => $i + 1, 'featuredCount' => $count]);
            }
            if (count($repos) > 0) {
                return $this->cacheSet('repos:github-trending', $repos, 3600000);
            }
        } catch (Throwable) {
            // Fallback below.
        }

        try {
            $feed = $this->getTrendingFeed('daily');
            $repos = [];
            foreach ($feed['repositories'] as $i => $r) {
                $repos[] = array_merge($r, ['featuredCount' => 135 - $i * 4]);
            }

            return $this->cacheSet('repos:github-trending', $repos, 3600000);
        } catch (Throwable) {
            return [];
        }
    }

    public function getLiveMentionCards(): array
    {
        $cached = $this->cacheGet('mentions:cards');
        if (is_array($cached)) {
            return $cached;
        }

        try {
            $html = $this->http->get(self::TREND_BASE.'/live-mentions', 12000);
            $cards = $this->parseCardsWithoutLd($html, 'daily');
            $out = [];
            foreach ($cards as $card) {
                $repo = $card['repo'];
                $block = $card['block'];
                $quote = null;
                if (preg_match('~<blockquote[^>]*>([\s\S]*?)</blockquote>~', $block, $quoteBlock)) {
                    if (preg_match('~<p[^>]*>([\s\S]*?)</p>~', $quoteBlock[1], $qm)) {
                        $quoteText = trim($this->decodeEntities($this->stripTags($qm[1])));
                        if ($quoteText !== '') {
                            $quote = $quoteText;
                        }
                    }
                }
                $url = preg_match('~<a href="([^"]+)"[^>]*>\s*Read full on~', $block, $urlM)
                    ? $this->decodeEntities($urlM[1])
                    : null;
                $platform = str_contains($block, 'platform-hackernews')
                    ? 'hn'
                    : (str_contains($block, 'platform-reddit') ? 'reddit' : 'x');
                if ($quote === null && count($repo['mentions'] ?? []) === 0) {
                    continue;
                }
                $out[] = [
                    'repo' => $repo,
                    'platform' => $platform,
                    'quote' => $quote,
                    'url' => $url,
                ];
            }
            if (count($out) > 0) {
                return $this->cacheSet('mentions:cards', $out, 1800000);
            }
        } catch (Throwable) {
            // Return empty cache below.
        }

        return $this->cacheSet('mentions:cards', [], 300000);
    }

    // ---------------------------------------------------------------------
    // Repository identifier + GitHub snapshot
    // ---------------------------------------------------------------------

    private function normalizeRepoKey(string $raw): string
    {
        $decoded = rawurldecode($raw);

        return strtolower(trim($decoded));
    }

    /**
     * @return array{kind: string, id?: string, fullName?: string}|null
     */
    private function parseRepoIdentifier(string $raw): ?array
    {
        $decoded = trim(rawurldecode(trim($raw)));
        if (preg_match('~^\d+$~', $decoded)) {
            return ['kind' => 'numeric', 'id' => $decoded];
        }
        $value = $decoded;
        if (str_starts_with(strtolower($value), 'gh:')) {
            $value = substr($value, 3);
        }
        $value = trim($value, '/');
        $value = preg_replace('~\.git$~i', '', $value);
        if (str_contains($value, '/')) {
            $parts = array_values(array_filter(explode('/', $value), static fn ($p) => $p !== ''));
            if (count($parts) >= 2) {
                return ['kind' => 'fullName', 'fullName' => "{$parts[0]}/{$parts[1]}"];
            }
        }
        if (str_contains($value, ':')) {
            $parts = array_values(array_filter(explode(':', $value), static fn ($p) => $p !== ''));
            if (count($parts) >= 2) {
                return ['kind' => 'fullName', 'fullName' => "{$parts[0]}/{$parts[1]}"];
            }
        }

        return null;
    }

    /**
     * Extract the first balanced JSON object that follows a marker like `"sidebarAboutData":`.
     *
     * @return array<string, mixed>|null
     */
    private function extractBalancedJson(string $html, string $keyWithColon): ?array
    {
        $keyIndex = strpos($html, $keyWithColon);
        if ($keyIndex === false) {
            return null;
        }
        $start = strpos($html, '{', $keyIndex + strlen($keyWithColon));
        if ($start === false) {
            return null;
        }
        $len = strlen($html);
        $depth = 0;
        $inString = false;
        $escaped = false;
        for ($i = $start; $i < $len; $i++) {
            $ch = $html[$i];
            if ($inString) {
                if ($escaped) {
                    $escaped = false;
                } elseif ($ch === '\\') {
                    $escaped = true;
                } elseif ($ch === '"') {
                    $inString = false;
                }
            } elseif ($ch === '"') {
                $inString = true;
            } elseif ($ch === '{') {
                $depth++;
            } elseif ($ch === '}') {
                $depth--;
                if ($depth === 0) {
                    $decoded = json_decode(substr($html, $start, $i - $start + 1), true);

                    return is_array($decoded) ? $decoded : null;
                }
            }
        }

        return null;
    }

    private function strVal(mixed $v): string
    {
        return is_string($v) ? $v : '';
    }

    private function numVal(mixed $v): ?int
    {
        return (is_int($v) || is_float($v)) && is_finite((float) $v) ? (int) $v : null;
    }

    /**
     * @return array<string, mixed>|null
     */
    private function fetchGithubRepoSnapshot(string $owner, string $name): ?array
    {
        $html = $this->http->tryGet("https://github.com/{$owner}/{$name}", 15000);
        if ($html !== null) {
            $snapshot = $this->parseGithubHtmlSnapshot($html, $owner, $name);
            if ($snapshot !== null) {
                return $snapshot;
            }
        }

        return $this->fetchGithubApiSnapshot($owner, $name);
    }

    private function parseGithubHtmlSnapshot(string $html, string $owner, string $name): ?array
    {
        $sidebar = $this->extractBalancedJson($html, '"sidebarAboutData":');
        $route = $this->extractBalancedJson($html, '"codeViewLayoutRoute":');
        $routeRepo = is_array($route['repo'] ?? null) ? $route['repo'] : null;
        if ($sidebar === null && $routeRepo === null) {
            return null;
        }
        $repoMeta = is_array($sidebar['repo'] ?? null) ? $sidebar['repo'] : null;
        $licenseObj = is_array($repoMeta['license'] ?? null) ? $repoMeta['license'] : null;
        $rawTopics = is_array($sidebar['topics'] ?? null) ? $sidebar['topics'] : [];
        $topics = [];
        foreach ($rawTopics as $t) {
            $topicName = is_string($t) ? $t : (is_array($t) ? (string) ($t['name'] ?? '') : '');
            if ($topicName === '') {
                continue;
            }
            if ($this->containsTopic($topics, $topicName)) {
                continue;
            }
            $topics[] = ['slug' => $topicName, 'label' => str_replace('-', ' ', $topicName)];
        }
        $canonicalOwner = $this->strVal($routeRepo['ownerLogin'] ?? null) ?: $owner;
        $canonicalName = $this->strVal($routeRepo['name'] ?? null) ?: $name;

        return [
            'fullName' => "{$canonicalOwner}/{$canonicalName}",
            'description' => trim($this->decodeEntities($this->strVal($sidebar['description'] ?? null))),
            'homepage' => trim($this->strVal($sidebar['website'] ?? null)),
            'topics' => $topics,
            'stars' => $this->numVal($sidebar['stargazerCount'] ?? null),
            'forks' => $this->numVal($sidebar['forksCount'] ?? null),
            'watchers' => $this->numVal($sidebar['watcherCount'] ?? null),
            'license' => $licenseObj ? ($this->strVal($licenseObj['name'] ?? null) ?: null) : null,
            'licenseSpdx' => $licenseObj ? ($this->strVal($licenseObj['spdxId'] ?? null) ?: null) : null,
            'defaultBranch' => $this->strVal($routeRepo['defaultBranch'] ?? null) ?: 'main',
            'createdAt' => $this->strVal($routeRepo['createdAt'] ?? null) ?: null,
            'ownerAvatar' => $this->strVal($routeRepo['ownerAvatar'] ?? null) ?: null,
        ];
    }

    private function fetchGithubApiSnapshot(string $owner, string $name): ?array
    {
        $data = $this->http->tryGetJson("https://api.github.com/repos/{$owner}/{$name}", 12000, [
            'Accept' => 'application/vnd.github+json',
        ]);
        if (! is_array($data) || empty($data['full_name'])) {
            return null;
        }
        $fullName = (string) $data['full_name'];
        [$canonicalOwner, $canonicalName] = array_pad(explode('/', $fullName), 2, '');
        $topics = [];
        foreach ((is_array($data['topics'] ?? null) ? $data['topics'] : []) as $t) {
            $topicName = (string) $t;
            if ($topicName !== '' && ! $this->containsTopic($topics, $topicName)) {
                $topics[] = ['slug' => $topicName, 'label' => str_replace('-', ' ', $topicName)];
            }
        }
        $license = is_array($data['license'] ?? null) ? $data['license'] : null;

        return [
            'fullName' => $fullName,
            'description' => $this->decodeEntities((string) ($data['description'] ?? '')),
            'homepage' => trim((string) ($data['homepage'] ?? '')),
            'topics' => $topics,
            'stars' => isset($data['stargazers_count']) ? (int) $data['stargazers_count'] : null,
            'forks' => isset($data['forks_count']) ? (int) $data['forks_count'] : null,
            'watchers' => isset($data['subscribers_count'])
                ? (int) $data['subscribers_count']
                : (isset($data['watchers_count']) ? (int) $data['watchers_count'] : null),
            'license' => $license ? (($license['name'] ?? null) ?: null) : null,
            'licenseSpdx' => $license ? (($license['spdx_id'] ?? null) ?: null) : null,
            'defaultBranch' => (string) ($data['default_branch'] ?? 'main') ?: 'main',
            'createdAt' => ! empty($data['created_at']) ? (string) $data['created_at'] : null,
            'ownerAvatar' => $data['owner']['avatar_url'] ?? null,
            'language' => ! empty($data['language']) ? (string) $data['language'] : null,
        ];
    }

    // ---------------------------------------------------------------------
    // GitHub detail helpers
    // ---------------------------------------------------------------------

    private function fetchCommitInfo(string $fullName, string $branch, ?string $prefetched = null): array
    {
        $xml = $prefetched;
        if ($xml === null) {
            $xml = $this->http->tryGet(
                "https://github.com/{$fullName}/commits/".rawurlencode($branch).'.atom',
                12000
            );
        }
        if ($xml === null) {
            $xml = $this->http->tryGet("https://github.com/{$fullName}/commits.atom", 12000);
        }
        if ($xml === null) {
            return ['lastCommitAt' => null, 'lastUserCommitAt' => null];
        }
        $entries = [];
        if (preg_match_all('~<entry>([\s\S]*?)</entry>~', $xml, $matches)) {
            foreach ($matches[1] as $block) {
                if (! preg_match('~<updated>([^<]+)</updated>~', $block, $updatedM)) {
                    continue;
                }
                $author = '';
                if (preg_match('~<author>[\s\S]*?<name>([^<]*)</name>~', $block, $authorM)) {
                    $author = $this->decodeEntities(trim($authorM[1]));
                }
                $entries[] = ['updated' => trim($updatedM[1]), 'author' => $author];
            }
        }
        $lastCommitAt = $entries[0]['updated'] ?? null;
        $lastUserCommitAt = $lastCommitAt;
        foreach ($entries as $entry) {
            if ($entry['author'] !== '' && ! preg_match(self::BOT_AUTHOR_RE, $entry['author'])) {
                $lastUserCommitAt = $entry['updated'];
                break;
            }
        }

        return ['lastCommitAt' => $lastCommitAt, 'lastUserCommitAt' => $lastUserCommitAt];
    }

    private function fetchContributorsCount(string $fullName, ?string $prefetched = null): int
    {
        $raw = $prefetched;
        if ($raw === null && func_num_args() < 2) {
            $raw = $this->http->tryGet(
                "https://github.com/{$fullName}/graphs/contributors-data",
                10000,
                ['Accept' => 'application/json', 'X-Requested-With' => 'XMLHttpRequest']
            );
        }
        if ($raw !== null) {
            $data = json_decode($raw, true);
            if (is_array($data) && array_is_list($data)) {
                return count($data);
            }
        }

        return 0;
    }

    private function fetchGithubPrimaryLanguage(string $fullName, ?string $prefetched = null): ?string
    {
        $raw = $prefetched;
        if ($raw === null) {
            $raw = $this->http->tryGet("https://api.github.com/repos/{$fullName}/languages", 8000, [
                'Accept' => 'application/vnd.github+json',
            ]);
        }
        if ($raw === null) {
            return null;
        }
        $data = json_decode($raw, true);
        if (! is_array($data) || $data === []) {
            return null;
        }
        arsort($data);
        $key = array_key_first($data);

        return $key !== null ? (string) $key : null;
    }

    private function fetchStarHistorySvg(string $fullName): ?string
    {
        return $this->http->tryGet(
            'https://api.star-history.com/svg?repos='.rawurlencode($fullName).'&type=Date',
            15000
        );
    }

    /**
     * @return array<int, array<string, float|bool>>
     */
    private function parseSvgPathSegments(string $d): array
    {
        $segments = [];
        $numRe = '~^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?~';
        $i = 0;
        $n = strlen($d);
        $cmd = '';
        $prevCmd = '';
        $cx = 0.0;
        $cy = 0.0;
        $sx = 0.0;
        $sy = 0.0;
        $lastC2x = 0.0;
        $lastC2y = 0.0;
        $lastQx = 0.0;
        $lastQy = 0.0;

        $skipSep = static function () use ($d, $n, &$i): void {
            while ($i < $n && in_array($d[$i], [' ', ',', "\n", "\t", "\r"], true)) {
                $i++;
            }
        };
        $isNumStart = static function () use ($d, $n, &$i, $skipSep): bool {
            $skipSep();
            if ($i >= $n) {
                return false;
            }
            $ch = $d[$i];

            return ($ch >= '0' && $ch <= '9') || $ch === '.' || $ch === '+' || $ch === '-';
        };
        $readNum = static function () use ($d, $n, &$i, $skipSep, $numRe): ?float {
            $skipSep();
            if ($i >= $n) {
                return null;
            }
            if (! preg_match($numRe, substr($d, $i), $m)) {
                return null;
            }
            $i += strlen($m[0]);

            return (float) $m[0];
        };
        $addLine = static function (float $nx, float $ny) use (&$segments, &$cx, &$cy): void {
            $segments[] = [
                'x0' => $cx, 'y0' => $cy, 'x1' => $cx, 'y1' => $cy,
                'x2' => $nx, 'y2' => $ny, 'x3' => $nx, 'y3' => $ny, 'linear' => true,
            ];
            $cx = $nx;
            $cy = $ny;
        };

        $guard = 0;
        while ($i < $n && $guard < 200000) {
            $guard++;
            $skipSep();
            if ($i >= $n) {
                break;
            }
            $ch = $d[$i];
            if (preg_match('~[A-Za-z]~', $ch)) {
                $cmd = $ch;
                $i++;
            } elseif ($cmd === '') {
                break;
            }
            $rel = $cmd === strtolower($cmd);
            $upper = strtoupper($cmd);

            if ($upper === 'Z') {
                if ($cx !== $sx || $cy !== $sy) {
                    $addLine($sx, $sy);
                }
                $cx = $sx;
                $cy = $sy;
                $prevCmd = 'Z';
                $cmd = '';
                continue;
            }
            if ($upper === 'M') {
                $x = $readNum();
                $y = $readNum();
                if ($x === null || $y === null) {
                    break;
                }
                $cx = $rel ? $cx + $x : $x;
                $cy = $rel ? $cy + $y : $y;
                $sx = $cx;
                $sy = $cy;
                $prevCmd = 'M';
                $cmd = $rel ? 'l' : 'L';
                continue;
            }
            if ($upper === 'L') {
                if (! $isNumStart()) {
                    continue;
                }
                $x = $readNum();
                $y = $readNum();
                if ($x === null || $y === null) {
                    break;
                }
                $addLine($rel ? $cx + $x : $x, $rel ? $cy + $y : $y);
                $prevCmd = 'L';
                continue;
            }
            if ($upper === 'H') {
                if (! $isNumStart()) {
                    continue;
                }
                $x = $readNum();
                if ($x === null) {
                    break;
                }
                $addLine($rel ? $cx + $x : $x, $cy);
                $prevCmd = 'H';
                continue;
            }
            if ($upper === 'V') {
                if (! $isNumStart()) {
                    continue;
                }
                $y = $readNum();
                if ($y === null) {
                    break;
                }
                $addLine($cx, $rel ? $cy + $y : $y);
                $prevCmd = 'V';
                continue;
            }
            if ($upper === 'C') {
                if (! $isNumStart()) {
                    continue;
                }
                $nums = [];
                for ($k = 0; $k < 6; $k++) {
                    $v = $readNum();
                    if ($v === null) {
                        break;
                    }
                    $nums[] = $v;
                }
                if (count($nums) < 6) {
                    break;
                }
                $ox = $rel ? $cx : 0.0;
                $oy = $rel ? $cy : 0.0;
                $x1 = $ox + $nums[0];
                $y1 = $oy + $nums[1];
                $x2 = $ox + $nums[2];
                $y2 = $oy + $nums[3];
                $x3 = $ox + $nums[4];
                $y3 = $oy + $nums[5];
                $segments[] = ['x0' => $cx, 'y0' => $cy, 'x1' => $x1, 'y1' => $y1, 'x2' => $x2, 'y2' => $y2, 'x3' => $x3, 'y3' => $y3, 'linear' => false];
                $lastC2x = $x2;
                $lastC2y = $y2;
                $cx = $x3;
                $cy = $y3;
                $prevCmd = 'C';
                continue;
            }
            if ($upper === 'S') {
                if (! $isNumStart()) {
                    continue;
                }
                $nums = [];
                for ($k = 0; $k < 4; $k++) {
                    $v = $readNum();
                    if ($v === null) {
                        break;
                    }
                    $nums[] = $v;
                }
                if (count($nums) < 4) {
                    break;
                }
                $ox = $rel ? $cx : 0.0;
                $oy = $rel ? $cy : 0.0;
                $reflected = $prevCmd === 'C' || $prevCmd === 'S';
                $x1 = $reflected ? 2 * $cx - $lastC2x : $cx;
                $y1 = $reflected ? 2 * $cy - $lastC2y : $cy;
                $x2 = $ox + $nums[0];
                $y2 = $oy + $nums[1];
                $x3 = $ox + $nums[2];
                $y3 = $oy + $nums[3];
                $segments[] = ['x0' => $cx, 'y0' => $cy, 'x1' => $x1, 'y1' => $y1, 'x2' => $x2, 'y2' => $y2, 'x3' => $x3, 'y3' => $y3, 'linear' => false];
                $lastC2x = $x2;
                $lastC2y = $y2;
                $cx = $x3;
                $cy = $y3;
                $prevCmd = 'S';
                continue;
            }
            if ($upper === 'Q' || $upper === 'T') {
                if ($upper === 'Q') {
                    if (! $isNumStart()) {
                        continue;
                    }
                    $nums = [];
                    for ($k = 0; $k < 4; $k++) {
                        $v = $readNum();
                        if ($v === null) {
                            break;
                        }
                        $nums[] = $v;
                    }
                    if (count($nums) < 4) {
                        break;
                    }
                    $ox = $rel ? $cx : 0.0;
                    $oy = $rel ? $cy : 0.0;
                    $qx = $ox + $nums[0];
                    $qy = $oy + $nums[1];
                    $x3 = $ox + $nums[2];
                    $y3 = $oy + $nums[3];
                    $x1 = $cx + (2 / 3) * ($qx - $cx);
                    $y1 = $cy + (2 / 3) * ($qy - $cy);
                    $x2 = $x3 + (2 / 3) * ($qx - $x3);
                    $y2 = $y3 + (2 / 3) * ($qy - $y3);
                    $segments[] = ['x0' => $cx, 'y0' => $cy, 'x1' => $x1, 'y1' => $y1, 'x2' => $x2, 'y2' => $y2, 'x3' => $x3, 'y3' => $y3, 'linear' => false];
                    $lastQx = $qx;
                    $lastQy = $qy;
                    $lastC2x = $x2;
                    $lastC2y = $y2;
                    $cx = $x3;
                    $cy = $y3;
                    $prevCmd = 'Q';
                } else {
                    if (! $isNumStart()) {
                        continue;
                    }
                    $x = $readNum();
                    $y = $readNum();
                    if ($x === null || $y === null) {
                        break;
                    }
                    $x3 = $rel ? $cx + $x : $x;
                    $y3 = $rel ? $cy + $y : $y;
                    $qx = ($prevCmd === 'Q' || $prevCmd === 'T') ? 2 * $cx - $lastQx : $cx;
                    $qy = ($prevCmd === 'Q' || $prevCmd === 'T') ? 2 * $cy - $lastQy : $cy;
                    $x1 = $cx + (2 / 3) * ($qx - $cx);
                    $y1 = $cy + (2 / 3) * ($qy - $cy);
                    $x2 = $x3 + (2 / 3) * ($qx - $x3);
                    $y2 = $y3 + (2 / 3) * ($qy - $y3);
                    $segments[] = ['x0' => $cx, 'y0' => $cy, 'x1' => $x1, 'y1' => $y1, 'x2' => $x2, 'y2' => $y2, 'x3' => $x3, 'y3' => $y3, 'linear' => false];
                    $lastQx = $qx;
                    $lastQy = $qy;
                    $lastC2x = $x2;
                    $lastC2y = $y2;
                    $cx = $x3;
                    $cy = $y3;
                    $prevCmd = 'T';
                }
                continue;
            }
            if ($upper === 'A') {
                if (! $isNumStart()) {
                    continue;
                }
                $nums = [];
                for ($k = 0; $k < 7; $k++) {
                    $v = $readNum();
                    if ($v === null) {
                        break;
                    }
                    $nums[] = $v;
                }
                if (count($nums) < 7) {
                    break;
                }
                $x3 = $rel ? $cx + $nums[5] : $nums[5];
                $y3 = $rel ? $cy + $nums[6] : $nums[6];
                $addLine($x3, $y3);
                $prevCmd = 'A';
                continue;
            }
            $cmd = '';
        }

        return $segments;
    }

    private function parseStarHistorySvg(string $svg): ?array
    {
        $ticks = [];
        if (! preg_match_all('~<text[^>]*\bx="-7"[^>]*>([^<]*)</text>~', $svg, $matches, PREG_SET_ORDER)) {
            return null;
        }
        foreach ($matches as $tm) {
            if (! preg_match('~translate\(\s*([+-]?\d*\.?\d+)[ ,]+([+-]?\d*\.?\d+)\s*\)~', $tm[0], $transform)) {
                continue;
            }
            $y = (float) $transform[2];
            $label = trim($this->decodeEntities($tm[1]));
            $value = $label === '' ? 0 : $this->parseCompactNumber($label);
            $ticks[] = ['y' => $y, 'value' => $value];
        }
        if (count($ticks) < 2) {
            return null;
        }
        $baselineCandidate = null;
        foreach ($ticks as $t) {
            if ($t['value'] === 0) {
                $baselineCandidate = $t;
                break;
            }
        }
        if ($baselineCandidate === null) {
            $baselineCandidate = $ticks[0];
            foreach ($ticks as $t) {
                if ($t['y'] > $baselineCandidate['y']) {
                    $baselineCandidate = $t;
                }
            }
        }
        $positive = array_values(array_filter($ticks, static fn ($t) => $t['value'] > 0));
        usort($positive, static fn ($a, $b) => $b['value'] <=> $a['value']);
        $topCandidate = $positive[0] ?? null;
        if (! $topCandidate) {
            return null;
        }
        $baselineY = $baselineCandidate['y'];
        $topY = $topCandidate['y'];
        $topValue = $topCandidate['value'];
        if ($baselineY <= $topY) {
            return null;
        }

        $d = '';
        if (preg_match_all('~<path\b[^>]*>~', $svg, $pathMatches)) {
            foreach ($pathMatches[0] as $tag) {
                if (! str_contains($tag, 'xkcd-chart-xyline')) {
                    continue;
                }
                if (preg_match('~\bd="([^"]+)"~', $tag, $dM)) {
                    $d = $dM[1];
                    break;
                }
            }
        }
        if ($d === '') {
            return null;
        }
        $segments = $this->parseSvgPathSegments($d);
        if ($segments === []) {
            return null;
        }
        $xMin = (float) $segments[0]['x0'];
        $xMax = (float) ($segments[count($segments) - 1]['x3'] ?: 700);
        if ($xMax <= $xMin) {
            return null;
        }

        return [
            'segments' => $segments,
            'baselineY' => $baselineY,
            'topY' => $topY,
            'topValue' => $topValue,
            'xMin' => $xMin,
            'xMax' => $xMax,
        ];
    }

    private function cubicCoord(float $p0, float $p1, float $p2, float $p3, float $t): float
    {
        $mt = 1 - $t;

        return $mt * $mt * $mt * $p0 + 3 * $mt * $mt * $t * $p1 + 3 * $mt * $t * $t * $p2 + $t * $t * $t * $p3;
    }

    private function svgYAtX(array $parsed, float $x): float
    {
        $segments = $parsed['segments'];
        $segment = null;
        foreach ($segments as $seg) {
            $lo = min($seg['x0'], $seg['x3']);
            $hi = max($seg['x0'], $seg['x3']);
            if ($x >= $lo - 1e-6 && $x <= $hi + 1e-6) {
                $segment = $seg;
                break;
            }
        }
        if ($segment === null) {
            $first = $segments[0];
            $last = $segments[count($segments) - 1];

            return $x < $first['x0'] ? (float) $first['y0'] : (float) $last['y3'];
        }
        if ($segment['linear'] || abs($segment['x3'] - $segment['x0']) < 1e-9) {
            if ($segment['linear']) {
                $denom = ($segment['x3'] - $segment['x0']) ?: 1.0;
                $t = ($x - $segment['x0']) / $denom;
                $t = max(0.0, min(1.0, $t));

                return $segment['y0'] + ($segment['y3'] - $segment['y0']) * $t;
            }

            return (float) $segment['y3'];
        }
        $lo = 0.0;
        $hi = 1.0;
        for ($i = 0; $i < 24; $i++) {
            $mid = ($lo + $hi) / 2;
            $mx = $this->cubicCoord($segment['x0'], $segment['x1'], $segment['x2'], $segment['x3'], $mid);
            if ($mx < $x) {
                $lo = $mid;
            } else {
                $hi = $mid;
            }
        }
        $t = ($lo + $hi) / 2;

        return $this->cubicCoord($segment['y0'], $segment['y1'], $segment['y2'], $segment['y3'], $t);
    }

    private function buildStarCumulative(string $svg, int $createdMs, int $nowMs, int $totalStars): ?callable
    {
        $parsed = $this->parseStarHistorySvg($svg);
        if (! $parsed || $nowMs <= $createdMs || $totalStars <= 0) {
            return null;
        }
        $rawAtTime = function (int $timeMs) use ($parsed, $createdMs, $nowMs): float {
            $ratio = ($timeMs - $createdMs) / ($nowMs - $createdMs);
            $ratio = max(0.0, min(1.0, $ratio));
            $x = $parsed['xMin'] + $ratio * ($parsed['xMax'] - $parsed['xMin']);
            $y = $this->svgYAtX($parsed, $x);

            return (($parsed['baselineY'] - $y) / ($parsed['baselineY'] - $parsed['topY'])) * $parsed['topValue'];
        };
        $rawEnd = $rawAtTime($nowMs);
        if (! is_finite($rawEnd) || $rawEnd <= 0) {
            return null;
        }

        return static function (int $timeMs) use ($rawAtTime, $rawEnd, $createdMs, $nowMs, $totalStars): float {
            if ($timeMs <= $createdMs) {
                return 0.0;
            }
            $raw = $rawAtTime(min($timeMs, $nowMs));
            if (! is_finite($raw)) {
                return 0.0;
            }
            $value = ($raw / $rawEnd) * $totalStars;

            return max(0.0, min((float) $totalStars, $value));
        };
    }

    /**
     * @param  array<int, float|int>  $weights
     * @return array<int, int>
     */
    private function allocateProportional(int $total, array $weights): array
    {
        $count = count($weights);
        $result = array_fill(0, $count, 0);
        if ($count === 0 || $total <= 0) {
            return $result;
        }
        $cleanWeights = array_map(static fn ($w) => is_finite((float) $w) && $w > 0 ? (float) $w : 0.0, $weights);
        $sum = array_sum($cleanWeights);
        if ($sum <= 0) {
            $result[$count - 1] = $total;

            return $result;
        }
        $raw = array_map(static fn ($w) => ($total * $w) / $sum, $cleanWeights);
        $floors = array_map('intval', array_map('floor', $raw));
        $assigned = array_sum($floors);
        $remainder = $total - $assigned;
        $order = [];
        foreach ($raw as $idx => $v) {
            $order[] = ['idx' => $idx, 'frac' => $v - floor($v)];
        }
        usort($order, static fn ($a, $b) => ($b['frac'] <=> $a['frac']) ?: ($a['idx'] <=> $b['idx']));
        $orderCount = count($order);
        for ($i = 0; $i < $orderCount && $remainder > 0; $i++, $remainder--) {
            $floors[$order[$i]['idx']] += 1;
        }
        $assigned = array_sum($floors);
        if ($assigned !== $total) {
            $floors[$count - 1] += $total - $assigned;
        }
        for ($i = 0; $i < $count; $i++) {
            $result[$i] = max(0, $floors[$i]);
        }

        return $result;
    }

    private function prQueryUrl(string $fullName, string $sinceIso, int $page): string
    {
        $query = "repo:{$fullName} is:pr is:merged merged:>={$sinceIso}";

        return 'https://api.github.com/search/issues?q='.rawurlencode($query)
            .'&per_page=100&sort=updated&order=desc&page='.$page;
    }

    private function parsePrTimestamps(?string $raw): ?array
    {
        if ($raw === null) {
            return null;
        }
        $json = json_decode($raw, true);
        if (! is_array($json)) {
            return null;
        }
        $items = is_array($json['items'] ?? null) ? $json['items'] : [];
        $timestamps = [];
        foreach ($items as $item) {
            $pr = is_array($item['pull_request'] ?? null) ? $item['pull_request'] : [];
            $merged = $pr['merged_at'] ?? ($item['closed_at'] ?? null);
            if (is_string($merged) && $merged !== '') {
                $timestamps[] = $merged;
            }
        }

        return ['count' => count($items), 'timestamps' => $timestamps];
    }

    private function fetchMergedPrActivity(string $fullName, string $sinceIso, ?string $prefetchedFirstPage = null): ?array
    {
        $timestamps = [];
        $apiSucceeded = false;
        $firstRaw = $prefetchedFirstPage;
        if ($firstRaw === null) {
            $firstRaw = $this->http->tryGet($this->prQueryUrl($fullName, $sinceIso, 1), 15000, [
                'Accept' => 'application/vnd.github+json',
            ]);
        }
        $first = $this->parsePrTimestamps($firstRaw);
        if ($first !== null) {
            $apiSucceeded = true;
            $timestamps = array_merge($timestamps, $first['timestamps']);
            if ($first['count'] >= 100) {
                for ($page = 2; $page <= 3; $page++) {
                    $raw = $this->http->tryGet($this->prQueryUrl($fullName, $sinceIso, $page), 15000, [
                        'Accept' => 'application/vnd.github+json',
                    ]);
                    $parsed = $this->parsePrTimestamps($raw);
                    if ($parsed === null) {
                        break;
                    }
                    $timestamps = array_merge($timestamps, $parsed['timestamps']);
                    if ($parsed['count'] < 100) {
                        break;
                    }
                }
            }
        }

        if (! $apiSucceeded) {
            $html = $this->http->tryGet(
                "https://github.com/{$fullName}/pulls?q=".rawurlencode('is:pr is:merged').'&s=updated&o=desc',
                15000
            );
            if ($html === null) {
                return null;
            }
            $seen = [];
            if (preg_match_all('~"mergedAt":"([^"]+)"~', $html, $matches)) {
                foreach ($matches[1] as $value) {
                    if ($value === '' || $value === 'null' || isset($seen[$value])) {
                        continue;
                    }
                    $seen[$value] = true;
                    $timestamps[] = $value;
                }
            }
        }

        $daily = [];
        $monthly = [];
        foreach ($timestamps as $ts) {
            $time = strtotime($ts);
            if ($time === false) {
                continue;
            }
            $dayKey = gmdate('Y-m-d', $time);
            $monthKey = gmdate('Y-m', $time);
            $daily[$dayKey] = ($daily[$dayKey] ?? 0) + 1;
            $monthly[$monthKey] = ($monthly[$monthKey] ?? 0) + 1;
        }

        return ['daily' => $daily, 'monthly' => $monthly];
    }

    private function buildRepoActivities(
        int $createdMs,
        int $nowMs,
        int $totalStars,
        int $totalForks,
        ?callable $cumulative,
        ?array $prActivity
    ): array {
        $cumAt = static function (int $t) use ($cumulative, $nowMs, $totalStars): float {
            if ($cumulative) {
                $v = $cumulative($t);

                return is_finite($v) ? $v : 0.0;
            }

            return $t >= $nowMs ? (float) $totalStars : 0.0;
        };

        $dayStarts = [];
        $todayStart = $this->utcDayStart($nowMs);
        $dayCursor = max($this->utcDayStart($createdMs), $todayStart - 29 * 86400000);
        while ($dayCursor <= $todayStart) {
            $dayStarts[] = $dayCursor;
            $dayCursor += 86400000;
        }
        $dayGains = [];
        $dayPrev = (int) round($cumAt($dayStarts[0] ?? $todayStart));
        foreach ($dayStarts as $start) {
            $end = min($nowMs, $start + 86400000 - 1);
            $cur = (int) round($cumAt($end));
            $dayGains[] = max(0, $cur - $dayPrev);
            $dayPrev = $cur;
        }
        $daily = [];
        foreach ($dayStarts as $idx => $start) {
            $key = $this->toUtcDateString($start);
            $daily[] = [
                'date' => "{$key}T00:00:00Z",
                'stars' => $cumulative ? ($dayGains[$idx] ?? 0) : null,
                'forks' => null,
                'merged_prs' => $prActivity ? ($prActivity['daily'][$key] ?? 0) : null,
            ];
        }

        $startMonthIndex = (int) gmdate('Y', intdiv($createdMs, 1000)) * 12 + ((int) gmdate('n', intdiv($createdMs, 1000)) - 1);
        $endMonthIndex = (int) gmdate('Y', intdiv($nowMs, 1000)) * 12 + ((int) gmdate('n', intdiv($nowMs, 1000)) - 1);
        $monthKeys = [];
        $monthSpecs = [];
        $monthGains = [];
        $monthPrev = 0.0;
        for ($idx = $startMonthIndex; $idx <= $endMonthIndex; $idx++) {
            $year = intdiv($idx, 12);
            $month = $idx % 12;
            $start = gmmktime(0, 0, 0, $month + 1, 1, $year) * 1000;
            $end = min($nowMs, gmmktime(0, 0, 0, $month + 2, 1, $year) * 1000 - 1);
            if ($idx === $startMonthIndex) {
                $monthPrev = round($cumAt($start));
            }
            $cur = round($cumAt($end));
            $monthGains[] = max(0.0, $cur - $monthPrev);
            $monthPrev = $cur;
            $monthSpecs[] = ['year' => $year, 'month' => $month + 1];
            $monthKeys[] = sprintf('%04d-%02d', $year, $month + 1);
        }
        $monthForkGains = $this->allocateProportional($totalForks, $monthGains);
        $monthly = [];
        foreach ($monthSpecs as $idx => $spec) {
            $monthly[] = [
                'year' => $spec['year'],
                'month' => $spec['month'],
                'stars' => (int) ($monthGains[$idx] ?? 0),
                'forks' => $monthForkGains[$idx] ?? 0,
                'merged_prs' => $prActivity ? ($prActivity['monthly'][$monthKeys[$idx]] ?? 0) : null,
            ];
        }

        return ['daily' => $daily, 'monthly' => $monthly];
    }

    private function mapGithubSearchItemToRepo(array $item, int $idx, string $gainedLabel = 'GitHub Search'): array
    {
        $fullName = (string) ($item['full_name'] ?? '');
        [$owner, $name] = array_pad(explode('/', $fullName), 2, '');
        $stars = (int) ($item['stargazers_count'] ?? 0);
        $forks = (int) ($item['forks_count'] ?? 0);
        $lang = ! empty($item['language']) ? (string) $item['language'] : null;
        $createdAt = ! empty($item['created_at']) ? (string) $item['created_at'] : null;
        $year = null;
        if ($createdAt) {
            $ts = strtotime($createdAt);
            $year = $ts !== false ? (int) gmdate('Y', $ts) : null;
        }
        $topicsRaw = is_array($item['topics'] ?? null) ? $item['topics'] : [];

        return [
            'id' => "gh:{$owner}:{$name}",
            'rank' => $idx + 1,
            'fullName' => $fullName,
            'owner' => $owner !== '' ? $owner : $fullName,
            'name' => $name !== '' ? $name : $fullName,
            'description' => (string) ($item['description'] ?? ''),
            'language' => $lang,
            'languageColor' => $this->languageColor($lang),
            'stars' => $stars,
            'starsFormatted' => $this->formatCompactNumber($stars),
            'forks' => $forks,
            'forksFormatted' => $forks > 0 ? $this->formatCompactNumber($forks) : '',
            'gainedLabel' => $gainedLabel,
            'isNewYear' => $year && $year >= 2026 ? $year : null,
            'mentions' => [],
            'likes' => 0,
            'bookmarks' => 0,
            'topics' => array_map(
                static fn ($t) => ['slug' => (string) $t, 'label' => str_replace('-', ' ', (string) $t)],
                array_slice($topicsRaw, 0, 5)
            ),
            'githubUrl' => "https://github.com/{$fullName}",
            'avatarUrl' => "https://github.com/{$owner}.png?size=64",
            'createdAt' => $createdAt,
        ];
    }

    private function fetchSimilarRepos(?array $snapshot, array $baseRepo, ?string $prefetchedSearch = null): array
    {
        $queryParts = [];
        if ($snapshot && ! empty($snapshot['topics'])) {
            $queryParts[] = 'topic:'.$snapshot['topics'][0]['slug'];
        } elseif (! empty($baseRepo['language'])) {
            $queryParts[] = 'language:'.$baseRepo['language'];
        }
        if ($queryParts !== []) {
            $q = implode(' ', $queryParts);
            $raw = $prefetchedSearch;
            if ($raw === null) {
                $raw = $this->http->tryGet(
                    'https://api.github.com/search/repositories?q='.rawurlencode($q).'&sort=stars&order=desc&per_page=13',
                    12000,
                    ['Accept' => 'application/vnd.github+json']
                );
            }
            if ($raw !== null) {
                $json = json_decode($raw, true);
                $items = is_array($json) && is_array($json['items'] ?? null) ? $json['items'] : [];
                $mapped = [];
                foreach ($items as $item) {
                    if (strtolower((string) ($item['full_name'] ?? '')) === strtolower($baseRepo['fullName'])) {
                        continue;
                    }
                    $mapped[] = $this->mapGithubSearchItemToRepo($item, count($mapped));
                    if (count($mapped) >= 9) {
                        break;
                    }
                }
                if ($mapped !== []) {
                    return $mapped;
                }
            }
        }

        try {
            $daily = $this->getTrendingFeed('daily');
            $seen = [strtolower($baseRepo['fullName']) => true];
            $sameLanguage = [];
            foreach ($daily['repositories'] as $repo) {
                $key = strtolower($repo['fullName']);
                if (isset($seen[$key])) {
                    continue;
                }
                if (! empty($baseRepo['language']) && ! empty($repo['language']) && $repo['language'] === $baseRepo['language']) {
                    $sameLanguage[] = $repo;
                }
            }
            $pool = count($sameLanguage) > 0 ? $sameLanguage : $daily['repositories'];
            $picked = [];
            foreach ($pool as $repo) {
                $key = strtolower($repo['fullName']);
                if (isset($seen[$key])) {
                    continue;
                }
                $seen[$key] = true;
                $picked[] = $repo;
                if (count($picked) >= 9) {
                    break;
                }
            }

            return $picked;
        } catch (Throwable) {
            return [];
        }
    }

    private function encodeMentionCursor(int $offset): string
    {
        return rtrim(strtr(base64_encode((string) json_encode(['offset' => $offset])), '+/', '-_'), '=');
    }

    private function decodeMentionCursor(?string $cursor): int
    {
        if (! $cursor) {
            return 0;
        }
        $decoded = base64_decode(strtr($cursor, '-_', '+/'), true);
        if ($decoded === false) {
            return 0;
        }
        $parsed = json_decode($decoded, true);
        if (! is_array($parsed)) {
            return 0;
        }

        return max(0, (int) floor((float) ($parsed['offset'] ?? 0)));
    }

    private function paginateMentions(array $all, ?string $cursor): array
    {
        $pageSize = 10;
        $offset = $this->decodeMentionCursor($cursor);
        $data = array_slice($all, $offset, $pageSize);
        $nextOffset = $offset + count($data);

        return [
            'data' => array_values($data),
            'next_cursor' => $nextOffset < count($all) ? $this->encodeMentionCursor($nextOffset) : null,
        ];
    }

    private function fetchRepoMentions(string $repositoryId, string $fullName, ?string $prefetchedHn = null): array
    {
        $mentions = [];
        $seen = [];
        [$owner, $name] = array_pad(explode('/', $fullName), 2, '');
        $repoName = strtolower((string) $name);
        $namePattern = null;
        if (strlen($repoName) >= 4) {
            $namePattern = '~\b'.preg_quote($repoName, '~').'\b~i';
        }

        try {
            $raw = $prefetchedHn;
            if ($raw === null) {
                $raw = $this->http->get(
                    'https://hn.algolia.com/api/v1/search?query='.rawurlencode($fullName).'&tags=story&hitsPerPage=30',
                    12000
                );
            }
            $json = $raw !== null ? json_decode($raw, true) : null;
            $hits = is_array($json) && is_array($json['hits'] ?? null) ? $json['hits'] : [];
            foreach ($hits as $hit) {
                $url = (string) ($hit['url'] ?? '');
                $title = (string) ($hit['title'] ?? '');
                $matches = str_contains(strtolower($url), strtolower($fullName))
                    || str_contains(strtolower($title), strtolower($fullName))
                    || ($namePattern !== null && preg_match($namePattern, $title));
                if (! $matches) {
                    continue;
                }
                $id = 'hn-'.($hit['objectID'] ?? '');
                if (isset($seen[$id])) {
                    continue;
                }
                $seen[$id] = true;
                $mentions[] = [
                    'id' => $id,
                    'repository_id' => $repositoryId,
                    'platform' => 'hackernews',
                    'title' => $title,
                    'link' => 'https://news.ycombinator.com/item?id='.($hit['objectID'] ?? ''),
                    'posted_at' => ! empty($hit['created_at']) ? (string) $hit['created_at'] : null,
                    'author_handle' => ! empty($hit['author']) ? (string) $hit['author'] : null,
                    'content' => null,
                ];
            }
        } catch (Throwable) {
            // Ignore HN failure.
        }

        try {
            $live = $this->getLiveMentions();
            foreach ($live as $item) {
                if (empty($item['repoFullName']) || strtolower($item['repoFullName']) !== strtolower($fullName)) {
                    continue;
                }
                if (($item['platform'] ?? '') === 'hn') {
                    continue;
                }
                if (! preg_match('~^https?://~i', (string) ($item['url'] ?? ''))) {
                    continue;
                }
                $id = 'ts-'.($item['id'] ?? '');
                if (isset($seen[$id])) {
                    continue;
                }
                $seen[$id] = true;
                $mentions[] = [
                    'id' => $id,
                    'repository_id' => $repositoryId,
                    'platform' => ($item['platform'] ?? '') === 'reddit' ? 'reddit' : 'x',
                    'title' => $item['title'] ?? '',
                    'link' => $item['url'],
                    'posted_at' => null,
                    'author_handle' => ! empty($item['author']) ? $item['author'] : null,
                    'content' => $item['snippet'] ?? ($item['title'] ?? null),
                ];
            }
        } catch (Throwable) {
            // Ignore live mention failure.
        }

        usort($mentions, static function (array $a, array $b): int {
            $ta = ! empty($a['posted_at']) ? strtotime((string) $a['posted_at']) : null;
            $tb = ! empty($b['posted_at']) ? strtotime((string) $b['posted_at']) : null;
            if ($ta !== $tb) {
                if ($ta === null) {
                    return 1;
                }
                if ($tb === null) {
                    return -1;
                }

                return $tb <=> $ta;
            }

            return strcmp($a['id'], $b['id']);
        });

        return $mentions;
    }

    private function resolveBaseRepo(array $identifier): ?array
    {
        if ($identifier['kind'] === 'numeric') {
            $id = $identifier['id'];
            try {
                $daily = $this->getTrendingFeed('daily');
                foreach ($daily['repositories'] as $r) {
                    if (($r['id'] ?? null) === $id) {
                        return $r;
                    }
                }
            } catch (Throwable) {
                // Check remaining tiers.
            }
            foreach (['weekly', 'monthly', 'yearly'] as $tier) {
                try {
                    $feed = $this->getTrendingFeed($tier);
                    foreach ($feed['repositories'] as $r) {
                        if (($r['id'] ?? null) === $id) {
                            return $r;
                        }
                    }
                } catch (Throwable) {
                    // Continue.
                }
            }

            return null;
        }

        $fullName = $identifier['fullName'];
        [$owner, $name] = array_pad(explode('/', $fullName), 2, '');
        $feedHit = null;
        try {
            $daily = $this->getTrendingFeed('daily');
            foreach ($daily['repositories'] as $r) {
                if (strtolower($r['fullName']) === strtolower($fullName)) {
                    $feedHit = $r;
                    break;
                }
            }
        } catch (Throwable) {
            // Ignore.
        }
        $id = "gh:{$owner}:{$name}";
        if ($feedHit) {
            $feedHit['id'] = $id;
            $feedHit['rank'] = 0;
            $feedHit['gainedLabel'] = 'Live GitHub';

            return $feedHit;
        }

        return [
            'id' => $id,
            'rank' => 0,
            'fullName' => $fullName,
            'owner' => $owner,
            'name' => $name,
            'description' => '',
            'language' => null,
            'languageColor' => null,
            'stars' => 0,
            'starsFormatted' => '0',
            'forks' => 0,
            'forksFormatted' => '',
            'gainedLabel' => 'Live GitHub',
            'isNewYear' => 2026,
            'mentions' => [],
            'likes' => 0,
            'bookmarks' => 0,
            'topics' => [],
            'githubUrl' => "https://github.com/{$fullName}",
            'avatarUrl' => "https://github.com/{$owner}.png?size=96",
        ];
    }

    private function buildRepoDetail(string $idOrSlug): ?array
    {
        $identifier = $this->parseRepoIdentifier($idOrSlug);
        if (! $identifier) {
            return null;
        }
        $baseRepo = $this->resolveBaseRepo($identifier);
        if (! $baseRepo) {
            return null;
        }

        $initialFullName = $baseRepo['fullName'];
        [$initialOwner, $initialName] = array_pad(explode('/', $initialFullName), 2, '');
        $snapshot = $this->fetchGithubRepoSnapshot($initialOwner, $initialName);
        if (! $snapshot && $identifier['kind'] === 'fullName') {
            return null;
        }
        if (! $snapshot && ($baseRepo['stars'] ?? 0) === 0 && $identifier['kind'] === 'numeric') {
            return null;
        }

        $fullName = $snapshot['fullName'] ?? $baseRepo['fullName'];
        [$owner, $name] = array_pad(explode('/', $fullName), 2, '');
        $nowMs = (int) floor(microtime(true) * 1000);
        $createdAt = $snapshot['createdAt'] ?? ($baseRepo['createdAt'] ?? gmdate('Y-m-d\TH:i:s\Z', intdiv($nowMs, 1000)));
        $createdMs = $this->parseTimeMs($createdAt) ?? $nowMs;
        $defaultBranch = $snapshot['defaultBranch'] ?? 'main';
        $stars = (int) ($snapshot['stars'] ?? ($baseRepo['stars'] ?? 0));
        $forks = (int) ($snapshot['forks'] ?? ($baseRepo['forks'] ?? 0));
        $description = $snapshot !== null ? ($snapshot['description'] ?? '') : ($baseRepo['description'] ?? '');
        $topics = ($snapshot && ! empty($snapshot['topics'])) ? $snapshot['topics'] : ($baseRepo['topics'] ?? []);
        $language = $baseRepo['language'] ?? ($snapshot['language'] ?? null);
        $repoId = $identifier['kind'] === 'numeric' ? $baseRepo['id'] : "gh:{$owner}:{$name}";
        $year = (int) gmdate('Y', intdiv($createdMs, 1000));

        $baseRepo = array_merge($baseRepo, [
            'id' => $repoId,
            'fullName' => $fullName,
            'owner' => $owner,
            'name' => $name,
            'description' => (string) $description,
            'language' => $language,
            'languageColor' => $language
                ? ($this->languageColor($language) ?? ($baseRepo['languageColor'] ?? '#6e7681'))
                : ($baseRepo['languageColor'] ?? null),
            'stars' => $stars,
            'starsFormatted' => $this->formatCompactNumber($stars),
            'forks' => $forks,
            'forksFormatted' => $forks > 0 ? $this->formatCompactNumber($forks) : '',
            'isNewYear' => $year >= 2026 ? $year : null,
            'topics' => $topics,
            'githubUrl' => "https://github.com/{$fullName}",
            'avatarUrl' => $snapshot['ownerAvatar'] ?? ($baseRepo['avatarUrl'] ?? "https://github.com/{$owner}.png?size=64"),
            'createdAt' => $createdAt,
        ]);

        $sinceIso = gmdate('Y-m-d\TH:i:s\Z', intdiv(max($createdMs, $nowMs - 365 * 86400000), 1000));

        // Build the similar-repos query early so all external detail calls can run concurrently.
        $similarQuery = null;
        if ($snapshot && ! empty($snapshot['topics'])) {
            $similarQuery = 'topic:'.$snapshot['topics'][0]['slug'];
        } elseif ($language) {
            $similarQuery = 'language:'.$language;
        }
        $similarUrl = $similarQuery !== null
            ? 'https://api.github.com/search/repositories?q='.rawurlencode($similarQuery).'&sort=stars&order=desc&per_page=13'
            : null;
        $hnUrl = 'https://hn.algolia.com/api/v1/search?query='.rawurlencode($fullName).'&tags=story&hitsPerPage=30';

        $batch = [
            'commit' => [
                'url' => "https://github.com/{$fullName}/commits/".rawurlencode($defaultBranch).'.atom',
                'timeout' => 12000,
            ],
            'contributors' => [
                'url' => "https://github.com/{$fullName}/graphs/contributors-data",
                'timeout' => 10000,
                'headers' => ['Accept' => 'application/json', 'X-Requested-With' => 'XMLHttpRequest'],
            ],
            'star_svg' => [
                'url' => 'https://api.star-history.com/svg?repos='.rawurlencode($fullName).'&type=Date',
                'timeout' => 15000,
            ],
            'pr_search' => [
                'url' => $this->prQueryUrl($fullName, $sinceIso, 1),
                'timeout' => 15000,
                'headers' => ['Accept' => 'application/vnd.github+json'],
            ],
            'hn' => ['url' => $hnUrl, 'timeout' => 12000],
        ];
        if ($similarUrl !== null) {
            $batch['similar'] = [
                'url' => $similarUrl,
                'timeout' => 12000,
                'headers' => ['Accept' => 'application/vnd.github+json'],
            ];
        }
        if (! $language) {
            $batch['languages'] = [
                'url' => "https://api.github.com/repos/{$fullName}/languages",
                'timeout' => 8000,
                'headers' => ['Accept' => 'application/vnd.github+json'],
            ];
        }
        $needsLiveMentions = ! is_array($this->cacheGet('mentions:live'));
        if ($needsLiveMentions) {
            $batch['live_hn'] = [
                'url' => 'https://hn.algolia.com/api/v1/search_by_date?query=github.com&tags=story&hitsPerPage=20',
                'timeout' => 12000,
            ];
            $batch['live_ts'] = ['url' => self::TREND_BASE.'/live-mentions', 'timeout' => 12000];
        }

        $raw = $this->http->getMany($batch);

        if ($needsLiveMentions) {
            $this->cacheSet(
                'mentions:live',
                $this->parseLiveMentions($raw['live_hn'] ?? null, $raw['live_ts'] ?? null),
                1800000
            );
        }

        $commitInfo = $this->fetchCommitInfo($fullName, $defaultBranch, $raw['commit'] ?? null);
        $contributorsCount = $this->fetchContributorsCount($fullName, $raw['contributors'] ?? null);
        $starSvg = $raw['star_svg'] ?? null;
        $prActivity = $this->fetchMergedPrActivity($fullName, $sinceIso, $raw['pr_search'] ?? null);
        $allMentions = $this->fetchRepoMentions($repoId, $fullName, $raw['hn'] ?? null);
        $similarRepos = $this->fetchSimilarRepos($snapshot, $baseRepo, $raw['similar'] ?? null);
        $languageFallback = $language ? null : $this->fetchGithubPrimaryLanguage($fullName, $raw['languages'] ?? null);
        $dailyFeedResult = null;
        try {
            $dailyFeedResult = $this->getTrendingFeed('daily');
        } catch (Throwable) {
            // Placements are optional.
        }

        if (! $language && $languageFallback) {
            $baseRepo['language'] = $languageFallback;
            $baseRepo['languageColor'] = $this->languageColor($languageFallback);
        }

        $cumulative = $starSvg
            ? $this->buildStarCumulative($starSvg, $createdMs, $nowMs, $stars)
            : null;
        $activities = $this->buildRepoActivities(
            $createdMs,
            $nowMs,
            $stars,
            $forks,
            $cumulative,
            $prActivity
        );

        $placements = [];
        if ($dailyFeedResult) {
            foreach ($dailyFeedResult['repositories'] as $feedRepo) {
                if (strtolower($feedRepo['fullName']) === strtolower($fullName)
                    && ($feedRepo['rank'] ?? 0) >= 1
                    && ($feedRepo['rank'] ?? 0) <= 25) {
                    $placements[] = [
                        'trend_date' => $this->toUtcDateString($nowMs),
                        'rank' => $feedRepo['rank'],
                        'trending_language' => $feedRepo['language'] ?? '',
                    ];
                    break;
                }
            }
        }

        $this->cacheSet('repo-mentions:'.strtolower($fullName), $allMentions, 3600000);

        $detail = [
            'repo' => $baseRepo,
            'homepage' => ($snapshot['homepage'] ?? '') ?: null,
            'license' => $snapshot['license'] ?? null,
            'licenseSpdx' => $snapshot['licenseSpdx'] ?? null,
            'contributorsCount' => $contributorsCount,
            'lastCommitAt' => $commitInfo['lastCommitAt'],
            'lastUserCommitAt' => $commitInfo['lastUserCommitAt'],
            'createdAt' => $createdAt,
            'defaultBranch' => $defaultBranch,
            'dailyActivities' => $activities['daily'],
            'monthlyActivities' => $activities['monthly'],
            'placements' => $placements,
            'socialMentions' => $this->paginateMentions($allMentions, null),
            'similarRepos' => $similarRepos,
        ];

        $this->cacheSet('repo-detail:'.$this->normalizeRepoKey($idOrSlug), $detail, 3600000);
        $this->syncRepositories([$baseRepo]);

        return $detail;
    }

    public function getRepoDetail(string $idOrSlug): ?array
    {
        $key = $this->normalizeRepoKey($idOrSlug);
        $cached = $this->cacheGet('repo-detail:'.$key);
        if (is_array($cached)) {
            return $cached;
        }
        $detail = $this->buildRepoDetail($idOrSlug);
        if ($detail === null) {
            $stale = $this->cacheGetStale('repo-detail:'.$key);
            if (is_array($stale)) {
                return $this->cacheSet('repo-detail:'.$key, $stale, 600000);
            }
        }

        return $detail;
    }

    public function getRepoMentionsPage(string $idOrSlug, ?string $cursor = null): ?array
    {
        $detail = $this->getRepoDetail($idOrSlug);
        if (! $detail) {
            return null;
        }
        $cacheKey = 'repo-mentions:'.strtolower($detail['repo']['fullName']);
        $all = $this->cacheGet($cacheKey);
        if (! is_array($all)) {
            $all = $this->fetchRepoMentions($detail['repo']['id'], $detail['repo']['fullName']);
            $this->cacheSet($cacheKey, $all, 3600000);
        }

        return $this->paginateMentions($all, $cursor);
    }

    // ---------------------------------------------------------------------
    // Search + submit + stats
    // ---------------------------------------------------------------------

    public function searchRepositories(string $query): array
    {
        $q = trim($query);
        if ($q === '') {
            $feed = $this->getTrendingFeed('daily');

            return array_slice($feed['repositories'], 0, 10);
        }

        $feed = $this->getTrendingFeed('daily');
        $lowerQ = strtolower($q);
        $localMatches = [];
        foreach ($feed['repositories'] as $r) {
            $topicHit = false;
            foreach (($r['topics'] ?? []) as $t) {
                if (str_contains(strtolower((string) ($t['label'] ?? '')), $lowerQ)) {
                    $topicHit = true;
                    break;
                }
            }
            if (str_contains(strtolower($r['fullName']), $lowerQ)
                || str_contains(strtolower((string) ($r['description'] ?? '')), $lowerQ)
                || $topicHit) {
                $localMatches[] = $r;
            }
        }

        try {
            $raw = $this->http->get(
                'https://api.github.com/search/repositories?q='.rawurlencode($q).'&sort=stars&order=desc&per_page=10',
                12000,
                ['Accept' => 'application/vnd.github+json']
            );
            $json = json_decode($raw, true);
            $items = is_array($json) && is_array($json['items'] ?? null) ? $json['items'] : [];
            $ghResults = [];
            foreach ($items as $idx => $item) {
                $ghResults[] = $this->mapGithubSearchItemToRepo($item, $idx);
            }
            $seen = [];
            foreach ($localMatches as $r) {
                $seen[strtolower($r['fullName'])] = true;
            }
            $merged = $localMatches;
            foreach ($ghResults as $r) {
                if (! isset($seen[strtolower($r['fullName'])])) {
                    $merged[] = $r;
                }
            }

            return array_slice($merged, 0, 15);
        } catch (Throwable) {
            return $localMatches;
        }
    }

    public function lookupGithubRepoForSubmit(string $repoInput): array
    {
        $cleaned = trim($repoInput);
        $cleaned = (string) preg_replace('~^https?://(www\.)?github\.com/~i', '', $cleaned);
        $cleaned = (string) preg_replace('~\.git$~i', '', $cleaned);
        $cleaned = trim($cleaned, '/');
        $parts = explode('/', $cleaned);
        if (count($parts) < 2 || $parts[0] === '' || $parts[1] === '') {
            throw new RuntimeException('Please enter a valid GitHub repository like owner/repo or GitHub URL.');
        }
        $owner = $parts[0];
        $name = $parts[1];
        $fullName = "{$owner}/{$name}";

        $snapshot = $this->fetchGithubRepoSnapshot($owner, $name);
        if ($snapshot) {
            $stars = (int) ($snapshot['stars'] ?? 0);
            $forks = (int) ($snapshot['forks'] ?? 0);
            $createdAt = $snapshot['createdAt'] ?? null;
            $year = null;
            if ($createdAt) {
                $ts = strtotime($createdAt);
                $year = $ts !== false ? (int) gmdate('Y', $ts) : null;
            }

            return [
                'id' => "gh:{$owner}:{$name}",
                'rank' => 0,
                'fullName' => $snapshot['fullName'],
                'owner' => $owner,
                'name' => $name,
                'description' => ($snapshot['description'] ?? '') ?: 'Submitted repository',
                'language' => $snapshot['language'] ?? null,
                'languageColor' => $this->languageColor($snapshot['language'] ?? null),
                'stars' => $stars,
                'starsFormatted' => $this->formatCompactNumber($stars),
                'forks' => $forks,
                'forksFormatted' => $forks > 0 ? $this->formatCompactNumber($forks) : '',
                'gainedLabel' => 'Submitted live',
                'isNewYear' => $year && $year >= 2026 ? $year : null,
                'mentions' => [],
                'likes' => 1,
                'bookmarks' => 0,
                'topics' => array_slice($snapshot['topics'] ?? [], 0, 3),
                'githubUrl' => "https://github.com/{$fullName}",
                'avatarUrl' => $snapshot['ownerAvatar'] ?? "https://github.com/{$owner}.png?size=64",
                'createdAt' => $createdAt,
            ];
        }

        $data = $this->http->tryGetJson("https://api.github.com/repos/{$fullName}", 12000, [
            'Accept' => 'application/vnd.github+json',
        ]);
        if (! is_array($data) || empty($data['full_name'])) {
            throw new RuntimeException('Could not find that public GitHub repository.');
        }
        $stars = (int) ($data['stargazers_count'] ?? 0);
        $forks = (int) ($data['forks_count'] ?? 0);
        $lang = ! empty($data['language']) ? (string) $data['language'] : null;
        $createdAt = ! empty($data['created_at']) ? (string) $data['created_at'] : null;
        $year = null;
        if ($createdAt) {
            $ts = strtotime($createdAt);
            $year = $ts !== false ? (int) gmdate('Y', $ts) : null;
        }

        return [
            'id' => "gh:{$owner}:{$name}",
            'rank' => 0,
            'fullName' => (string) ($data['full_name'] ?? $fullName),
            'owner' => $owner,
            'name' => $name,
            'description' => (string) ($data['description'] ?? 'Submitted repository'),
            'language' => $lang,
            'languageColor' => $this->languageColor($lang),
            'stars' => $stars,
            'starsFormatted' => $this->formatCompactNumber($stars),
            'forks' => $forks,
            'forksFormatted' => $forks > 0 ? $this->formatCompactNumber($forks) : '',
            'gainedLabel' => 'Submitted live',
            'isNewYear' => $year && $year >= 2026 ? $year : null,
            'mentions' => [],
            'likes' => 1,
            'bookmarks' => 0,
            'topics' => array_map(
                static fn ($t) => ['slug' => (string) $t, 'label' => str_replace('-', ' ', (string) $t)],
                array_slice(is_array($data['topics'] ?? null) ? $data['topics'] : [], 0, 3)
            ),
            'githubUrl' => (string) ($data['html_url'] ?? "https://github.com/{$fullName}"),
            'avatarUrl' => "https://github.com/{$owner}.png?size=64",
            'createdAt' => $createdAt,
        ];
    }

    public function getLanguageStats(): array
    {
        $cached = $this->cacheGet('stats:languages');
        if (is_array($cached)) {
            return $cached;
        }

        $rows = \App\Models\Repository::query()
            ->whereNotNull('language')
            ->where('language', '!=', '')
            ->selectRaw('language, MAX(language_color) as color, COUNT(*) as repo_count, SUM(stars) as total_stars, SUM(forks) as total_forks')
            ->groupBy('language')
            ->orderByDesc('total_stars')
            ->limit(20)
            ->get();

        $stats = [];
        foreach ($rows as $row) {
            $lang = (string) $row->language;
            $stats[] = [
                'name' => $lang,
                'color' => $row->color ?: ($this->languageColor($lang) ?? '#6e7681'),
                'repoCount' => (int) $row->repo_count,
                'totalStars' => (int) $row->total_stars,
                'totalForks' => (int) $row->total_forks,
                'monthlyStars' => [],
                'monthlyForks' => [],
                'yearlyStars' => [],
                'yearlyForks' => [],
                'historyAvailable' => false,
            ];
        }

        return $this->cacheSet('stats:languages', $stats, 21600000);
    }

    // ---------------------------------------------------------------------
    // MySQL persistence
    // ---------------------------------------------------------------------

    public function syncRepositories(array $repos): void
    {
        $rows = [];
        foreach ($repos as $repo) {
            if (! is_array($repo) || empty($repo['id'])) {
                continue;
            }
            $createdAt = ! empty($repo['createdAt']) ? strtotime((string) $repo['createdAt']) : false;
            $rows[] = [
                'id' => (string) $repo['id'],
                'full_name' => (string) ($repo['fullName'] ?? ''),
                'owner' => $repo['owner'] ?? null,
                'name' => $repo['name'] ?? null,
                'description' => $repo['description'] ?? null,
                'language' => $repo['language'] ?? null,
                'language_color' => $repo['languageColor'] ?? null,
                'stars' => (int) ($repo['stars'] ?? 0),
                'forks' => (int) ($repo['forks'] ?? 0),
                'stars_formatted' => $repo['starsFormatted'] ?? null,
                'forks_formatted' => $repo['forksFormatted'] ?? null,
                'gained_label' => $repo['gainedLabel'] ?? null,
                'is_new_year' => isset($repo['isNewYear']) ? (int) $repo['isNewYear'] : null,
                'mentions' => json_encode($repo['mentions'] ?? [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                'likes' => (int) ($repo['likes'] ?? 0),
                'bookmarks' => (int) ($repo['bookmarks'] ?? 0),
                'topics' => json_encode($repo['topics'] ?? [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                'github_url' => $repo['githubUrl'] ?? null,
                'avatar_url' => $repo['avatarUrl'] ?? null,
                'homepage' => $repo['homepage'] ?? null,
                'license' => $repo['license'] ?? null,
                'license_spdx' => $repo['licenseSpdx'] ?? null,
                'default_branch' => $repo['defaultBranch'] ?? null,
                'github_created_at' => $createdAt !== false ? Carbon::createFromTimestampUTC($createdAt)->toDateTimeString() : null,
            ];
        }
        if ($rows === []) {
            return;
        }

        $fingerprint = sha1((string) json_encode($rows));
        $marker = storage_path('framework/cache/ts-sync-'.$fingerprint);
        if (is_file($marker) && (time() - (int) @filemtime($marker)) < 21600) {
            return;
        }

        try {
            Repository::query()->upsert(
                $rows,
                ['id'],
                [
                    'full_name', 'owner', 'name', 'description', 'language', 'language_color',
                    'stars', 'forks', 'stars_formatted', 'forks_formatted', 'gained_label',
                    'is_new_year', 'mentions', 'likes', 'bookmarks', 'topics', 'github_url',
                    'avatar_url', 'homepage', 'license', 'license_spdx', 'default_branch',
                    'github_created_at',
                ]
            );
            @touch($marker);
            foreach (glob(storage_path('framework/cache/ts-sync-*')) ?: [] as $old) {
                if ($old !== $marker && (time() - (int) @filemtime($old)) > 86400) {
                    @unlink($old);
                }
            }
        } catch (Throwable $e) {
            Log::warning('Repository persistence failed: '.$e->getMessage());
        }
    }

    public function persistSubmission(array $repo): void
    {
        try {
            SubmittedRepository::query()->create([
                'repository_id' => (string) ($repo['id'] ?? '') ?: null,
                'full_name' => (string) ($repo['fullName'] ?? ''),
                'payload' => $repo,
            ]);
        } catch (Throwable $e) {
            Log::warning('Submission persistence failed: '.$e->getMessage());
        }
        $this->syncRepositories([$repo]);
    }
}
