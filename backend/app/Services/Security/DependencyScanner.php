<?php

namespace App\Services\Security;

use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Throwable;

class DependencyScanner
{
    private const MAX_DEPENDENCIES = 30;

    private const MAX_FINDINGS = 60;

    private const MANIFESTS = [
        'package-lock.json',
        'npm-shrinkwrap.json',
        'composer.lock',
        'requirements.txt',
        'go.mod',
        'cargo.lock',
        'gemfile.lock',
    ];

    /**
     * @param  array<string, string>  $files  path => raw file content
     * @return array{dependencies: array<int, array{ecosystem: string, name: string, version: string, source_file: string}>, manifests: array<int, string>}
     */
    public function extractDependencies(array $files): array
    {
        $dependencies = [];
        $manifests = [];
        $filesByBase = [];
        foreach ($files as $path => $content) {
            $base = strtolower(basename((string) $path));
            if (in_array($base, self::MANIFESTS, true) || $base === 'package.json') {
                $filesByBase[$base] = ['path' => (string) $path, 'content' => $content];
            }
        }

        foreach (self::MANIFESTS as $manifest) {
            if (! isset($filesByBase[$manifest])) {
                continue;
            }
            $path = $filesByBase[$manifest]['path'];
            $content = $filesByBase[$manifest]['content'];
            $manifests[] = $path;

            $parsed = match ($manifest) {
                'package-lock.json', 'npm-shrinkwrap.json' => $this->parsePackageLock($content, $path, $filesByBase['package.json']['content'] ?? null),
                'composer.lock' => $this->parseComposerLock($content, $path),
                'requirements.txt' => $this->parseRequirements($content, $path),
                'go.mod' => $this->parseGoMod($content, $path),
                'cargo.lock' => $this->parseCargoLock($content, $path),
                'gemfile.lock' => $this->parseGemfileLock($content, $path),
                default => [],
            };

            foreach ($parsed as $dep) {
                $key = $dep['ecosystem'].'|'.strtolower($dep['name']).'|'.$dep['version'];
                if (! isset($dependencies[$key])) {
                    $dependencies[$key] = $dep;
                }
            }
        }

        // package.json with exact pinned versions is still usable when no lockfile exists.
        if (! isset($filesByBase['package-lock.json']) && ! isset($filesByBase['npm-shrinkwrap.json']) && isset($filesByBase['package.json'])) {
            $path = $filesByBase['package.json']['path'];
            $manifests[] = $path;
            foreach ($this->parsePackageJsonPinned($filesByBase['package.json']['content'], $path) as $dep) {
                $key = $dep['ecosystem'].'|'.strtolower($dep['name']).'|'.$dep['version'];
                $dependencies[$key] ??= $dep;
            }
        }

        return [
            'dependencies' => array_slice(array_values($dependencies), 0, self::MAX_DEPENDENCIES),
            'manifests' => array_values(array_unique($manifests)),
        ];
    }

    /**
     * Query OSV.dev for real dependency advisories.
     *
     * @param  array<int, array{ecosystem: string, name: string, version: string, source_file: string}>  $dependencies
     * @return array{findings: array<int, array<string, mixed>>, checked: int, failed: int}
     */
    public function check(array $dependencies): array
    {
        if ($dependencies === []) {
            return ['findings' => [], 'checked' => 0, 'failed' => 0];
        }

        $dependencies = array_slice(array_values($dependencies), 0, self::MAX_DEPENDENCIES);
        $findings = [];
        $failed = 0;

        foreach (array_chunk($dependencies, 8) as $batch) {
            $responses = [];
            try {
                $responses = Http::pool(function ($pool) use ($batch) {
                    foreach ($batch as $index => $dep) {
                        $pool->as((string) $index)
                            ->acceptJson()
                            ->withUserAgent('TrendshiftSecurityScanner/1.0')
                            ->timeout(15)
                            ->post('https://api.osv.dev/v1/query', [
                                'version' => $dep['version'],
                                'package' => [
                                    'name' => $dep['name'],
                                    'ecosystem' => $dep['ecosystem'],
                                ],
                            ]);
                    }
                });
            } catch (Throwable) {
                $failed += count($batch);

                continue;
            }

            foreach ($batch as $index => $dep) {
                $response = $responses[(string) $index] ?? $responses[$index] ?? null;
                if (! $response instanceof Response || ! $response->successful()) {
                    $failed++;

                    continue;
                }
                $payload = $response->json();
                $vulns = is_array($payload) ? ($payload['vulns'] ?? []) : [];
                if (! is_array($vulns)) {
                    continue;
                }
                foreach ($vulns as $vuln) {
                    if (! is_array($vuln)) {
                        continue;
                    }
                    $finding = $this->formatVulnerability($dep, $vuln);
                    if ($finding === null) {
                        continue;
                    }
                    $findings[$finding['fingerprint']] = $finding;
                    if (count($findings) >= self::MAX_FINDINGS) {
                        break 3;
                    }
                }
            }
        }

        return [
            'findings' => array_values($findings),
            'checked' => count($dependencies),
            'failed' => $failed,
        ];
    }

