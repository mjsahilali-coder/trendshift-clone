<?php

namespace App\Support;

final class NextPayload
{
    /**
     * Concatenates the React Server Component payload fragments embedded in a
     * Next.js page so they can be searched as one string.
     */
    public static function fromHtml(string $html): string
    {
        $out = '';

        if (preg_match_all('/self\.__next_f\.push\(\[1,"((?:[^"\\\\]|\\\\.)*)"\]\)/', $html, $matches) !== false) {
            foreach ($matches[1] as $chunk) {
                $decoded = json_decode('"'.$chunk.'"', true);
                if (is_string($decoded)) {
                    $out .= $decoded;
                }
            }
        }

        return $out;
    }

    /**
     * Decodes every JSON array assigned to $key inside the payload.
     *
     * @return array<int, array<mixed>>
     */
    public static function arrays(string $payload, string $key): array
    {
        return self::extractAll($payload, $key, '[');
    }

    /**
     * Returns the largest JSON array assigned to $key. Page payloads repeat the
     * same key for nested records, and the widest match is the collection.
     */
    public static function array(string $payload, string $key): ?array
    {
        $candidates = self::arrays($payload, $key);

        if ($candidates === []) {
            return null;
        }

        usort($candidates, fn (array $a, array $b) => count($b) <=> count($a));

        return $candidates[0];
    }

    /**
     * Returns the first JSON object assigned to $key inside the payload.
     */
    public static function object(string $payload, string $key): ?array
    {
        $candidates = self::extractAll($payload, $key, '{');

        return $candidates[0] ?? null;
    }

    /**
     * @return array<int, array<mixed>>
     */
    private static function extractAll(string $payload, string $key, string $open): array
    {
        $needle = '"'.$key.'":';
        $offset = 0;
        $found = [];

        while (($pos = strpos($payload, $needle, $offset)) !== false) {
            $start = strpos($payload, $open, $pos + strlen($needle));

            if ($start !== false && $start - $pos <= strlen($needle) + 2) {
                $raw = Json::balanced($payload, $start);

                if ($raw !== null) {
                    $decoded = json_decode($raw, true);
                    if (is_array($decoded)) {
                        $found[] = $decoded;
                    }
                }
            }

            $offset = $pos + strlen($needle);
        }

        return $found;
    }
}
