<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ApiCacheEntry extends Model
{
    protected $table = 'api_cache_entries';

    protected $primaryKey = 'key';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = ['key', 'payload', 'expires_at'];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'expires_at' => 'datetime',
        ];
    }
}