    /**
     * @param  array{ecosystem: string, name: string, version: string, source_file: string}  $dep
     * @param  array<string, mixed>  $vuln
     * @return array<string, mixed>|null
     */
    private function formatVulnerability(array $dep, array $vuln): ?array
    {
        $id = trim((string) ($vuln['id'] ?? ''));
        if ($id === '') {
            return null;
        }

        $summary = trim((string) ($vuln['summary'] ?? ''));
        $details = trim(strip_tags((string) ($vuln['details'] ?? '')));
        $details = preg_replace('/\s+/', ' ', $details) ?? $details;
        if ($summary === '') {
            $summary = 'Known vulnerability affecting '.$dep['name'].'@'.$dep['version'];
        }
        $description = $summary;
        if ($details !== '') {
            $description .= ' '.mb_substr($details, 0, 700);
        }

        $severity = $this->resolveSeverity($vuln);
        $fixedVersion = $this->resolveFixedVersion($vuln, $dep);
        $aliases = array_values(array_filter(array_map(
            static fn ($alias): string => trim((string) $alias),
            is_array($vuln['aliases'] ?? null) ? $vuln['aliases'] : []
        )));

        $recommendation = $fixedVersion !== null
            ? sprintf('Upgrade %s from %s to %s or later, then regenerate the lockfile.', $dep['name'], $dep['version'], $fixedVersion)
            : sprintf('Upgrade %s to a patched release. Review the advisory for affected and fixed versions.', $dep['name']);

        $references = [];
        foreach (($vuln['references'] ?? []) as $reference) {
            $url = is_array($reference) ? (string) ($reference['url'] ?? '') : '';
            if ($url !== '' && filter_var($url, FILTER_VALIDATE_URL)) {
                $references[] = $url;
            }
        }
        $osvUrl = 'https://osv.dev/vulnerability/'.rawurlencode($id);
        array_unshift($references, $osvUrl);
        $references = array_values(array_unique($references));

        $aliasLabel = $aliases !== [] ? ' ('.implode(', ', array_slice($aliases, 0, 3)).')' : '';

        return [
            'fingerprint' => hash('sha256', 'dep|'.$dep['ecosystem'].'|'.strtolower($dep['name']).'|'.$id),
            'category' => 'dependency',
            'severity' => $severity,
            'confidence' => 'confirmed',
            'title' => sprintf('Vulnerable dependency: %s@%s — %s%s', $dep['name'], $dep['version'], mb_substr($summary, 0, 140), $aliasLabel),
            'description' => $description,
            'recommendation' => $recommendation,
            'file_path' => $dep['source_file'],
            'line_number' => null,
            'package_name' => $dep['name'],
            'package_version' => $dep['version'],
            'vulnerability_id' => $id,
            'evidence_redacted' => sprintf(
                'OSV advisory %s matched %s %s@%s in %s (dependency metadata only; no credentials or secrets included).',
                $id,
                $dep['ecosystem'],
                $dep['name'],
                $dep['version'],
                $dep['source_file']
            ),
            'references' => array_slice($references, 0, 6),
        ];
    }

