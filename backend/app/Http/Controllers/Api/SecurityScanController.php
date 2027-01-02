<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\DispatchBulkSecurityScansJob;
use App\Jobs\RunSecurityScanJob;
use App\Models\Repository;
use App\Models\SecurityScan;
use App\Models\SecurityScanFinding;
use App\Models\User;
use App\Services\Security\RepositorySecurityScanner;
use App\Services\TrendshiftService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Throwable;

class SecurityScanController extends Controller
{
    public function __construct(private readonly TrendshiftService $trendshift)
    {
    }

    public function latest(Request $request, string $id): JsonResponse
    {
        $repository = $this->resolveRepository($id);
        if ($repository === null) {
            return response()->json(['message' => 'Repository not found'], 404);
        }

        $latest = SecurityScan::with(['findings', 'requester'])
            ->where('repository_id', $repository['id'])
            ->orderByDesc('id')
            ->first();

        $history = SecurityScan::query()
            ->where('repository_id', $repository['id'])
            ->where('status', SecurityScan::STATUS_COMPLETED)
            ->orderByDesc('completed_at')
            ->orderByDesc('id')
            ->limit(20)
            ->get()
            ->map(fn (SecurityScan $scan): array => $this->formatScan($scan, false, null));

        return response()->json([
            'repository' => $repository,
            'latest' => $latest !== null ? $this->formatScan($latest, true, $this->computeDifference($latest)) : null,
            'history' => $history->values(),
        ]);
    }

    public function overview(): JsonResponse
    {
        $this->sweepStaleRunningScans();

        $repositories = Repository::query()
            ->orderByDesc('stars')
            ->orderBy('full_name')
            ->get(['id', 'full_name', 'github_url', 'stars', 'language']);

        $latestIds = SecurityScan::query()
            ->selectRaw('MAX(id) as id')
            ->groupBy('repository_id')
            ->pluck('id');

        $latestScans = SecurityScan::query()
            ->whereIn('id', $latestIds)
            ->get()
            ->keyBy(fn (SecurityScan $scan): string => (string) $scan->repository_id);

        $summary = [
            'total_repositories' => $repositories->count(),
            'scanned' => 0,
            'unscanned' => 0,
            'queued' => 0,
            'running' => 0,
            'failed' => 0,
            'secure' => 0,
            'warning' => 0,
            'critical' => 0,
            'total_findings' => 0,
            'average_score' => null,
        ];
        $scoreTotal = 0;
        $scoreCount = 0;

        $rows = $repositories->map(function (Repository $repository) use ($latestScans, &$summary, &$scoreTotal, &$scoreCount): array {
            $scan = $latestScans->get((string) $repository->id);
            $scanData = null;

            if ($scan === null) {
                $summary['unscanned']++;
            } else {
                $scanData = [
                    'id' => $scan->id,
                    'repository_id' => (string) $scan->repository_id,
                    'repository_full_name' => $scan->repository_full_name,
                    'status' => $scan->status,
                    'score' => $scan->score,
                    'overall_status' => $scan->overall_status,
                    'counts' => [
                        'critical' => (int) $scan->critical_count,
                        'high' => (int) $scan->high_count,
                        'medium' => (int) $scan->medium_count,
                        'low' => (int) $scan->low_count,
                    ],
                    'total_findings' => (int) $scan->total_findings,
                    'files_scanned' => (int) $scan->files_scanned,
                    'dependencies_checked' => (int) $scan->dependencies_checked,
                    'duration_ms' => $scan->duration_ms,
                    'scanned_at' => $scan->completed_at?->toIso8601String(),
                    'started_at' => $scan->started_at?->toIso8601String(),
                    'created_at' => $scan->created_at?->toIso8601String(),
                    'error_message' => $scan->error_message,
                ];

                if ($scan->status === SecurityScan::STATUS_COMPLETED) {
                    $summary['scanned']++;
                    $summary['total_findings'] += (int) $scan->total_findings;
                    $scoreTotal += (int) ($scan->score ?? 0);
                    $scoreCount++;
                    $overall = in_array($scan->overall_status, ['secure', 'warning', 'critical'], true)
                        ? $scan->overall_status
                        : 'warning';
                    $summary[$overall]++;
                } elseif ($scan->status === SecurityScan::STATUS_QUEUED) {
                    $summary['queued']++;
                } elseif ($scan->status === SecurityScan::STATUS_RUNNING) {
                    $summary['running']++;
                } else {
                    $summary['failed']++;
                }
            }

            return [
                'id' => (string) $repository->id,
                'full_name' => (string) $repository->full_name,
                'github_url' => $repository->github_url,
                'stars' => (int) $repository->stars,
                'language' => $repository->language,
                'scan' => $scanData,
            ];
        })->values()->all();

        $summary['average_score'] = $scoreCount > 0 ? (int) round($scoreTotal / $scoreCount) : null;

        $recentScans = SecurityScan::query()
            ->with('requester')
            ->whereIn('status', [SecurityScan::STATUS_COMPLETED, SecurityScan::STATUS_FAILED])
            ->orderByDesc('completed_at')
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->map(fn (SecurityScan $scan): array => [
                'id' => $scan->id,
                'repository_id' => (string) $scan->repository_id,
                'repository_full_name' => $scan->repository_full_name,
                'status' => $scan->status,
                'score' => $scan->score,
                'overall_status' => $scan->overall_status,
                'total_findings' => (int) $scan->total_findings,
                'scanned_at' => $scan->completed_at?->toIso8601String(),
                'started_at' => $scan->started_at?->toIso8601String(),
                'created_at' => $scan->created_at?->toIso8601String(),
                'trigger_type' => $scan->trigger_type,
                'error_message' => $scan->error_message,
                'requested_by' => $scan->requester !== null ? [
                    'id' => $scan->requester->id,
                    'name' => $scan->requester->name,
                    'is_admin' => $scan->requester->isAdmin(),
                ] : null,
            ])
            ->values()
            ->all();

        return response()->json([
            'summary' => $summary,
            'repositories' => $rows,
            'recent_scans' => $recentScans,
        ]);
    }

