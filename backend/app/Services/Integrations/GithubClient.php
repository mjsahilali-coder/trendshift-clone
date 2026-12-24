<?php

namespace App\Services\Integrations;

use App\Exceptions\UpstreamException;
use App\Services\HttpClient;
use App\Support\Json;

/**
 * GitHub data access. The REST API is used when it is reachable; when the
 * anonymous rate limit is exhausted the public repository page data island is
 * used instead. Nothing is invented when both fail.
 */
class GithubClient
{
    private const API = 'https://api.github.com';

    private const SITE = 'https://github.com';

    public function __construct(private readonly HttpClient $http)
    {
    }

    /**
     * @return array<string, mixed>|null
     */
    public function repository(string $fullName): ?array
    {
        try {
            $data = $this->http->json(self::API.'/repos/'.$fullName, $this->headers());

            return $this->normalizeRepository($data);
        } catch (UpstreamException) {
            return $this->repositoryFromPage($fullName);
        }
    }

    /**
     * Weekly commit totals per contributor from GitHub's public contribution
     * graph. GitHub caps the response at 100 contributors.
     *
     * @return array{contributors: int, capped: bool, weekly: array<int, int>}|null
     */
    public function commitActivity(string $fullName): ?array
    {
        $data = $this->http->tryJson(
            self::SITE.'/'.$fullName.'/graphs/contributors-data',
            ['Accept' => 'application/json', 'X-Requested-With' => 'XMLHttpRequest'],
            [],
            30,
        );

        if ($data === null) {
            return null;
        }

        $weekly = [];
        $contributors = 0;

        foreach ($data as $entry) {
            if (! is_array($entry) || ! is_array($entry['weeks'] ?? null)) {
                continue;
            }

            $contributors++;

            foreach ($entry['weeks'] as $week) {
                $timestamp = $week['w'] ?? null;

                if (! is_int($timestamp) && ! (is_string($timestamp) && ctype_digit($timestamp))) {
                    continue;
                }

                $key = (int) $timestamp;
                $weekly[$key] = ($weekly[$key] ?? 0) + (int) ($week['c'] ?? 0);
            }
        }

        ksort($weekly);

        return [
            'contributors' => $contributors,
            'capped' => $contributors >= 100,
            'weekly' => $weekly,
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    public function user(string $login): ?array
    {
        $data = $this->http->tryJson(self::API.'/users/'.$login, $this->headers());

        if ($data === null) {
            return null;
        }

        return [
            'login' => $data['login'] ?? $login,
            'name' => $data['name'] ?? null,
            'avatarUrl' => $data['avatar_url'] ?? null,
            'company' => $data['company'] ?? null,
            'blog' => $data['blog'] ?? null,
            'location' => $data['location'] ?? null,
            'bio' => $data['bio'] ?? null,
            'twitterUsername' => $data['twitter_username'] ?? null,
            'publicRepos' => $data['public_repos'] ?? null,
            'publicGists' => $data['public_gists'] ?? null,
            'followers' => $data['followers'] ?? null,
            'following' => $data['following'] ?? null,
            'createdAt' => $data['created_at'] ?? null,
            'htmlUrl' => $data['html_url'] ?? null,
        ];
    }

    /**
     * @return array{total: int, items: array<int, array<string, mixed>>}|null
     */
    public function search(string $query, int $page, int $perPage): ?array
    {
        $data = $this->http->tryJson(self::API.'/search/repositories', $this->headers(), [
            'q' => $query,
            'sort' => 'stars',
            'order' => 'desc',
            'page' => $page,
            'per_page' => $perPage,
        ]);

        if ($data === null) {
            return null;
        }

        $items = [];

        foreach ($data['items'] ?? [] as $item) {
            if (is_array($item)) {
                $items[] = $this->normalizeRepository($item);
            }
        }

        return [
            'total' => (int) ($data['total_count'] ?? count($items)),
            'items' => $items,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function normalizeRepository(array $data): array
    {
        return [
            'githubId' => $data['id'] ?? null,
            'fullName' => $data['full_name'] ?? null,
            'owner' => $data['owner']['login'] ?? null,
            'ownerAvatarUrl' => $data['owner']['avatar_url'] ?? null,
            'name' => $data['name'] ?? null,
            'description' => $data['description'] ?? null,
            'homepage' => $data['homepage'] ?? null,
            'language' => $data['language'] ?? null,
            'stars' => $data['stargazers_count'] ?? null,
            'forks' => $data['forks_count'] ?? null,
            'watchers' => $data['subscribers_count'] ?? null,
            'openIssues' => $data['open_issues_count'] ?? null,
            'topics' => is_array($data['topics'] ?? null) ? array_values($data['topics']) : [],
            'license' => $data['license']['name'] ?? null,
            'licenseSpdx' => $data['license']['spdx_id'] ?? null,
            'defaultBranch' => $data['default_branch'] ?? null,
            'createdAt' => $data['created_at'] ?? null,
            'updatedAt' => $data['updated_at'] ?? null,
            'pushedAt' => $data['pushed_at'] ?? null,
            'archived' => (bool) ($data['archived'] ?? false),
            'htmlUrl' => $data['html_url'] ?? null,
            'source' => 'github-api',
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private function repositoryFromPage(string $fullName): ?array
    {
        $html = $this->http->tryText(self::SITE.'/'.$fullName, ['Accept' => 'text/html'], [], 25);

        if ($html === null) {
            return null;
        }

        $data = Json::after($html, '"sidebarAboutData":');

        if ($data === null) {
            return null;
        }

        $topics = [];
        foreach ($data['topics'] ?? [] as $topic) {
            if (is_array($topic) && isset($topic['name'])) {
                $topics[] = $topic['name'];
            }
        }

        [$owner, $name] = array_pad(explode('/', $fullName, 2), 2, null);

        return [
            'githubId' => null,
            'fullName' => $fullName,
            'owner' => $owner,
            'ownerAvatarUrl' => null,
            'name' => $name,
            'description' => $data['description'] ?? null,
            'homepage' => $data['website'] ?? null,
            'language' => null,
            'stars' => $data['stargazerCount'] ?? null,
            'forks' => $data['forksCount'] ?? null,
            'watchers' => $data['watcherCount'] ?? null,
            'openIssues' => null,
            'topics' => $topics,
            'license' => null,
            'licenseSpdx' => null,
            'defaultBranch' => null,
            'createdAt' => null,
            'updatedAt' => null,
            'pushedAt' => null,
            'archived' => false,
            'htmlUrl' => self::SITE.'/'.$fullName,
            'source' => 'github-page',
        ];
    }

    /**
     * @return array<string, string>
     */
    private function headers(): array
    {
        $headers = [
            'Accept' => 'application/vnd.github+json',
            'X-GitHub-Api-Version' => '2022-11-28',
        ];

        $token = config('services.github.token');

        if (is_string($token) && $token !== '') {
            $headers['Authorization'] = 'Bearer '.$token;
        }

        return $headers;
    }
}
