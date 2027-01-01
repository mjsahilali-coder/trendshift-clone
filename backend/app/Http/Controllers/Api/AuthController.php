<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\UserPreference;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $request->merge([
            'email' => mb_strtolower(trim((string) $request->input('email', ''))),
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'string', 'email', 'max:191', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
        ]);

        UserPreference::firstOrCreate(['user_id' => $user->id]);

        $token = $user->createToken('web')->plainTextToken;

        $cookie = cookie(
            'trendshift_auth_token',
            $token,
            minutes: 120,
            path: '/',
            domain: null,
            secure: env('SESSION_SECURE_COOKIE', false),
            httpOnly: true,
            sameSite: 'lax'
        );

        return response()->json([
            'user' => $this->formatUser($user),
            'token' => $token,
        ], 201)->withCookie($cookie);
    }

    public function login(Request $request): JsonResponse
    {
        $request->merge([
            'email' => mb_strtolower(trim((string) $request->input('email', ''))),
        ]);

        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::whereRaw('LOWER(email) = ?', [$validated['email']])->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        $token = $user->createToken('web')->plainTextToken;

        $cookie = cookie(
            'trendshift_auth_token',
            $token,
            minutes: 120,
            path: '/',
            domain: null,
            secure: env('SESSION_SECURE_COOKIE', false),
            httpOnly: true,
            sameSite: 'lax'
        );

        return response()->json([
            'user' => $this->formatUser($user),
            'token' => $token,
        ])->withCookie($cookie);
    }

    public function google(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'access_token' => ['required', 'string', 'max:4096'],
        ]);

        $clientId = (string) config('services.google.client_id');
        if ($clientId === '') {
            return response()->json([
                'message' => 'Google sign-in is not configured on this server. Please sign in or sign up with email and password.',
            ], 422);
        }

        try {
            $response = Http::timeout(15)->acceptJson()->get('https://oauth2.googleapis.com/tokeninfo', [
                'access_token' => $validated['access_token'],
            ]);
        } catch (Throwable) {
            return response()->json([
                'message' => 'Unable to verify Google sign-in right now. Please try again.',
            ], 502);
        }

        if (! $response->successful()) {
            return response()->json([
                'message' => 'Google sign-in token is invalid or expired. Please try again.',
            ], 401);
        }

        $tokenInfo = $response->json();
        if (! is_array($tokenInfo)) {
            return response()->json([
                'message' => 'Google sign-in token is invalid or expired. Please try again.',
            ], 401);
        }

        $audience = $tokenInfo['aud'] ?? null;
        if (! is_string($audience) || ! hash_equals($clientId, $audience)) {
            return response()->json([
                'message' => 'Google sign-in was issued for a different application.',
            ], 401);
        }

        $email = mb_strtolower(trim((string) ($tokenInfo['email'] ?? '')));
        $emailVerified = filter_var($tokenInfo['email_verified'] ?? false, FILTER_VALIDATE_BOOLEAN);

        if ($email === '' || ! $emailVerified || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return response()->json([
                'message' => 'Your Google account email address is not verified.',
            ], 422);
        }

        $user = User::whereRaw('LOWER(email) = ?', [$email])->first();

        if (! $user) {
            $user = new User([
                'name' => trim((string) ($tokenInfo['name'] ?? '')) ?: Str::before($email, '@'),
                'email' => $email,
                'password' => Hash::make(Str::random(48)),
            ]);
            $user->email_verified_at = now();
            $user->save();
        } elseif (! $user->email_verified_at) {
            $user->forceFill(['email_verified_at' => now()])->save();
        }

        UserPreference::firstOrCreate(['user_id' => $user->id]);

        $token = $user->createToken('web')->plainTextToken;

        $cookie = cookie(
            'trendshift_auth_token',
            $token,
            minutes: 120,
            path: '/',
            domain: null,
            secure: env('SESSION_SECURE_COOKIE', false),
            httpOnly: true,
            sameSite: 'lax'
        );

        return response()->json([
            'user' => $this->formatUser($user),
            'token' => $token,
        ])->withCookie($cookie);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        $cookie = cookie()->forget('trendshift_auth_token');

        return response()->json(['message' => 'Logged out'])->withCookie($cookie);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        $user->load('preferences');

        return response()->json([
            'user' => $this->formatUser($user),
            'preferences' => $user->preferences ?? UserPreference::firstOrCreate(['user_id' => $user->id]),
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'string', 'email', 'max:191', 'unique:users,email,'.$user->id],
        ]);

        $user->update($validated);

        return response()->json([
            'user' => $this->formatUser($user->fresh()),
        ]);
    }

    public function updatePreferences(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'default_tier' => ['sometimes', 'in:daily,weekly,monthly,yearly'],
            'default_language' => ['sometimes', 'nullable', 'string', 'max:64'],
            'theme' => ['sometimes', 'in:light,dark,system'],
            'email_notifications' => ['sometimes', 'boolean'],
        ]);

        $prefs = UserPreference::updateOrCreate(
            ['user_id' => $request->user()->id],
            $validated
        );

        return response()->json(['preferences' => $prefs]);
    }

    private function formatUser(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'is_admin' => $user->isAdmin(),
            'created_at' => $user->created_at?->toIso8601String(),
        ];
    }
}
