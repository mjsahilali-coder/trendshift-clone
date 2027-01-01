<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('security_scan_findings')) {
            return;
        }

        Schema::create('security_scan_findings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('security_scan_id')->constrained('security_scans')->cascadeOnDelete();
            $table->string('fingerprint', 64);
            $table->string('category', 40);
            $table->string('severity', 20);
            $table->string('confidence', 20)->default('potential');
            $table->string('title');
            $table->text('description');
            $table->text('recommendation');
            $table->string('file_path', 500)->nullable();
            $table->unsignedInteger('line_number')->nullable();
            $table->string('package_name', 191)->nullable();
            $table->string('package_version', 100)->nullable();
            $table->string('vulnerability_id', 100)->nullable();
            $table->text('evidence_redacted')->nullable();
            $table->json('references')->nullable();
            $table->timestamps();

            $table->unique(['security_scan_id', 'fingerprint']);
            $table->index(['security_scan_id', 'severity']);
            $table->index(['security_scan_id', 'category']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('security_scan_findings');
    }
};
