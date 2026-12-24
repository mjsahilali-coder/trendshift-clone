<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\TrendshiftService;
use Illuminate\Http\JsonResponse;
use Throwable;

class LiveMentionController extends Controller
{
    public function __construct(private readonly TrendshiftService $trendshift)
    {
    }

    public function index(): JsonResponse
    {
        try {
            return response()->json([
                'items' => $this->trendshift->getLiveMentions(),
                'cards' => $this->trendshift->getLiveMentionCards(),
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'error' => 'Failed to fetch live mentions',
                'message' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }

    public function cards(): JsonResponse
    {
        try {
            return response()->json(['cards' => $this->trendshift->getLiveMentionCards()]);
        } catch (Throwable $e) {
            return response()->json([
                'error' => 'Failed to fetch live mention cards',
                'message' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }
}