    /**
     * @param  array<string, mixed>  $vuln
     */
    private function resolveSeverity(array $vuln): string
    {
        $databaseSeverity = strtoupper(trim((string) ($vuln['database_specific']['severity'] ?? '')));
        $mapped = match ($databaseSeverity) {
            'CRITICAL' => 'critical',
            'HIGH' => 'high',
            'MODERATE', 'MEDIUM' => 'medium',
            'LOW' => 'low',
            default => null,
        };
        if ($mapped !== null) {
            return $mapped;
        }

        foreach (($vuln['severity'] ?? []) as $item) {
            if (! is_array($item)) {
                continue;
            }
            $type = strtoupper((string) ($item['type'] ?? ''));
            $score = (string) ($item['score'] ?? '');
            if ((str_contains($type, 'CVSS_V3') || str_starts_with($score, 'CVSS:3')) && str_contains($score, '/')) {
                return $this->severityFromScore($this->cvss3BaseScore($score));
            }
        }

        return 'medium';
    }

    private function cvss3BaseScore(string $vector): float
    {
        $metrics = [];
        foreach (explode('/', $vector) as $part) {
            if (str_contains($part, ':')) {
                [$key, $value] = explode(':', $part, 2);
                $metrics[strtoupper(trim($key))] = strtoupper(trim($value));
            }
        }

        $av = match ($metrics['AV'] ?? '') { 'N' => 0.85, 'A' => 0.62, 'L' => 0.55, 'P' => 0.2, default => 0.85 };
        $ac = match ($metrics['AC'] ?? '') { 'L' => 0.77, 'H' => 0.44, default => 0.77 };
        $scopeChanged = ($metrics['S'] ?? 'U') === 'C';
        $pr = match ($metrics['PR'] ?? '') {
            'N' => 0.85,
            'L' => $scopeChanged ? 0.68 : 0.62,
            'H' => $scopeChanged ? 0.5 : 0.27,
            default => 0.85,
        };
        $ui = match ($metrics['UI'] ?? '') { 'N' => 0.85, 'R' => 0.62, default => 0.85 };
        $impactMap = ['H' => 0.56, 'L' => 0.22, 'N' => 0.0];
        $conf = $impactMap[$metrics['C'] ?? 'N'] ?? 0.0;
        $integ = $impactMap[$metrics['I'] ?? 'N'] ?? 0.0;
        $avail = $impactMap[$metrics['A'] ?? 'N'] ?? 0.0;

        $iss = 1 - ((1 - $conf) * (1 - $integ) * (1 - $avail));
        $impact = $scopeChanged
            ? 7.52 * ($iss - 0.029) - 3.25 * (($iss - 0.02) ** 15)
            : 6.42 * $iss;
        if ($impact <= 0) {
            return 0.0;
        }
        $exploitability = 8.22 * $av * $ac * $pr * $ui;
        $score = $scopeChanged
            ? min(1.08 * ($impact + $exploitability), 10)
            : min($impact + $exploitability, 10);

        return ceil($score * 10) / 10;
    }

    private function severityFromScore(float $score): string
    {
        return match (true) {
            $score >= 9.0 => 'critical',
            $score >= 7.0 => 'high',
            $score >= 4.0 => 'medium',
            default => 'low',
        };
    }

    /**
     * @param  array<string, mixed>  $vuln
     * @param  array{name: string, ecosystem: string}  $dep
     */
    private function resolveFixedVersion(array $vuln, array $dep): ?string
    {
        $fixed = [];
        foreach (($vuln['affected'] ?? []) as $affected) {
            if (! is_array($affected)) {
                continue;
            }
            $packageName = strtolower((string) ($affected['package']['name'] ?? ''));
            if ($packageName !== '' && $packageName !== strtolower($dep['name'])) {
                continue;
            }
            foreach (($affected['ranges'] ?? []) as $range) {
                if (! is_array($range)) {
                    continue;
                }
                foreach (($range['events'] ?? []) as $event) {
                    if (is_array($event) && isset($event['fixed'])) {
                        $version = ltrim((string) $event['fixed'], 'v= ');
                        if ($version !== '') {
                            $fixed[] = $version;
                        }
                    }
                }
            }
        }

        if ($fixed === []) {
            return null;
        }

        usort($fixed, static fn (string $a, string $b): int => version_compare($a, $b));
        $highest = end($fixed);

        // Prefer the smallest fixed version higher than the installed one, if possible.
        $candidates = array_values(array_filter($fixed, static fn (string $version): bool => version_compare($version, $dep['version'], '>')));
        if ($candidates !== []) {
            usort($candidates, static fn (string $a, string $b): int => version_compare($a, $b));

            return $candidates[0];
        }

        return $highest !== false ? $highest : null;
    }

