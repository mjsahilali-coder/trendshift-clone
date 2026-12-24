<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApiCacheEntry;
use App\Models\Repository;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Throwable;

class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $db = [
            'connected' => false,
            'database' => null,
            'repositories' => null,
            'cache_entries' => null,
        ];

        try {
            DB::connection()->getPdo();
            $db['connected'] = true;
            $db['database'] = DB::connection()->getDatabaseName();
            $db['repositories'] = Repository::query()->count();
            $db['cache_entries'] = ApiCacheEntry::query()->count();
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'service' => 'Trendshift API',
                'timestamp' => now()->toIso8601String(),
                'database' => $db,
                'error' => 'Database connection failed',
            ], 503);
        }

        return response()->json([
            'status' => 'ok',
            'service' => 'Trendshift API',
            'framework' => 'Laravel '.app()->version(),
            'timestamp' => now()->toIso8601String(),
            'database' => $db,
        ]);
    }
}
