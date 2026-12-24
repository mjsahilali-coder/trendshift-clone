<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\TrendshiftService;
use Illuminate\Http\JsonResponse;
use Throwable;

class StatsController extends Controller
{
    public function __construct(private readonly TrendshiftService $trendshift)
    {
    }

    public function languages(): JsonResponse
    {
        try {
            return response()->json(['languages' => $this->trendshift->getLanguageStats()]);
        } catch (Throwable $e) {
            return response()->json([
                'error' => 'Failed to compute language statistics',
                'message' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }
}
