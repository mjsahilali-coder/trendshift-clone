<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('repository_placements', function (Blueprint $table) {
            $table->id();
            $table->string('repository_key', 191);
            $table->string('tier', 16);
            $table->string('period_key', 32);
            $table->string('language', 100)->default('');
            $table->unsignedInteger('rank');
            $table->unsignedBigInteger('score')->nullable();
            $table->unsignedBigInteger('stars_gained')->nullable();
            $table->unsignedBigInteger('forks_gained')->nullable();
            $table->timestamps();

            $table->unique(['repository_key', 'tier', 'period_key', 'language'], 'repository_placements_unique');
            $table->index(['repository_key', 'tier']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('repository_placements');
    }
};
