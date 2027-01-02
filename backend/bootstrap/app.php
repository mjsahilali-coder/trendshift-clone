<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->append(\App\Http\Middleware\SecurityHeaders::class);
        $middleware->append(\App\Http\Middleware\AuthCookieMiddleware::class);
        $middleware->alias([
            'signal.access' => \App\Http\Middleware\EnsureSignalAccess::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        $exceptions->render(function (ThrottleRequestsException $exception, Request $request) {
            if (! $request->is('api/*') && ! $request->expectsJson()) {
                return null;
            }

            $headers = $exception->getHeaders();
            $retryAfter = $headers['Retry-After'] ?? null;
            $message = is_numeric($retryAfter)
                ? "Too many requests. Please try again in {$retryAfter} seconds."
                : 'Too many requests. Please wait a moment and try again.';

            return response()->json(
                ['error' => $message],
                429,
                $headers,
            );
        });
    })->create();
