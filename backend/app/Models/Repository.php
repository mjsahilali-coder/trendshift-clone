<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Repository extends Model
{
    protected $table = 'repositories';

    protected $primaryKey = 'id';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'github_id' => 'integer',
            'stars' => 'integer',
            'forks' => 'integer',
            'likes' => 'integer',
            'bookmarks' => 'integer',
            'contributors_count' => 'integer',
            'mentions' => 'array',
            'topics' => 'array',
            'metadata' => 'array',
            'github_created_at' => 'datetime',
            'last_commit_at' => 'datetime',
            'last_user_commit_at' => 'datetime',
        ];
    }
}
