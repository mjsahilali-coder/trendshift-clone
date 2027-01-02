<?php

namespace App\Jobs;

use App\Models\SecurityScan;
use App\Models\SecurityScanFinding;
use App\Services\Security\RepositorySecurityScanner;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Throwable;

class RunSecurityScanJob implements ShouldQueue
{
    use Queueable;

    public $timeout = 180;

    public $tries = 1;

    public function __construct(public readonly int $scanId)
    {
        $this->onConnection('database');
        $this->onQueue('security');
    }

    public function handle(RepositorySecurityScanner $scanner): void
    {
        $scan = SecurityScan::find($this->scanId);
        if (! $scan || $scan->status === SecurityScan::STATUS_COMPLETED) {
            return;
        }

        $scan->update([
            'status' => SecurityScan::STATUS_RUNNING,
            'started_at' => now(),
            'error_message' => null,
        ]);

        $started = microtime(true);

        try {
            $result = $scanner->scan($scan->repository_full_name);

            DB::transaction(function () use ($scan, $result, $started): void {
                $scan->findings()->delete();

                $fingerprints = [];
                foreach ($result['findings'] as $finding) {
                    $fingerprint = (string) ($finding['fingerprint'] ?? '');
                    if ($fingerprint !== '') {
                        if (isset($fingerprints[$fingerprint])) {
                            continue;
                        }
                        $fingerprints[$fingerprint] = true;
                    }
                    $scan->findings()->create($finding);
                }

                $counts = $result['counts'];
                $scan->update([
                    'status' => SecurityScan::STATUS_COMPLETED,
                    'score' => $result['score'],
                    'overall_status' => $result['overall_status'],
                    'critical_count' => $counts['critical'],
                    'high_count' => $counts['high'],
                    'medium_count' => $counts['medium'],
                    'low_count' => $counts['low'],
                    'total_findings' => $result['total_findings'],
                    'files_scanned' => $result['files_scanned'],
                    'dependencies_checked' => $result['dependencies_checked'],
                    'duration_ms' => (int) round((microtime(true) - $started) * 1000),
                    'completed_at' => now(),
                    'metadata' => $result['metadata'],
                ]);
            });
        } catch (Throwable $exception) {
            $message = $exception instanceof RuntimeException
                ? $exception->getMessage()
                : 'Security scan failed due to an unexpected scanner error.';
            $message = trim(preg_replace('/\s+/', ' ', $message) ?? $message);

            $scan->update([
                'status' => SecurityScan::STATUS_FAILED,
                'completed_at' => now(),
                'duration_ms' => (int) round((microtime(true) - $started) * 1000),
                'error_message' => mb_substr($message, 0, 500),
            ]);
        }
    }

    public function failed(?Throwable $exception): void
    {
        $scan = SecurityScan::find($this->scanId);
        if (! $scan || in_array($scan->status, [SecurityScan::STATUS_COMPLETED, SecurityScan::STATUS_FAILED], true)) {
            return;
        }

        $scan->update([
            'status' => SecurityScan::STATUS_FAILED,
            'completed_at' => now(),
            'duration_ms' => $scan->started_at !== null
                ? (int) round($scan->started_at->diffInMilliseconds(now()))
                : null,
            'error_message' => 'Security scan was interrupted before it could finish. Please run the scan again.',
        ]);
    }
}
