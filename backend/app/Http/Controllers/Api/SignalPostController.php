<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\TrendshiftService;
use Illuminate\Http\JsonResponse;
use Throwable;

class SignalPostController extends Controller
{
    public function __construct(private readonly TrendshiftService $trendshift)
    {
    }

    public function index(): JsonResponse
    {
        try {
            return response()->json(['posts' => $this->trendshift->getSignalPosts()]);
        } catch (Throwable $e) {
            return response()->json([
                'error' => 'Failed to fetch signal posts',
                'message' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }

    public function show(string $slug): JsonResponse
    {
        if (! preg_match('/^[a-z0-9-]+$/', $slug)) {
            return response()->json(['error' => 'Invalid signal post slug'], 422);
        }
        try {
            return response()->json($this->trendshift->getSignalPostDetail($slug));
        } catch (Throwable $e) {
            return response()->json([
                'error' => 'Failed to fetch signal post',
                'message' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }
}
