<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RepositorySnapshot extends Model
{
    protected $fillable = ['repository_key', 'snapshot_date', 'stars', 'forks', 'source'];

    protected function casts(): array
    {
        return [
            'snapshot_date' => 'date',
            'stars' => 'integer',
            'forks' => 'integer',
        ];
    }
}
