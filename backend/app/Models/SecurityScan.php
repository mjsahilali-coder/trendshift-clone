<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SecurityScan extends Model
{
    public const STATUS_QUEUED = 'queued';
    public const STATUS_RUNNING = 'running';
    public const STATUS_COMPLETED = 'completed';
    public const STATUS_FAILED = 'failed';

    protected $fillable = [
        'repository_id',
        'repository_full_name',
        'requested_by',
        'previous_scan_id',
        'status',
        'score',
        'overall_status',
        'critical_count',
        'high_count',
        'medium_count',
        'low_count',
        'total_findings',
        'files_scanned',
        'dependencies_checked',
        'duration_ms',
        'trigger_type',
        'scanner_version',
        'started_at',
        'completed_at',
        'error_message',
        'metadata',
    ];

    protected function casts(): array
    {
        return [
            'score' => 'integer',
            'critical_count' => 'integer',
            'high_count' => 'integer',
            'medium_count' => 'integer',
            'low_count' => 'integer',
            'total_findings' => 'integer',
            'files_scanned' => 'integer',
            'dependencies_checked' => 'integer',
            'duration_ms' => 'integer',
            'started_at' => 'datetime',
            'completed_at' => 'datetime',
            'metadata' => 'array',
        ];
    }

    public function findings(): HasMany
    {
        return $this->hasMany(SecurityScanFinding::class);
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by');
    }

    public function previousScan(): BelongsTo
    {
        return $this->belongsTo(self::class, 'previous_scan_id');
    }

    public function isActive(): bool
    {
        return in_array($this->status, [self::STATUS_QUEUED, self::STATUS_RUNNING], true);
    }
}
