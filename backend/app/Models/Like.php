<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Like extends Model
{
    protected $fillable = ['user_id', 'repository_key', 'full_name'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
