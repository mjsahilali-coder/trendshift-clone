<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('repositories', function (Blueprint $table) {
            $table->unsignedBigInteger('github_id')->nullable()->after('id')->index();
        });

        Schema::table('submitted_repositories', function (Blueprint $table) {
            $table->foreignId('user_id')->nullable()->after('id')->constrained()->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('repositories', function (Blueprint $table) {
            $table->dropColumn('github_id');
        });

        Schema::table('submitted_repositories', function (Blueprint $table) {
            $table->dropConstrainedForeignId('user_id');
        });
    }
};
