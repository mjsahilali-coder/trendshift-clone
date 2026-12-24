<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SubmittedRepository extends Model
{
    protected $table = 'submitted_repositories';

    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
        ];
    }
}
