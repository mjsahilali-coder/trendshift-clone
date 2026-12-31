<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SignalAccessController extends Controller
{
    public function status(Request $request): JsonResponse
    {
        $user = $request->user();
        $isAdmin = $user->isAdmin();

        return response()->json([
            'authenticated' => true,
            'has_access' => $isAdmin,
            'is_admin' => $isAdmin,
            'access_type' => $isAdmin ? 'admin_free' : 'requires_subscription',
            'requires_subscription' => ! $isAdmin,
            'price_monthly' => $isAdmin ? 0 : 9,
            'message' => $isAdmin
                ? 'Administrator access: Signal is free for this account.'
                : 'Signal requires an active $9/month subscription.',
        ]);
    }

    public function verify(Request $request): JsonResponse
    {
        return response()->json([
            'authorized' => true,
            'is_admin' => $request->user()->isAdmin(),
        ]);
    }
}
