<?php

namespace App\Console\Commands;

use App\Models\ApiCacheEntry;
use App\Models\Repository;
use App\Models\RepositorySnapshot;
use App\Services\TrendshiftService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class SyncTrendshiftCommand extends Command
{
    protected $signature = 'trendshift:sync {--prune-cache : Also delete expired API cache entries}';

    protected $description = 'Synchronize live trending repositories, topics, developers, and record historical snapshots';

    public function handle(TrendshiftService $service): int
    {
        $this->info('Starting Trendshift live synchronization...');

        foreach (['daily', 'weekly', 'monthly', 'yearly'] as $tier) {
            try {
                $feed = $service->getTrendingFeed($tier);
                $count = count($feed['repositories'] ?? []);
                $this->line("Synced {$tier} feed: {$count} repositories");
            } catch (\Throwable $e) {
                Log::warning("Failed syncing {$tier} feed", ['error' => $e->getMessage()]);
                $this->warn("Failed {$tier} feed: {$e->getMessage()}");
            }
        }

        try {
            $service->getTopicsList();
            $service->getTrendingDevelopers();
            $service->getGithubTrendingRepositories();
            $service->getLiveMentions();
            $service->getSignalPosts();
        } catch (\Throwable $e) {
            Log::warning('Partial secondary sync failure', ['error' => $e->getMessage()]);
        }

        // Record daily historical snapshots for all tracked repositories
        $today = now()->toDateString();
        $recorded = 0;
        Repository::query()->chunk(100, function ($repos) use ($today, &$recorded) {
            foreach ($repos as $repo) {
                $key = strtolower(trim((string) ($repo->full_name ?: "{$repo->owner}/{$repo->name}")));
                if ($key === '/' || $key === '') {
                    continue;
                }

                $snapshot = RepositorySnapshot::firstOrCreate(
                    [
                        'repository_key' => $key,
                        'snapshot_date' => $today,
                    ],
                    [
                        'stars' => (int) $repo->stars,
                        'forks' => (int) $repo->forks,
                        'source' => 'sync',
                    ]
                );

                if ($snapshot->wasRecentlyCreated) {
                    $recorded++;
                }
            }
        });

        $this->line("Recorded {$recorded} new historical repository snapshots for {$today}.");

        if ($this->option('prune-cache')) {
            $deleted = ApiCacheEntry::query()->where('expires_at', '<', now())->delete();
            $this->line("Pruned {$deleted} expired cache entries.");
        }

        $this->info('Trendshift sync completed.');

        return self::SUCCESS;
    }
}
