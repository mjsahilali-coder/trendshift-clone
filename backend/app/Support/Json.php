<?php

namespace App\Support;

final class Json
{
    /**
     * Returns the balanced JSON value that starts at $start, honouring string
     * literals and escapes.
     */
    public static function balanced(string $text, int $start): ?string
    {
        if (! isset($text[$start])) {
            return null;
        }

        $open = $text[$start];

        if ($open !== '[' && $open !== '{') {
            return null;
        }

        $close = $open === '[' ? ']' : '}';
        $depth = 0;
        $inString = false;
        $escaped = false;
        $length = strlen($text);

        for ($i = $start; $i < $length; $i++) {
            $char = $text[$i];

            if ($inString) {
                if ($escaped) {
                    $escaped = false;
                } elseif ($char === '\\') {
                    $escaped = true;
                } elseif ($char === '"') {
                    $inString = false;
                }

                continue;
            }

            if ($char === '"') {
                $inString = true;
            } elseif ($char === $open) {
                $depth++;
            } elseif ($char === $close) {
                $depth--;

                if ($depth === 0) {
                    return substr($text, $start, $i - $start + 1);
                }
            }
        }

        return null;
    }

    /**
     * Decodes the JSON value that follows $needle in $text.
     */
    public static function after(string $text, string $needle, string $open = '{'): ?array
    {
        $pos = strpos($text, $needle);

        if ($pos === false) {
            return null;
        }

        $start = strpos($text, $open, $pos + strlen($needle));

        if ($start === false) {
            return null;
        }

        $raw = self::balanced($text, $start);

        if ($raw === null) {
            return null;
        }

        $decoded = json_decode($raw, true);

        return is_array($decoded) ? $decoded : null;
    }
}
