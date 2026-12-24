<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('repository_contributors', function (Blueprint $table) {
            $table->id();
            $table->string('repository_id', 191);
            $table->string('github_login', 120);
            $table->unsignedBigInteger('github_id')->nullable();
            $table->string('avatar_url', 512)->nullable();
            $table->string('html_url', 512)->nullable();
            $table->unsignedInteger('contributions')->default(0);
            $table->timestamps();

            $table->unique(['repository_id', 'github_login'], 'repo_contrib_unique');
            $table->index('repository_id');
        });

        Schema::create('repository_activities', function (Blueprint $table) {
            $table->id();
            $table->string('repository_id', 191);
            $table->string('period_type', 16); // 'daily' | 'monthly'
            $table->date('period_date');
            $table->unsignedInteger('stars')->nullable();
            $table->unsignedInteger('forks')->nullable();
            $table->unsignedInteger('prs_merged')->nullable();
            $table->unsignedInteger('commits')->nullable();
            $table->unsignedInteger('rank')->nullable();
            $table->timestamps();

            $table->unique(['repository_id', 'period_type', 'period_date'], 'repo_activity_unique');
            $table->index(['repository_id', 'period_type', 'period_date'], 'repo_activity_lookup');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('repository_activities');
        Schema::dropIfExists('repository_contributors');
    }
};
