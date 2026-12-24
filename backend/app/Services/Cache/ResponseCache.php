<?php

namespace App\Services\Cache;

use App\Models\ApiCacheEntry;
use App\Support\CacheResult;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * MySQL backed response cache with single-flight refreshes and
 * stale-while-revalidate behaviour. Every caller of a given key shares the
 * stored value, so a page refresh never bypasses the cache.
 */
class ResponseCache
{
    public function remember(string $key, int $ttl, callable $resolver, int $stale = 0): CacheResult
    {
        $entry = $this->entry($key);

        if ($entry !== null && $entry->expires_at !== null && $entry->expires_at->isFuture()) {
            return $this->result($entry, false);
        }

        $lock = Cache::lock('api-cache:'.$key, 45);

        if ($lock->get()) {
            try {
                $value = $resolver();
                $this->put($key, $value, $ttl);

                return new CacheResult($value, now()->toIso8601String(), false);
            } catch (Throwable $exception) {
                if ($entry !== null && $this->withinStaleWindow($entry, $stale)) {
                    Log::warning('Serving stale cache entry after upstream failure', [
                        'key' => $key,
                        'reason' => $exception->getMessage(),
                    ]);

                    return $this->result($entry, true);
                }

                throw $exception;
            } finally {
                $lock->release();
            }
        }

        if ($entry !== null && $this->withinStaleWindow($entry, $stale)) {
            return $this->result($entry, true);
        }

        try {
            $waited = $lock->block(8, fn () => $this->entry($key));
        } catch (LockTimeoutException) {
            $waited = null;
        }

        if ($waited !== null && $waited->expires_at !== null && $waited->expires_at->isFuture()) {
            return $this->result($waited, false);
        }

        $value = $resolver();
        $this->put($key, $value, $ttl);

        return new CacheResult($value, now()->toIso8601String(), false);
    }

    public function put(string $key, mixed $value, int $ttl): void
    {
        ApiCacheEntry::query()->updateOrCreate(
            ['key' => $key],
            [
                'payload' => ['v' => $value, 'at' => now()->toIso8601String()],
                'expires_at' => now()->addSeconds($ttl),
            ],
        );
    }

    public function forget(string $key): void
    {
        ApiCacheEntry::query()->where('key', $key)->delete();
    }

    public function prune(): int
    {
        return ApiCacheEntry::query()
            ->whereNotNull('expires_at')
            ->where('expires_at', '<', now()->subDay())
            ->delete();
    }

    private function entry(string $key): ?ApiCacheEntry
    {
        return ApiCacheEntry::query()->find($key);
    }

    private function withinStaleWindow(ApiCacheEntry $entry, int $stale): bool
    {
        if ($stale <= 0) {
            return false;
        }

        $expiresAt = $entry->expires_at ?? $entry->created_at;

        return $expiresAt !== null && $expiresAt->copy()->addSeconds($stale)->isFuture();
    }

    private function result(ApiCacheEntry $entry, bool $stale): CacheResult
    {
        $payload = is_array($entry->payload) ? $entry->payload : [];

        return new CacheResult($payload['v'] ?? null, $payload['at'] ?? null, $stale);
    }
}
