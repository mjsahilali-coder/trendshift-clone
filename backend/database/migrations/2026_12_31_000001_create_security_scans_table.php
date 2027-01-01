<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('security_scans')) {
            return;
        }

        Schema::create('security_scans', function (Blueprint $table) {
            $table->id();
            $table->string('repository_id', 191)->index();
            $table->string('repository_full_name', 191)->index();
            $table->foreignId('requested_by')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedBigInteger('previous_scan_id')->nullable()->index();
            $table->string('status', 20)->default('queued')->index();
            $table->unsignedTinyInteger('score')->nullable();
            $table->string('overall_status', 20)->nullable();
            $table->unsignedInteger('critical_count')->default(0);
            $table->unsignedInteger('high_count')->default(0);
            $table->unsignedInteger('medium_count')->default(0);
            $table->unsignedInteger('low_count')->default(0);
            $table->unsignedInteger('total_findings')->default(0);
            $table->unsignedInteger('files_scanned')->default(0);
            $table->unsignedInteger('dependencies_checked')->default(0);
            $table->unsignedInteger('duration_ms')->nullable();
            $table->string('trigger_type', 20)->default('manual');
            $table->string('scanner_version', 32)->default('1.0.0');
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->text('error_message')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();

            $table->index(['repository_id', 'status']);
            $table->index(['repository_id', 'completed_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('security_scans');
    }
};
