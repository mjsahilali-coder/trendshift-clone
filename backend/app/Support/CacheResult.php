<?php

namespace App\Support;

final class CacheResult
{
    public function __construct(
        public readonly mixed $value,
        public readonly ?string $fetchedAt,
        public readonly bool $stale,
    ) {
    }
}
