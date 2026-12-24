<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\TrendshiftService;
use Illuminate\Http\JsonResponse;
use Throwable;

class GithubTrendingController extends Controller
{
    public function __construct(private readonly TrendshiftService $trendshift)
    {
    }

    public function index(): JsonResponse
    {
        try {
            $repositories = $this->trendshift->getGithubTrendingRepositories();
            $this->trendshift->syncRepositories($repositories);

            return response()->json(['repositories' => $repositories]);
        } catch (Throwable $e) {
            return response()->json([
                'error' => 'Failed to fetch GitHub trending repositories',
                'message' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }
}
