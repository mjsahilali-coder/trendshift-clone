<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\TrendshiftService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Throwable;

class TrendingController extends Controller
{
    public function __construct(private readonly TrendshiftService $trendshift)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $validator = Validator::make($request->query(), [
            'tier' => 'sometimes|string|in:daily,weekly,monthly,yearly',
            'language' => 'sometimes|nullable|string|max:60',
            'topic' => 'sometimes|nullable|string|max:120|regex:/^[a-z0-9-]+$/',
            'period' => 'sometimes|nullable|string|in:new2026',
            'fresh' => 'sometimes|in:0,1,true,false',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'error' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $data = $this->trendshift->getTrendingFeed(
                $request->string('tier', 'daily')->toString(),
                [
                    'language' => $request->query('language'),
                    'topicSlug' => $request->query('topic'),
                    'period' => $request->query('period'),
                    'forceRefresh' => $request->boolean('fresh'),
                ]
            );
            $this->trendshift->syncRepositories($data['repositories']);

            return response()
                ->json($data)
                ->header('Cache-Control', 'no-store, max-age=0');
        } catch (Throwable $e) {
            return response()->json([
                'error' => 'Failed to fetch live trending feed',
                'message' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }
}
