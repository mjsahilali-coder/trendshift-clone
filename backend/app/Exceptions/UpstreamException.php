<?php

namespace App\Exceptions;

use Illuminate\Http\Client\Response;
use RuntimeException;

class UpstreamException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly string $url,
        public readonly ?int $status = null,
        public readonly bool $rateLimited = false,
        public readonly ?int $resetAt = null,
    ) {
        parent::__construct($message);
    }

    public static function fromResponse(Response $response, string $url): self
    {
        $status = $response->status();
        $rateLimited = in_array($status, [403, 429], true)
            && ($response->header('X-RateLimit-Remaining') === '0' || $status === 429);
        $reset = $response->header('X-RateLimit-Reset');

        return new self(
            sprintf('Upstream request failed with status %d', $status),
            $url,
            $status,
            $rateLimited,
            $reset !== null && $reset !== '' ? (int) $reset : null,
        );
    }

    public static function invalidPayload(string $url): self
    {
        return new self('Upstream returned an unexpected payload', $url);
    }
}