    public function projectFindings(Request $request): JsonResponse
    {
        $severity = strtolower(trim((string) $request->query('severity', '')));
        if (! in_array($severity, ['critical', 'high', 'medium', 'low'], true)) {
            $severity = '';
        }

        $category = trim((string) $request->query('category', ''));
        $search = trim((string) $request->query('search', ''));
        $page = max(1, (int) $request->query('page', 1));
        $perPage = min(100, max(10, (int) $request->query('per_page', 50)));

        $latestCompletedIds = SecurityScan::query()
            ->selectRaw('MAX(id) as id')
            ->where('status', SecurityScan::STATUS_COMPLETED)
            ->groupBy('repository_id')
            ->pluck('id');

        $base = SecurityScanFinding::query()
            ->join('security_scans', 'security_scans.id', '=', 'security_scan_findings.security_scan_id')
            ->whereIn('security_scan_findings.security_scan_id', $latestCompletedIds);

        $severityCounts = (clone $base)
            ->selectRaw('security_scan_findings.severity, COUNT(*) as aggregate')
            ->groupBy('security_scan_findings.severity')
            ->pluck('aggregate', 'security_scan_findings.severity');

        $counts = [
            'critical' => (int) ($severityCounts['critical'] ?? 0),
            'high' => (int) ($severityCounts['high'] ?? 0),
            'medium' => (int) ($severityCounts['medium'] ?? 0),
            'low' => (int) ($severityCounts['low'] ?? 0),
        ];
        $counts['total'] = array_sum($counts);

        $query = (clone $base)->select([
            'security_scan_findings.id',
            'security_scan_findings.security_scan_id',
            'security_scan_findings.fingerprint',
            'security_scan_findings.category',
            'security_scan_findings.severity',
            'security_scan_findings.confidence',
            'security_scan_findings.title',
            'security_scan_findings.description',
            'security_scan_findings.recommendation',
            'security_scan_findings.file_path',
            'security_scan_findings.line_number',
            'security_scan_findings.package_name',
            'security_scan_findings.package_version',
            'security_scan_findings.vulnerability_id',
            'security_scan_findings.evidence_redacted',
            'security_scan_findings.references',
            'security_scans.repository_id',
            'security_scans.repository_full_name',
            'security_scans.completed_at',
        ]);

        if ($severity !== '') {
            $query->where('security_scan_findings.severity', $severity);
        }
        if ($category !== '') {
            $query->where('security_scan_findings.category', $category);
        }
        if ($search !== '') {
            $like = '%'.str_replace(['%', '_'], ['\\%', '\\_'], $search).'%';
            $query->where(function ($inner) use ($like): void {
                $inner->where('security_scan_findings.title', 'like', $like)
                    ->orWhere('security_scan_findings.file_path', 'like', $like)
                    ->orWhere('security_scan_findings.package_name', 'like', $like)
                    ->orWhere('security_scan_findings.vulnerability_id', 'like', $like)
                    ->orWhere('security_scans.repository_full_name', 'like', $like);
            });
        }

        $filteredTotal = (clone $query)->count();

        $items = $query
            ->orderByRaw("CASE security_scan_findings.severity WHEN 'critical' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END")
            ->orderBy('security_scans.repository_full_name')
            ->orderBy('security_scan_findings.id')
            ->forPage($page, $perPage)
            ->get();

        $findings = $items->map(fn (SecurityScanFinding $finding): array => [
            'id' => $finding->id,
            'security_scan_id' => $finding->security_scan_id,
            'repository_id' => (string) $finding->repository_id,
            'repository_full_name' => (string) $finding->repository_full_name,
            'fingerprint' => $finding->fingerprint,
            'category' => $finding->category,
            'severity' => $finding->severity,
            'confidence' => $finding->confidence,
            'title' => $finding->title,
            'description' => $finding->description,
            'recommendation' => $finding->recommendation,
            'file_path' => $finding->file_path,
            'line_number' => $finding->line_number,
            'package_name' => $finding->package_name,
            'package_version' => $finding->package_version,
            'vulnerability_id' => $finding->vulnerability_id,
            'evidence_redacted' => $finding->evidence_redacted,
            'references' => $finding->references ?? [],
            'scanned_at' => $finding->completed_at ? \Illuminate\Support\Carbon::parse($finding->completed_at)->toIso8601String() : null,
        ])->values()->all();

        return response()->json([
            'summary' => $counts,
            'findings' => $findings,
            'page' => $page,
            'per_page' => $perPage,
            'filtered_total' => $filteredTotal,
            'has_more' => $page * $perPage < $filteredTotal,
        ]);
    }

