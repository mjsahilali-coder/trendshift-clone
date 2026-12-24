<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\TrendshiftService;
use Illuminate\Http\JsonResponse;
use Throwable;

class TopicController extends Controller
{
    public function __construct(private readonly TrendshiftService $trendshift)
    {
    }

    public function index(): JsonResponse
    {
        try {
            return response()->json(['topics' => $this->trendshift->getTopicsList()]);
        } catch (Throwable $e) {
            return response()->json([
                'error' => 'Failed to fetch topics',
                'message' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }

    public function show(string $slug): JsonResponse
    {
        if (! preg_match('/^[a-z0-9-]+$/', $slug)) {
            return response()->json(['error' => 'Invalid topic slug'], 422);
        }
        try {
            $topics = $this->trendshift->getTopicsList();
            $topic = null;
            foreach ($topics as $item) {
                if (($item['slug'] ?? null) === $slug) {
                    $topic = $item;
                    break;
                }
            }
            if ($topic === null) {
                $label = implode(' ', array_map(
                    static fn (string $w) => ucfirst($w),
                    explode('-', $slug)
                ));
                $topic = ['slug' => $slug, 'name' => $label, 'repoCount' => 0];
            }
            $feed = $this->trendshift->getTrendingFeed('daily', ['topicSlug' => $slug]);
            $this->trendshift->syncRepositories($feed['repositories']);

            return response()->json(['topic' => $topic, 'feed' => $feed]);
        } catch (Throwable $e) {
            return response()->json([
                'error' => 'Failed to fetch topic repositories',
                'message' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }
}