    /**
     * @return array<int, array{ecosystem: string, name: string, version: string, source_file: string}>
     */
    private function parsePackageLock(string $content, string $path, ?string $packageJson): array
    {
        $data = json_decode($content, true);
        if (! is_array($data)) {
            return [];
        }
        $directNames = [];
        if ($packageJson !== null) {
            $pkg = json_decode($packageJson, true);
            if (is_array($pkg)) {
                foreach (['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'] as $section) {
                    if (is_array($pkg[$section] ?? null)) {
                        foreach (array_keys($pkg[$section]) as $name) {
                            $directNames[strtolower((string) $name)] = true;
                        }
                    }
                }
            }
        }

        $versions = [];
        if (is_array($data['packages'] ?? null)) {
            foreach ($data['packages'] as $key => $entry) {
                if (! is_array($entry) || ! isset($entry['version'])) {
                    continue;
                }
                $key = (string) $key;
                if (! str_starts_with($key, 'node_modules/')) {
                    continue;
                }
                $name = substr($key, strlen('node_modules/'));
                if (str_contains($name, 'node_modules/')) {
                    continue;
                }
                $name = $this->stripNestedNodeModules($name);
                if ($name !== '') {
                    $versions[$name] = (string) $entry['version'];
                }
            }
        } elseif (is_array($data['dependencies'] ?? null)) {
            foreach ($data['dependencies'] as $name => $entry) {
                if (is_array($entry) && isset($entry['version'])) {
                    $versions[(string) $name] = (string) $entry['version'];
                }
            }
        }

        $selected = [];
        foreach (array_keys($versions) as $name) {
            if (isset($directNames[strtolower($name)])) {
                $selected[$name] = $versions[$name];
            }
        }
        if ($selected === []) {
            $selected = $versions;
        }

        $deps = [];
        foreach ($selected as $name => $version) {
            $version = trim((string) $version);
            if ($name === '' || ! $this->isExactVersion($version)) {
                continue;
            }
            $deps[] = [
                'ecosystem' => 'npm',
                'name' => (string) $name,
                'version' => $version,
                'source_file' => $path,
            ];
        }

        return $deps;
    }

    private function stripNestedNodeModules(string $name): string
    {
        $position = strrpos($name, 'node_modules/');

        return $position === false ? $name : substr($name, $position + strlen('node_modules/'));
    }

    /**
     * @return array<int, array{ecosystem: string, name: string, version: string, source_file: string}>
     */
    private function parsePackageJsonPinned(string $content, string $path): array
    {
        $data = json_decode($content, true);
        if (! is_array($data)) {
            return [];
        }
        $deps = [];
        foreach (['dependencies', 'devDependencies', 'optionalDependencies'] as $section) {
            if (! is_array($data[$section] ?? null)) {
                continue;
            }
            foreach ($data[$section] as $name => $version) {
                $version = trim((string) $version);
                if (preg_match('/^v?\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/', $version)) {
                    $deps[] = [
                        'ecosystem' => 'npm',
                        'name' => (string) $name,
                        'version' => ltrim($version, 'v'),
                        'source_file' => $path,
                    ];
                }
            }
        }

        return $deps;
    }

    /**
     * @return array<int, array{ecosystem: string, name: string, version: string, source_file: string}>
     */
    private function parseComposerLock(string $content, string $path): array
    {
        $data = json_decode($content, true);
        if (! is_array($data)) {
            return [];
        }
        $deps = [];
        foreach (['packages', 'packages-dev'] as $section) {
            foreach (($data[$section] ?? []) as $package) {
                if (! is_array($package)) {
                    continue;
                }
                $name = trim((string) ($package['name'] ?? ''));
                $version = ltrim(trim((string) ($package['version'] ?? '')), 'v');
                if ($name !== '' && $this->isExactVersion($version)) {
                    $deps[] = [
                        'ecosystem' => 'Packagist',
                        'name' => $name,
                        'version' => $version,
                        'source_file' => $path,
                    ];
                }
            }
        }

        return $deps;
    }

