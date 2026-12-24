<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('developers', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('github_id')->nullable()->unique();
            $table->string('username', 120)->unique();
            $table->string('name', 191)->nullable();
            $table->string('avatar_url', 512)->nullable();
            $table->text('bio')->nullable();
            $table->string('company', 191)->nullable();
            $table->string('location', 191)->nullable();
            $table->string('blog', 512)->nullable();
            $table->unsignedInteger('followers')->nullable();
            $table->unsignedInteger('following')->nullable();
            $table->unsignedInteger('public_repos')->nullable();
            $table->timestamp('last_synced_at')->nullable();
            $table->timestamps();

            $table->index('followers');
        });

        Schema::create('topics', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 120)->unique();
            $table->string('name', 191);
            $table->text('description')->nullable();
            $table->unsignedInteger('repo_count')->default(0);
            $table->boolean('featured')->default(false);
            $table->timestamp('last_synced_at')->nullable();
            $table->timestamps();

            $table->index('repo_count');
            $table->index('featured');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('topics');
        Schema::dropIfExists('developers');
    }
};