    public function scanAll(Request $request): JsonResponse
    {
        if (! Cache::add('security-scan:bulk:create', 1, 15)) {
            return response()->json([
                'message' => 'A scan of all repositories is already being started. Please wait a few seconds and try again.',
            ], 429);
        }

        try {
            $this->sweepStaleRunningScans();

            $requester = $this->optionalUser($request);
            $repositories = Repository::query()
                ->orderByDesc('stars')
                ->orderBy('id')
                ->get(['id', 'full_name']);

            $activeRepositoryIds = SecurityScan::query()
                ->whereIn('status', [SecurityScan::STATUS_QUEUED, SecurityScan::STATUS_RUNNING])
                ->pluck('repository_id')
                ->map(fn ($id): string => (string) $id)
                ->flip();

            $previousScanIds = SecurityScan::query()
                ->where('status', SecurityScan::STATUS_COMPLETED)
                ->selectRaw('repository_id, MAX(id) as id')
                ->groupBy('repository_id')
                ->pluck('id', 'repository_id')
                ->mapWithKeys(fn ($id, $repositoryId): array => [(string) $repositoryId => (int) $id]);

            $now = now();
            $rows = [];
            $eligibleIds = [];
            $skipped = 0;

            foreach ($repositories as $repository) {
                $repositoryId = (string) $repository->id;
                $fullName = (string) $repository->full_name;

                if ($fullName === '' || $activeRepositoryIds->has($repositoryId)) {
                    $skipped++;
                    continue;
                }

                $eligibleIds[] = $repositoryId;
                $rows[] = [
                    'repository_id' => $repositoryId,
                    'repository_full_name' => $fullName,
                    'requested_by' => $requester?->id,
                    'previous_scan_id' => $previousScanIds->get($repositoryId),
                    'status' => SecurityScan::STATUS_QUEUED,
                    'trigger_type' => 'bulk',
                    'scanner_version' => RepositorySecurityScanner::VERSION,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            foreach (array_chunk($rows, 50) as $chunk) {
                SecurityScan::insert($chunk);
            }

            $scanIds = $eligibleIds === []
                ? []
                : SecurityScan::query()
                    ->whereIn('repository_id', $eligibleIds)
                    ->where('trigger_type', 'bulk')
                    ->where('status', SecurityScan::STATUS_QUEUED)
                    ->orderBy('id')
                    ->pluck('id')
                    ->map(fn ($id): int => (int) $id)
                    ->all();

            if ($scanIds !== []) {
                try {
                    DispatchBulkSecurityScansJob::dispatch($scanIds);
                } catch (Throwable) {
                    SecurityScan::query()
                        ->whereIn('id', $scanIds)
                        ->update([
                            'status' => SecurityScan::STATUS_FAILED,
                            'completed_at' => $now,
                            'error_message' => 'Unable to queue the security scan. Please try again later.',
                            'updated_at' => $now,
                        ]);

                    return response()->json([
                        'message' => 'Unable to queue the security scan. Please try again later.',
                    ], 500);
                }
            }

            $started = count($scanIds);

            $message = $started > 0
                ? "Queued {$started} repositories for security scanning. Progress updates automatically."
                : ($skipped > 0
                    ? 'All repositories already have a queued or running security scan.'
                    : 'No repositories were available to scan.');

            return response()->json([
                'total' => $repositories->count(),
                'started' => $started,
                'skipped' => $skipped,
                'failed' => 0,
                'message' => $message,
            ], 202);
        } finally {
            Cache::forget('security-scan:bulk:create');
        }
    }

    public function store(Request $request, string $id): JsonResponse
    {
        $repository = $this->resolveRepository($id);
        if ($repository === null) {
            return response()->json(['message' => 'Repository not found'], 404);
        }

        $lockKey = 'security-scan:create:'.sha1($repository['id']);
        $this->sweepStaleRunningScans();
        if (! Cache::add($lockKey, 1, 10)) {
            $active = $this->activeScan($repository['id']);
            if ($active !== null) {
                return response()->json([
                    'scan' => $this->formatScan($active, false, null),
                    'started' => false,
                    'deduplicated' => true,
                    'message' => 'A security scan is already queued or running for this repository.',
                ], 202);
            }

            return response()->json([
                'message' => 'A security scan request is already being created. Please try again shortly.',
            ], 429);
        }

        try {
            $active = $this->activeScan($repository['id']);
            if ($active !== null) {
                return response()->json([
                    'scan' => $this->formatScan($active, false, null),
                    'started' => false,
                    'deduplicated' => true,
                    'message' => 'A security scan is already queued or running for this repository.',
                ], 202);
            }

            $previous = SecurityScan::query()
                ->where('repository_id', $repository['id'])
                ->where('status', SecurityScan::STATUS_COMPLETED)
                ->orderByDesc('completed_at')
                ->orderByDesc('id')
                ->first();

            $requester = $this->optionalUser($request);

            $scan = SecurityScan::create([
                'repository_id' => $repository['id'],
                'repository_full_name' => $repository['full_name'],
                'requested_by' => $requester?->id,
                'previous_scan_id' => $previous?->id,
                'status' => SecurityScan::STATUS_QUEUED,
                'trigger_type' => $previous !== null ? 'rescan' : 'initial',
                'scanner_version' => \App\Services\Security\RepositorySecurityScanner::VERSION,
            ]);

            try {
                RunSecurityScanJob::dispatch($scan->id);
            } catch (Throwable) {
                $scan->update([
                    'status' => SecurityScan::STATUS_FAILED,
                    'completed_at' => now(),
                    'error_message' => 'Unable to queue the security scan. Please try again later.',
                ]);

                return response()->json([
                    'message' => 'Unable to queue the security scan. Please try again later.',
                ], 500);
            }

            return response()->json([
                'scan' => $this->formatScan($scan->fresh(['findings', 'requester']), false, null),
                'started' => true,
                'deduplicated' => false,
            ], 202);
        } finally {
            Cache::forget($lockKey);
        }
    }

    public function show(string $scan): JsonResponse
    {
        $record = SecurityScan::with(['findings', 'requester'])->findOrFail((int) $scan);

        return response()->json([
            'scan' => $this->formatScan($record, true, $this->computeDifference($record)),
        ]);
    }

    private function activeScan(string $repositoryId): ?SecurityScan
    {
        return SecurityScan::with(['findings', 'requester'])
            ->where('repository_id', $repositoryId)
            ->whereIn('status', [SecurityScan::STATUS_QUEUED, SecurityScan::STATUS_RUNNING])
            ->orderByDesc('id')
            ->first();
    }

    private function sweepStaleRunningScans(): void
    {
        if (! Cache::add('security-scan:stale-running-sweep', 1, 60)) {
            return;
        }

        // A running scan older than this cannot still be alive: the job timeout
        // plus retry_after window is at most ~7 minutes.
        SecurityScan::query()
            ->where('status', SecurityScan::STATUS_RUNNING)
            ->where('started_at', '<', now()->subMinutes(10))
            ->update([
                'status' => SecurityScan::STATUS_FAILED,
                'completed_at' => now(),
                'error_message' => 'Security scan was interrupted before it could finish. Please run the scan again.',
            ]);
    }

    /**
     * @return array{id: string, full_name: string, github_url: ?string}|null
     */
    private function resolveRepository(string $id): ?array
    {
        $id = trim($id);
        if ($id === '') {
            return null;
        }

        $repo = Repository::query()->find($id);
        if ($repo !== null) {
            return [
                'id' => (string) $repo->id,
                'full_name' => (string) $repo->full_name,
                'github_url' => $repo->github_url,
            ];
        }

        $owner = null;
        $name = null;
        if (preg_match('~^gh:([A-Za-z0-9_.-]+):([A-Za-z0-9_.-]+)$~', $id, $match)) {
            $owner = $match[1];
            $name = $match[2];
        } elseif (preg_match('~^([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+)$~', $id, $match)) {
            $owner = $match[1];
            $name = $match[2];
        }
        if ($owner !== null && $name !== null) {
            return [
                'id' => 'gh:'.$owner.':'.$name,
                'full_name' => $owner.'/'.$name,
                'github_url' => 'https://github.com/'.$owner.'/'.$name,
            ];
        }

        if (! preg_match('~^\d+$~', $id)) {
            return null;
        }

        try {
            $detail = $this->trendshift->getRepoDetail($id);
        } catch (Throwable) {
            return null;
        }

        $repoData = $detail['repo'] ?? null;
        if (! is_array($repoData) || empty($repoData['fullName'])) {
            return null;
        }

        return [
            'id' => (string) ($repoData['id'] ?? $id),
            'full_name' => (string) $repoData['fullName'],
            'github_url' => $repoData['githubUrl'] ?? null,
        ];
    }

    private function optionalUser(Request $request): ?User
    {
        try {
            $user = $request->user('sanctum');
            return $user instanceof User ? $user : null;
        } catch (Throwable) {
            return null;
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function formatScan(SecurityScan $scan, bool $withFindings, ?array $difference): array
    {
        $findings = [];
        if ($withFindings && $scan->status === SecurityScan::STATUS_COMPLETED) {
            $collection = $scan->relationLoaded('findings') ? $scan->findings : $scan->findings()->get();
            $findings = $collection->map(fn (SecurityScanFinding $finding): array => $this->formatFinding($finding))->values()->all();
        }

        $requester = $scan->relationLoaded('requester') ? $scan->requester : $scan->requester()->first();

        return [
            'id' => $scan->id,
            'repository_id' => $scan->repository_id,
            'repository_full_name' => $scan->repository_full_name,
            'status' => $scan->status,
            'score' => $scan->score,
            'overall_status' => $scan->overall_status,
            'counts' => [
                'critical' => (int) $scan->critical_count,
                'high' => (int) $scan->high_count,
                'medium' => (int) $scan->medium_count,
                'low' => (int) $scan->low_count,
            ],
            'total_findings' => (int) $scan->total_findings,
            'files_scanned' => (int) $scan->files_scanned,
            'dependencies_checked' => (int) $scan->dependencies_checked,
            'duration_ms' => $scan->duration_ms,
            'trigger_type' => $scan->trigger_type,
            'scanner_version' => $scan->scanner_version,
            'previous_scan_id' => $scan->previous_scan_id,
            'scanned_at' => $scan->completed_at?->toIso8601String(),
            'started_at' => $scan->started_at?->toIso8601String(),
            'created_at' => $scan->created_at?->toIso8601String(),
            'requested_by' => $requester !== null ? [
                'id' => $requester->id,
                'name' => $requester->name,
                'is_admin' => $requester->isAdmin(),
            ] : null,
            'error_message' => $scan->error_message,
            'metadata' => $scan->metadata,
            'findings' => $findings,
            'difference' => $difference,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formatFinding(SecurityScanFinding $finding): array
    {
        return [
            'id' => $finding->id,
            'fingerprint' => $finding->fingerprint,
            'category' => $finding->category,
            'severity' => $finding->severity,
            'confidence' => $finding->confidence,
            'title' => $finding->title,
            'description' => $finding->description,
            'recommendation' => $finding->recommendation,
            'file_path' => $finding->file_path,
            'line_number' => $finding->line_number,
            'package_name' => $finding->package_name,
            'package_version' => $finding->package_version,
            'vulnerability_id' => $finding->vulnerability_id,
            'evidence_redacted' => $finding->evidence_redacted,
            'references' => $finding->references ?? [],
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private function computeDifference(SecurityScan $scan): ?array
    {
        if ($scan->status !== SecurityScan::STATUS_COMPLETED || ! $scan->previous_scan_id) {
            return null;
        }

        $previous = SecurityScan::with('findings')->find($scan->previous_scan_id);
        if ($previous === null || $previous->status !== SecurityScan::STATUS_COMPLETED) {
            return null;
        }

        $currentFindings = $scan->relationLoaded('findings') ? $scan->findings : $scan->findings()->get();
        $previousByFingerprint = $previous->findings->keyBy('fingerprint');
        $currentByFingerprint = $currentFindings->keyBy('fingerprint');

        $newFindings = $currentFindings
            ->filter(fn (SecurityScanFinding $finding): bool => ! $previousByFingerprint->has($finding->fingerprint))
            ->map(fn (SecurityScanFinding $finding): array => $this->formatFinding($finding))
            ->values()
            ->all();

        $resolvedFindings = $previous->findings
            ->filter(fn (SecurityScanFinding $finding): bool => ! $currentByFingerprint->has($finding->fingerprint))
            ->map(fn (SecurityScanFinding $finding): array => $this->formatFinding($finding))
            ->values()
            ->all();

        return [
            'previous_scan_id' => $previous->id,
            'previous_score' => $previous->score,
            'previous_scanned_at' => $previous->completed_at?->toIso8601String(),
            'score_delta' => (int) ($scan->score ?? 0) - (int) ($previous->score ?? 0),
            'counts_delta' => [
                'critical' => (int) $scan->critical_count - (int) $previous->critical_count,
                'high' => (int) $scan->high_count - (int) $previous->high_count,
                'medium' => (int) $scan->medium_count - (int) $previous->medium_count,
                'low' => (int) $scan->low_count - (int) $previous->low_count,
            ],
            'new_count' => count($newFindings),
            'resolved_count' => count($resolvedFindings),
            'new_findings' => $newFindings,
            'resolved_findings' => $resolvedFindings,
        ];
    }
}
