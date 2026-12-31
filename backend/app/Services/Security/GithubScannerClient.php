<?php

namespace App\Services\Security;

use App\Exceptions\UpstreamException;
use App\Services\HttpClient;
use RuntimeException;

class GithubScannerClient
{
    public function __construct(private readonly HttpClient $http)
    {
    }

    /**
     * @return array<string, mixed>
     */
    public function repository(string $fullName): array
    {
        $url = 'https://api.github.com/repos/'.$this->encodeRepoPath($fullName);

        try {
            $data = $this->http->json($url, $this->headers(), [], 20);
        } catch (UpstreamException $exception) {
            throw new RuntimeException($this->describeFailure($exception), 0, $exception);
        }

        return [
            'full_name' => (string) ($data['full_name'] ?? $fullName),
            'default_branch' => (string) ($data['default_branch'] ?? 'main'),
            'language' => $data['language'] ?? null,
            'archived' => (bool) ($data['archived'] ?? false),
            'private' => (bool) ($data['private'] ?? false),
            'size_kb' => (int) ($data['size'] ?? 0),
            'pushed_at' => $data['pushed_at'] ?? null,
            'html_url' => $data['html_url'] ?? null,
        ];
    }

    /**
     * @return array{files: array<int, array{path: string, size: int}>, truncated: bool, sha: ?string}
     */
    public function tree(string $fullName, string $ref): array
    {
        $url = 'https://api.github.com/repos/'.$this->encodeRepoPath($fullName).'/git/trees/'.rawurlencode($ref);

        try {
            $data = $this->http->json($url, $this->headers(), ['recursive' => 1], 25);
        } catch (UpstreamException $exception) {
            throw new RuntimeException($this->describeFailure($exception), 0, $exception);
        }

        $files = [];
        foreach (($data['tree'] ?? []) as $entry) {
            if (! is_array($entry) || ($entry['type'] ?? null) !== 'blob') {
                continue;
            }
            $path = (string) ($entry['path'] ?? '');
            if ($path === '') {
                continue;
            }
            $files[] = [
                'path' => $path,
                'size' => (int) ($entry['size'] ?? 0),
            ];
        }

        return [
            'files' => $files,
            'truncated' => (bool) ($data['truncated'] ?? false),
            'sha' => isset($data['sha']) ? (string) $data['sha'] : null,
        ];
    }

    /**
     * Fetch raw text contents for selected repository paths. Never executes code.
     *
     * @param  array<int, string>  $paths
     * @return array<string, string> path => content (only successfully fetched files)
     */
    public function files(string $fullName, string $ref, array $paths): array
    {
        $contents = [];
        foreach (array_chunk(array_values(array_unique($paths)), 20) as $batch) {
            $requests = [];
            foreach ($batch as $path) {
                $encodedPath = implode('/', array_map('rawurlencode', explode('/', $path)));
                $requests[$path] = [
                    'url' => 'https://raw.githubusercontent.com/'.$this->encodeRepoPath($fullName).'/'.rawurlencode($ref).'/'.$encodedPath,
                    'timeout' => 15000,
                ];
            }
            foreach ($this->http->getMany($requests) as $path => $body) {
                if (is_string($body)) {
                    $contents[(string) $path] = $body;
                }
            }
        }

        return $contents;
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
        $token = (string) config('services.github.token', '');
        if ($token !== '') {
            $headers['Authorization'] = 'Bearer '.$token;
        }

        return $headers;
    }

    private function encodeRepoPath(string $fullName): string
    {
        return implode('/', array_map('rawurlencode', explode('/', trim($fullName, '/'))));
    }

    private function describeFailure(UpstreamException $exception): string
    {
        if ($exception->status === 404) {
            return 'Repository was not found on GitHub or is private.';
        }
        if ($exception->rateLimited) {
            return 'GitHub API rate limit reached. Please try again later.';
        }
        if ($exception->status !== null) {
            return sprintf('GitHub API request failed with status %d.', $exception->status);
        }

        return 'GitHub API request failed. Please try again later.';
    }
}
