<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('repository_snapshots', function (Blueprint $table) {
            $table->id();
            $table->string('repository_key', 191);
            $table->date('snapshot_date');
            $table->unsignedBigInteger('stars')->nullable();
            $table->unsignedBigInteger('forks')->nullable();
            $table->string('source', 32)->default('trendshift');
            $table->timestamps();

            $table->unique(['repository_key', 'snapshot_date'], 'repository_snapshots_unique');
            $table->index('snapshot_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('repository_snapshots');
    }
};
