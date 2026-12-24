<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Developer extends Model
{
    protected $fillable = [
        'github_id',
        'username',
        'name',
        'avatar_url',
        'bio',
        'company',
        'location',
        'blog',
        'followers',
        'following',
        'public_repos',
        'last_synced_at',
    ];

    protected function casts(): array
    {
        return [
            'last_synced_at' => 'datetime',
        ];
    }
}
