<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\TrendshiftService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class RepositoryController extends Controller
{
    public function __construct(private readonly TrendshiftService $trendshift)
    {
    }

    public function show(string $id): JsonResponse
    {
        try {
            $detail = $this->trendshift->getRepoDetail($id);
            if ($detail === null) {
                return response()->json(['error' => 'Repository not found'], 404);
            }

            return response()->json($detail);
        } catch (Throwable $e) {
            return response()->json([
                'error' => 'Failed to load repository details',
                'message' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }

    public function mentions(Request $request, string $id): JsonResponse
    {
        try {
            $page = $this->trendshift->getRepoMentionsPage($id, $request->query('cursor'));
            if ($page === null) {
                return response()->json(['error' => 'Repository not found'], 404);
            }

            return response()->json($page);
        } catch (Throwable $e) {
            return response()->json([
                'error' => 'Failed to load repository mentions',
                'message' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }
}
