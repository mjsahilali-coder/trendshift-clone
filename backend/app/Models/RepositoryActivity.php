<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RepositoryActivity extends Model
{
    protected $fillable = [
        'repository_id',
        'period_type',
        'period_date',
        'stars',
        'forks',
        'prs_merged',
        'commits',
        'rank',
    ];

    protected function casts(): array
    {
        return [
            'period_date' => 'date',
        ];
    }
}
