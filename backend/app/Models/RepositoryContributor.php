<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RepositoryContributor extends Model
{
    protected $fillable = [
        'repository_id',
        'github_login',
        'github_id',
        'avatar_url',
        'html_url',
        'contributions',
    ];
}
