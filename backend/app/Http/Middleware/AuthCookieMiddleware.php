<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthCookieMiddleware
{
    /**
     * Read the auth token from an httpOnly cookie and inject it
     * into the Authorization header so Sanctum can authenticate.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $cookieToken = $request->cookie('trendshift_auth_token');

        if ($cookieToken && ! $request->bearerToken()) {
            $request->headers->set('Authorization', 'Bearer '.$cookieToken);
        }

        return $next($request);
    }
}
