<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RepositoryPlacement extends Model
{
    protected $fillable = [
        'repository_key',
        'tier',
        'period_key',
        'language',
        'rank',
        'score',
        'stars_gained',
        'forks_gained',
    ];

    protected function casts(): array
    {
        return [
            'rank' => 'integer',
            'score' => 'integer',
            'stars_gained' => 'integer',
            'forks_gained' => 'integer',
        ];
    }
}
