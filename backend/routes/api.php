<?php

use App\Http\Controllers\Api\AssistantController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ClientErrorController;
use App\Http\Controllers\Api\DeveloperController;
use App\Http\Controllers\Api\GithubTrendingController;
use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\LiveMentionController;
use App\Http\Controllers\Api\RepositoryController;
use App\Http\Controllers\Api\SearchController;
use App\Http\Controllers\Api\SecurityScanController;
use App\Http\Controllers\Api\SignalAccessController;
use App\Http\Controllers\Api\SignalPostController;
use App\Http\Controllers\Api\StatsController;
use App\Http\Controllers\Api\SubmitController;
use App\Http\Controllers\Api\TopicController;
use App\Http\Controllers\Api\TrendingController;
use App\Http\Controllers\Api\UserActionController;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class);

// Every throttle group needs its own prefix: Laravel keys the legacy throttle
// middleware on domain + IP only, so groups without a prefix share one counter.
Route::middleware('throttle:180,1,reads')->group(function () {
    Route::get('/trending', [TrendingController::class, 'index']);

    Route::get('/topics', [TopicController::class, 'index']);
    Route::get('/topics/{slug}', [TopicController::class, 'show']);

    Route::get('/repositories/{id}', [RepositoryController::class, 'show']);
    Route::get('/repositories/{id}/mentions', [RepositoryController::class, 'mentions']);
    Route::get('/repositories/{id}/security-scan', [SecurityScanController::class, 'latest']);
    Route::get('/security-scans/overview', [SecurityScanController::class, 'overview']);
    Route::get('/security-scans/project-findings', [SecurityScanController::class, 'projectFindings']);
    Route::get('/security-scans/{scan}', [SecurityScanController::class, 'show'])->whereNumber('scan');

    Route::get('/search', [SearchController::class, 'index']);

    Route::get('/signal-posts', [SignalPostController::class, 'index']);
    Route::get('/signal-posts/{slug}', [SignalPostController::class, 'show']);

    Route::get('/live-mentions', [LiveMentionController::class, 'index']);
    Route::get('/live-mention-cards', [LiveMentionController::class, 'cards']);

    Route::get('/developers', [DeveloperController::class, 'index']);
    Route::get('/developers/{id}', [DeveloperController::class, 'show']);

    Route::get('/github-trending-repositories', [GithubTrendingController::class, 'index']);

    Route::get('/stats/languages', [StatsController::class, 'languages']);
    Route::post('/assistant', [AssistantController::class, 'chat']);
});

Route::middleware('throttle:10,1,client-errors')->group(function () {
    Route::post('/client-errors', [ClientErrorController::class, 'store']);
});

Route::middleware('throttle:20,10,security-scan')->group(function () {
    Route::post('/repositories/{id}/security-scan', [SecurityScanController::class, 'store']);
});

Route::middleware('throttle:6,10,security-scan-all')->group(function () {
    Route::post('/security-scans/scan-all', [SecurityScanController::class, 'scanAll']);
});

Route::middleware('throttle:10,1,auth')->group(function () {
    Route::post('/auth/register', [AuthController::class, 'register']);
    Route::post('/auth/login', [AuthController::class, 'login']);
    Route::post('/auth/google', [AuthController::class, 'google']);
    Route::post('/submit', [SubmitController::class, 'store']);
});

Route::middleware(['auth:sanctum', 'throttle:60,1,account'])->group(function () {
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::get('/signal/access', [SignalAccessController::class, 'status']);
    Route::get('/signal/access/verify', [SignalAccessController::class, 'verify'])->middleware('signal.access');
    Route::put('/auth/profile', [AuthController::class, 'updateProfile']);
    Route::put('/auth/preferences', [AuthController::class, 'updatePreferences']);

    Route::get('/user/likes', [UserActionController::class, 'likes']);
    Route::post('/user/likes/toggle', [UserActionController::class, 'toggleLike']);
    Route::get('/user/bookmarks', [UserActionController::class, 'bookmarks']);
    Route::post('/user/bookmarks/toggle', [UserActionController::class, 'toggleBookmark']);
    Route::get('/user/submissions', [UserActionController::class, 'submissions']);
});