    /**
     * @return array<int, array{ecosystem: string, name: string, version: string, source_file: string}>
     */
    private function parseRequirements(string $content, string $path): array
    {
        $deps = [];
        foreach (preg_split('/\r\n|\r|\n/', $content) ?: [] as $line) {
            $line = trim(preg_replace('/\s+#.*$/', '', $line) ?? $line);
            if ($line === '' || str_starts_with($line, '#') || str_starts_with($line, '-')) {
                continue;
            }
            if (! preg_match('/^([A-Za-z0-9_.-]+)(?:\[[^\]]*\])?\s*===?\s*([^\s;]+)$/', $line, $match)) {
                continue;
            }
            $name = $match[1];
            $version = trim($match[2]);
            if ($this->isExactVersion($version)) {
                $deps[] = [
                    'ecosystem' => 'PyPI',
                    'name' => $name,
                    'version' => $version,
                    'source_file' => $path,
                ];
            }
        }

        return $deps;
    }

    /**
     * @return array<int, array{ecosystem: string, name: string, version: string, source_file: string}>
     */
    private function parseGoMod(string $content, string $path): array
    {
        $deps = [];
        $inRequireBlock = false;
        foreach (preg_split('/\r\n|\r|\n/', $content) ?: [] as $line) {
            $line = trim($line);
            if (preg_match('/^require\s*\($/', $line)) {
                $inRequireBlock = true;

                continue;
            }
            if ($inRequireBlock && $line === ')') {
                $inRequireBlock = false;

                continue;
            }
            $candidate = $inRequireBlock ? $line : (preg_match('/^require\s+(.+)$/', $line, $m) ? trim($m[1]) : '');
            if ($candidate === '') {
                continue;
            }
            $candidate = trim(preg_replace('/\/\/.*$/', '', $candidate) ?? $candidate);
            if (preg_match('/^(\S+)\s+(v[0-9][^\s]+)$/', $candidate, $match)) {
                $deps[] = [
                    'ecosystem' => 'Go',
                    'name' => $match[1],
                    'version' => ltrim($match[2], 'v'),
                    'source_file' => $path,
                ];
            }
        }

        return $deps;
    }

    /**
     * @return array<int, array{ecosystem: string, name: string, version: string, source_file: string}>
     */
    private function parseCargoLock(string $content, string $path): array
    {
        $deps = [];
        if (preg_match_all('/\[\[package\]\]\s+name\s*=\s*"([^"]+)"\s+version\s*=\s*"([^"]+)"/', $content, $matches, PREG_SET_ORDER)) {
            foreach ($matches as $match) {
                $deps[] = [
                    'ecosystem' => 'crates.io',
                    'name' => $match[1],
                    'version' => $match[2],
                    'source_file' => $path,
                ];
            }
        }

        return $deps;
    }

    /**
     * @return array<int, array{ecosystem: string, name: string, version: string, source_file: string}>
     */
    private function parseGemfileLock(string $content, string $path): array
    {
        $deps = [];
        if (preg_match_all('/^\s{4}([A-Za-z0-9_.-]+) \(([0-9][^)]*)\)$/m', $content, $matches, PREG_SET_ORDER)) {
            foreach ($matches as $match) {
                $version = trim(explode('-', $match[2])[0]);
                if ($this->isExactVersion($version)) {
                    $deps[] = [
                        'ecosystem' => 'RubyGems',
                        'name' => $match[1],
                        'version' => $version,
                        'source_file' => $path,
                    ];
                }
            }
        }

        return $deps;
    }

    private function isExactVersion(string $version): bool
    {
        return (bool) preg_match('/^\d+(?:\.\d+){1,3}(?:[-+][0-9A-Za-z.-]+)?$/', $version);
    }
}
