<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('repositories', function (Blueprint $table) {
            $table->string('id', 191)->primary();
            $table->string('full_name', 191)->index();
            $table->string('owner', 191)->nullable();
            $table->string('name', 191)->nullable();
            $table->text('description')->nullable();
            $table->string('language', 100)->nullable()->index();
            $table->string('language_color', 32)->nullable();
            $table->unsignedBigInteger('stars')->default(0);
            $table->unsignedBigInteger('forks')->default(0);
            $table->string('stars_formatted', 32)->nullable();
            $table->string('forks_formatted', 32)->nullable();
            $table->string('gained_label', 100)->nullable();
            $table->unsignedSmallInteger('is_new_year')->nullable();
            $table->json('mentions')->nullable();
            $table->unsignedInteger('likes')->default(0);
            $table->unsignedInteger('bookmarks')->default(0);
            $table->json('topics')->nullable();
            $table->string('github_url', 500)->nullable();
            $table->string('avatar_url', 500)->nullable();
            $table->string('homepage', 500)->nullable();
            $table->string('license', 191)->nullable();
            $table->string('license_spdx', 64)->nullable();
            $table->string('default_branch', 191)->nullable();
            $table->unsignedInteger('contributors_count')->nullable();
            $table->timestamp('last_commit_at')->nullable();
            $table->timestamp('last_user_commit_at')->nullable();
            $table->timestamp('github_created_at')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('repositories');
    }
};
