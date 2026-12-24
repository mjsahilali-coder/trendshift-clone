<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('submitted_repositories', function (Blueprint $table) {
            $table->id();
            $table->string('repository_id', 191)->nullable()->index();
            $table->string('full_name', 191)->index();
            $table->json('payload');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('submitted_repositories');
    }
};
