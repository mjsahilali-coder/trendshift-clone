<?php

namespace App\Services;

use App\Exceptions\UpstreamException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

class HttpClient
{
    private const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

    private const RETRYABLE_STATUSES = [429, 500, 502, 503, 504];

    private const MAX_ATTEMPTS = 3;

    public function get(string $url, array $headers = [], array $query = [], int $timeout = 20): Response
    {
        $attempt = 0;

        while (true) {
            $attempt++;

            try {
                $response = Http::withHeaders($headers)
                    ->withUserAgent(self::USER_AGENT)
                    ->timeout($timeout)
                    ->get($url, $query);
            } catch (ConnectionException $exception) {
                if ($attempt >= self::MAX_ATTEMPTS) {
                    throw new UpstreamException('Upstream connection failed', $url);
                }

                usleep(250_000 * $attempt);

                continue;
            }

            if ($response->successful()) {
                return $response;
            }

            if ($attempt < self::MAX_ATTEMPTS && in_array($response->status(), self::RETRYABLE_STATUSES, true)) {
                $retryAfter = (int) ($response->header('Retry-After') ?: 0);
                usleep(max(250_000 * $attempt, min($retryAfter, 3) * 1_000_000));

                continue;
            }

            throw UpstreamException::fromResponse($response, $url);
        }
    }

    /**
     * @return array<mixed>
     */
    public function json(string $url, array $headers = [], array $query = [], int $timeout = 20): array
    {
        $response = $this->get($url, $headers, $query, $timeout);
        $decoded = $response->json();

        if (! is_array($decoded)) {
            throw UpstreamException::invalidPayload($url);
        }

        return $decoded;
    }

    /**
     * @return array<mixed>|null
     */
    public function tryJson(string $url, array $headers = [], array $query = [], int $timeout = 20): ?array
    {
        try {
            return $this->json($url, $headers, $query, $timeout);
        } catch (UpstreamException) {
            return null;
        }
    }

    public function text(string $url, array $headers = [], array $query = [], int $timeout = 20): string
    {
        return $this->get($url, $headers, $query, $timeout)->body();
    }

    public function tryText(string $url, array $headers = [], array $query = [], int $timeout = 20): ?string
    {
        try {
            return $this->text($url, $headers, $query, $timeout);
        } catch (UpstreamException) {
            return null;
        }
    }

    public function tryGet(string $url, int $timeoutMs = 12000, array $headers = []): ?string
    {
        $timeoutSec = max(1, (int) ceil($timeoutMs / 1000));

        return $this->tryText($url, $headers, [], $timeoutSec);
    }

    /**
     * @return array<mixed>|null
     */
    public function tryGetJson(string $url, int $timeoutMs = 12000, array $headers = []): ?array
    {
        $timeoutSec = max(1, (int) ceil($timeoutMs / 1000));

        return $this->tryJson($url, $headers, [], $timeoutSec);
    }

    /**
     * Fetch multiple URLs concurrently, returning an associative array of body strings (or null on failure).
     *
     * @param  array<string, array{url: string, timeout?: int, headers?: array<string, string>}>  $requests
     * @return array<string, string|null>
     */
    public function getMany(array $requests): array
    {
        if ($requests === []) {
            return [];
        }

        $responses = Http::pool(function ($pool) use ($requests) {
            foreach ($requests as $key => $spec) {
                $timeoutSec = max(1, (int) ceil(($spec['timeout'] ?? 12000) / 1000));
                $headers = $spec['headers'] ?? [];
                $pool->as((string) $key)
                    ->withHeaders($headers)
                    ->withUserAgent(self::USER_AGENT)
                    ->timeout($timeoutSec)
                    ->get($spec['url']);
            }
        });

        $results = [];
        foreach (array_keys($requests) as $key) {
            $resp = $responses[$key] ?? null;
            $results[$key] = ($resp instanceof Response && $resp->successful()) ? $resp->body() : null;
        }

        return $results;
    }
}
