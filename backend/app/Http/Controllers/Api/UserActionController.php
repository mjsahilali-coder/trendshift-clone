<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Bookmark;
use App\Models\Like;
use App\Models\SubmittedRepository;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserActionController extends Controller
{
    public function likes(Request $request): JsonResponse
    {
        $items = Like::where('user_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->get(['repository_id', 'created_at']);

        return response()->json(['likes' => $items]);
    }

    public function toggleLike(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'repository_id' => ['required', 'string', 'max:191'],
        ]);

        $userId = $request->user()->id;
        $repoId = $validated['repository_id'];

        $existing = Like::where('user_id', $userId)->where('repository_id', $repoId)->first();
        if ($existing) {
            $existing->delete();
            return response()->json(['liked' => false, 'repository_id' => $repoId]);
        }

        Like::create(['user_id' => $userId, 'repository_id' => $repoId]);

        return response()->json(['liked' => true, 'repository_id' => $repoId]);
    }

    public function bookmarks(Request $request): JsonResponse
    {
        $items = Bookmark::where('user_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->get(['repository_id', 'created_at']);

        return response()->json(['bookmarks' => $items]);
    }

    public function toggleBookmark(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'repository_id' => ['required', 'string', 'max:191'],
        ]);

        $userId = $request->user()->id;
        $repoId = $validated['repository_id'];

        $existing = Bookmark::where('user_id', $userId)->where('repository_id', $repoId)->first();
        if ($existing) {
            $existing->delete();
            return response()->json(['bookmarked' => false, 'repository_id' => $repoId]);
        }

        Bookmark::create(['user_id' => $userId, 'repository_id' => $repoId]);

        return response()->json(['bookmarked' => true, 'repository_id' => $repoId]);
    }

    public function submissions(Request $request): JsonResponse
    {
        $items = SubmittedRepository::where('user_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->get();

        return response()->json(['submissions' => $items]);
    }
}
