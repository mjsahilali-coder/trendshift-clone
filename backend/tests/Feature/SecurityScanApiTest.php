<?php

namespace Tests\Feature;

use App\Jobs\DispatchBulkSecurityScansJob;
use App\Jobs\RunSecurityScanJob;
use App\Models\Repository;
use App\Models\SecurityScan;
use App\Services\Security\RepositorySecurityScanner;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use RuntimeException;
use Tests\TestCase;

class SecurityScanApiTest extends TestCase
{
    use RefreshDatabase;

    private function makeRepository(string $id, string $fullName, int $stars = 10): Repository
    {
        return Repository::create([
            'id' => $id,
            'full_name' => $fullName,
            'stars' => $stars,
            'github_url' => 'https://github.com/'.$fullName,
        ]);
    }

    private function makeScan(Repository $repository, string $status, array $attributes = []): SecurityScan
    {
        return SecurityScan::create(array_merge([
            'repository_id' => $repository->id,
            'repository_full_name' => $repository->full_name,
            'status' => $status,
            'trigger_type' => 'manual',
            'scanner_version' => RepositorySecurityScanner::VERSION,
        ], $attributes));
    }

    public function test_scan_all_queues_bulk_dispatcher_and_skips_active_scans(): void
    {
        Queue::fake();

        $this->makeRepository('101', 'acme/alpha', 50);
        $active = $this->makeRepository('102', 'acme/beta', 40);
        $this->makeRepository('103', 'acme/gamma', 30);

        $this->makeScan($active, SecurityScan::STATUS_RUNNING, ['started_at' => now()]);

        $response = $this->postJson('/api/security-scans/scan-all');

        $response->assertStatus(202)->assertJson([
            'total' => 3,
            'started' => 2,
            'skipped' => 1,
            'failed' => 0,
        ]);

        $this->assertDatabaseCount('security_scans', 3);
        $this->assertDatabaseHas('security_scans', [
            'repository_id' => '101',
            'status' => SecurityScan::STATUS_QUEUED,
            'trigger_type' => 'bulk',
        ]);
        $this->assertDatabaseHas('security_scans', [
            'repository_id' => '103',
            'status' => SecurityScan::STATUS_QUEUED,
            'trigger_type' => 'bulk',
        ]);
        $this->assertSame(1, SecurityScan::where('repository_id', '102')->count());

        Queue::assertPushed(
            DispatchBulkSecurityScansJob::class,
            fn (DispatchBulkSecurityScansJob $job): bool => count($job->scanIds) === 2
        );
    }

    public function test_scan_all_fails_stale_running_scans_and_requeues_them(): void
    {
        Queue::fake();

        $repository = $this->makeRepository('201', 'acme/stale');
        $stale = $this->makeScan($repository, SecurityScan::STATUS_RUNNING, [
            'started_at' => now()->subMinutes(20),
        ]);

        $this->postJson('/api/security-scans/scan-all')
            ->assertStatus(202)
            ->assertJson(['started' => 1, 'skipped' => 0]);

        $stale->refresh();
        $this->assertSame(SecurityScan::STATUS_FAILED, $stale->status);
        $this->assertStringContainsString('interrupted', (string) $stale->error_message);
        $this->assertNotNull($stale->completed_at);

        $this->assertDatabaseHas('security_scans', [
            'repository_id' => '201',
            'status' => SecurityScan::STATUS_QUEUED,
        ]);
    }

    public function test_dispatch_bulk_job_chunks_scan_ids(): void
    {
        Queue::fake();

        (new DispatchBulkSecurityScansJob(range(1, 10)))->handle();

        Queue::assertPushed(RunSecurityScanJob::class, 8);
        Queue::assertPushed(DispatchBulkSecurityScansJob::class, 1);
        Queue::assertPushed(
            DispatchBulkSecurityScansJob::class,
            fn (DispatchBulkSecurityScansJob $job): bool => $job->scanIds === [9, 10]
        );
    }

    public function test_failed_job_marks_running_scan_as_failed(): void
    {
        $repository = $this->makeRepository('301', 'acme/broken');
        $scan = $this->makeScan($repository, SecurityScan::STATUS_RUNNING, [
            'started_at' => now()->subSeconds(45),
        ]);

        (new RunSecurityScanJob($scan->id))->failed(new RuntimeException('Worker killed'));

        $scan->refresh();
        $this->assertSame(SecurityScan::STATUS_FAILED, $scan->status);
        $this->assertStringContainsString('interrupted', (string) $scan->error_message);
        $this->assertNotNull($scan->completed_at);
        $this->assertNotNull($scan->duration_ms);
    }

    public function test_failed_job_does_not_overwrite_completed_scan(): void
    {
        $repository = $this->makeRepository('302', 'acme/done');
        $scan = $this->makeScan($repository, SecurityScan::STATUS_COMPLETED, [
            'started_at' => now()->subMinutes(5),
            'completed_at' => now()->subMinutes(4),
            'score' => 90,
        ]);

        (new RunSecurityScanJob($scan->id))->failed(new RuntimeException('Duplicate delivery'));

        $scan->refresh();
        $this->assertSame(SecurityScan::STATUS_COMPLETED, $scan->status);
        $this->assertSame(90, $scan->score);
    }
}
