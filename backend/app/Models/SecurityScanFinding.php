<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SecurityScanFinding extends Model
{
    protected $fillable = [
        'security_scan_id',
        'fingerprint',
        'category',
        'severity',
        'confidence',
        'title',
        'description',
        'recommendation',
        'file_path',
        'line_number',
        'package_name',
        'package_version',
        'vulnerability_id',
        'evidence_redacted',
        'references',
    ];

    protected function casts(): array
    {
        return [
            'line_number' => 'integer',
            'references' => 'array',
        ];
    }

    public function scan(): BelongsTo
    {
        return $this->belongsTo(SecurityScan::class);
    }
}
