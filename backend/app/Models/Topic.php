<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Topic extends Model
{
    protected $fillable = [
        'slug',
        'name',
        'description',
        'repo_count',
        'featured',
        'last_synced_at',
    ];

    protected function casts(): array
    {
        return [
            'featured' => 'boolean',
            'last_synced_at' => 'datetime',
        ];
    }
}
