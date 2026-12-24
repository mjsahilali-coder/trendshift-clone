<?php

namespace App\Jobs;

use App\Services\TrendshiftService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;

class SyncRepositorySnapshotJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 2;

    public function __construct(
        public readonly string $repositoryId
    ) {}

    public function handle(TrendshiftService $service): void
    {
        try {
            $service->getRepoDetail($this->repositoryId);
        } catch (\Throwable $e) {
            Log::warning('SyncRepositorySnapshotJob failed', [
                'repository_id' => $this->repositoryId,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
