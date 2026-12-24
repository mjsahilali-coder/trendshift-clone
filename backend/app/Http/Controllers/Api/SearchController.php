<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\TrendshiftService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Throwable;

class SearchController extends Controller
{
    public function __construct(private readonly TrendshiftService $trendshift)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $validator = Validator::make($request->query(), [
            'q' => 'sometimes|nullable|string|max:150',
        ]);
        if ($validator->fails()) {
            return response()->json([
                'error' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $results = $this->trendshift->searchRepositories((string) $request->query('q', ''));
            $this->trendshift->syncRepositories($results);

            return response()->json(['results' => $results]);
        } catch (Throwable $e) {
            return response()->json([
                'error' => 'Search failed',
                'message' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }
}
