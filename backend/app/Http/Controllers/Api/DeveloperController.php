<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\TrendshiftService;
use Illuminate\Http\JsonResponse;
use Throwable;

class DeveloperController extends Controller
{
    public function __construct(private readonly TrendshiftService $trendshift)
    {
    }

    public function index(): JsonResponse
    {
        try {
            return response()->json(['developers' => $this->trendshift->getTrendingDevelopers()]);
        } catch (Throwable $e) {
            return response()->json([
                'error' => 'Failed to fetch trending developers',
                'message' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }

    public function show(string $id): JsonResponse
    {
        try {
            $developers = $this->trendshift->getTrendingDevelopers();
            $developer = null;
            foreach ($developers as $dev) {
                if ((string) ($dev['id'] ?? '') === $id
                    || strtolower((string) ($dev['username'] ?? '')) === strtolower($id)) {
                    $developer = $dev;
                    break;
                }
            }
            if ($developer === null) {
                return response()->json(['error' => 'Developer not found'], 404);
            }
            $username = strtolower((string) $developer['username']);
            $feed = $this->trendshift->getTrendingFeed('daily');
            $repositories = array_values(array_filter(
                $feed['repositories'],
                static fn ($r) => strtolower((string) ($r['owner'] ?? '')) === $username
            ));

            return response()->json(['developer' => $developer, 'repositories' => $repositories]);
        } catch (Throwable $e) {
            return response()->json([
                'error' => 'Failed to fetch developer',
                'message' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }
}
