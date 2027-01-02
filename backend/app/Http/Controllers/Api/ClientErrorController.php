<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class ClientErrorController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'max:2000'],
            'stack' => ['nullable', 'string', 'max:6000'],
            'source' => ['nullable', 'string', 'max:40'],
            'path' => ['nullable', 'string', 'max:300'],
            'url' => ['nullable', 'string', 'max:500'],
        ]);

        Log::error('client.error', [
            'message' => $validated['message'],
            'stack' => $validated['stack'] ?? null,
            'source' => $validated['source'] ?? 'web',
            'path' => $validated['path'] ?? null,
            'url' => $validated['url'] ?? null,
            'user_agent' => substr((string) $request->userAgent(), 0, 255),
        ]);

        return response()->json(['received' => true], 202);
    }
}
