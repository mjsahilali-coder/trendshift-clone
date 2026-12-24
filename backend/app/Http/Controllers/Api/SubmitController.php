<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\TrendshiftService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use RuntimeException;
use Throwable;

class SubmitController extends Controller
{
    public function __construct(private readonly TrendshiftService $trendshift)
    {
    }

    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'repo' => ['required', 'string', 'max:300'],
        ], [
            'repo.required' => 'Repository URL or owner/name is required',
            'repo.string' => 'Repository must be a valid GitHub URL or owner/name',
            'repo.max' => 'Repository input is too long',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'error' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $input = trim((string) $request->input('repo'));
        if (! preg_match('~^(?:https?://)?(?:www\.)?github\.com/|^[A-Za-z0-9_.-]+[/:][A-Za-z0-9_.-]+~i', $input)) {
            return response()->json([
                'error' => 'Please enter a valid GitHub repository like owner/repo or GitHub URL.',
            ], 422);
        }

        try {
            $repo = $this->trendshift->lookupGithubRepoForSubmit($input);
            $this->trendshift->persistSubmission($repo);

            return response()->json(['repo' => $repo], 201);
        } catch (RuntimeException $e) {
            return response()->json(['error' => $e->getMessage()], 422);
        } catch (Throwable $e) {
            return response()->json([
                'error' => config('app.debug') ? $e->getMessage() : 'Failed to look up repository',
            ], 502);
        }
    }
}
