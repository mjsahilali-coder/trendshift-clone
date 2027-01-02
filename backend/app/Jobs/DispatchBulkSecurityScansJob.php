<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class DispatchBulkSecurityScansJob implements ShouldQueue
{
    use Queueable;

    private const CHUNK_SIZE = 8;

    public $timeout = 180;

    public $tries = 1;

    /**
     * @param  array<int, int>  $scanIds
     */
    public function __construct(public readonly array $scanIds)
    {
        $this->onConnection('database');
        $this->onQueue('security');
    }

    public function handle(): void
    {
        $chunk = array_slice($this->scanIds, 0, self::CHUNK_SIZE);
        $remaining = array_slice($this->scanIds, self::CHUNK_SIZE);

        foreach ($chunk as $scanId) {
            RunSecurityScanJob::dispatch($scanId);
        }

        if ($remaining !== []) {
            self::dispatch(array_values($remaining));
        }
    }
}
