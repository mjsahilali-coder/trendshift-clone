<?php

namespace App\Services\Security;

use RuntimeException;
use Throwable;

class RepositorySecurityScanner
{
    public const VERSION = '1.0.0';

    private const MAX_FETCHED_FILES = 55;

    private const MAX_FETCHED_BYTES = 1_600_000;

    private const MAX_SINGLE_FILE_BYTES = 180_000;

    private const SOURCE_EXTENSIONS = [
        'php', 'js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs', 'py', 'rb', 'go', 'java', 'kt', 'kts',
        'cs', 'rs', 'sh', 'bash', 'ps1', 'yml', 'yaml', 'json', 'toml', 'ini', 'conf', 'env',
        'xml', 'sql', 'html', 'vue', 'svelte', 'tf', 'hcl',
    ];

    private const IGNORED_SEGMENTS = [
        'node_modules/', 'vendor/', 'dist/', 'build/', 'coverage/', '.git/', '.next/', 'bower_components/',
    ];

    public function __construct(
        private readonly GithubScannerClient $github,
        private readonly DependencyScanner $dependencies,
        private readonly SecretScanner $secrets,
        private readonly CodePatternScanner $codePatterns,
    ) {
    }

    /**
     * @return array<string, mixed>
     */
    public function scan(string $fullName): array
    {
        $meta = $this->github->repository($fullName);
        $fullName = $meta['full_name'] ?: $fullName;
        $branch = $meta['default_branch'] ?: 'main';
        $tree = $this->github->tree($fullName, $branch);

        $treeFiles = $tree['files'];
        $findings = [];
        $findings = array_merge($findings, $this->scanSuspiciousFiles($treeFiles));

        $selected = $this->selectFiles($treeFiles);
        $contents = $selected === []
            ? []
            : $this->github->files($fullName, $branch, array_keys($selected));

        foreach ($contents as $path => $content) {
            if (! is_string($content) || $content === '') {
                continue;
            }
            $lower = strtolower((string) $path);
            if (! str_ends_with($lower, '.lock') && ! in_array(basename($lower), ['package-lock.json', 'npm-shrinkwrap.json', 'go.mod', 'requirements.txt', 'package.json'], true)) {
                foreach ($this->secrets->scan((string) $path, $content) as $finding) {
                    $findings[] = $finding;
                }
            }
            foreach ($this->codePatterns->scan((string) $path, $content) as $finding) {
                $findings[] = $finding;
            }
        }

        $extracted = $this->dependencies->extractDependencies($contents);
        $dependencyResult = $this->dependencies->check($extracted['dependencies']);
        $findings = array_merge($findings, $dependencyResult['findings']);

        $findings = $this->deduplicateAndSort($findings);
        $counts = $this->countBySeverity($findings);
        $score = $this->calculateScore($findings);
        $overallStatus = $this->calculateOverallStatus($score, $findings, $counts);

        return [
            'score' => $score,
            'overall_status' => $overallStatus,
            'counts' => $counts,
            'total_findings' => count($findings),
            'files_scanned' => count($contents),
            'dependencies_checked' => $dependencyResult['checked'],
            'findings' => $findings,
            'metadata' => [
                'branch' => $branch,
                'tree_sha' => $tree['sha'],
                'tree_truncated' => $tree['truncated'],
                'repo_size_kb' => $meta['size_kb'],
                'language' => $meta['language'],
                'archived' => $meta['archived'],
                'files_in_tree' => count($treeFiles),
                'files_selected' => count($selected),
                'files_fetched' => count($contents),
                'manifests_found' => $extracted['manifests'],
                'dependencies_checked' => $dependencyResult['checked'],
                'osv_failed_queries' => $dependencyResult['failed'],
                'limits' => [
                    'max_files' => self::MAX_FETCHED_FILES,
                    'max_file_bytes' => self::MAX_SINGLE_FILE_BYTES,
                    'max_total_bytes' => self::MAX_FETCHED_BYTES,
                ],
                'data_sources' => ['GitHub REST API', 'raw.githubusercontent.com', 'OSV.dev'],
                'static_analysis' => 'heuristic-patterns-no-code-execution',
            ],
        ];
    }

    /**
     * @param  array<int, array{path: string, size: int}>  $treeFiles
     * @return array<int, array<string, mixed>>
     */
    private function scanSuspiciousFiles(array $treeFiles): array
    {
        $findings = [];
        $seen = [];

        foreach ($treeFiles as $file) {
            $path = $file['path'];
            $lower = strtolower($path);
            $base = basename($lower);
            if ($this->isIgnoredPath($lower)) {
                continue;
            }

            $rule = null;
            if (($base === '.env' || str_starts_with($base, '.env.')) && ! in_array($base, ['.env.example', '.env.sample', '.env.template', '.env.dist'], true)) {
                $rule = [
                    'id' => 'committed_env_file',
                    'category' => 'misconfiguration',
                    'severity' => 'high',
                    'title' => 'Environment file committed to repository',
                    'description' => 'A .env file is tracked in the public repository. Environment files commonly hold database passwords, API keys, and signing secrets that should never be committed.',
                    'recommendation' => 'Remove the file from git and its history, rotate every credential it contained, commit a .env.example with placeholder keys, and add .env to .gitignore.',
                ];
            } elseif (preg_match('/(^|\/)(id_rsa|id_dsa|id_ecdsa|id_ed25519)$/', $lower) || preg_match('/\.(pem|key|p12|pfx|jks)$/', $base)) {
                $rule = [
                    'id' => 'private_key_file',
                    'category' => 'secret',
                    'severity' => 'high',
                    'title' => 'Private key or keystore file committed',
                    'description' => 'A file with a private key or keystore extension is present in the repository. Private keys must remain confidential and should not be stored in source control.',
                    'recommendation' => 'Remove the file from git history, revoke and reissue the certificate or key, and store private material in a secrets manager.',
                ];
            } elseif (preg_match('/(^|\/)(credentials\.json|secrets\.json|service-account[^\/]*\.json|\.npmrc|\.pypirc)$/', $lower)) {
                $rule = [
                    'id' => 'credential_file',
                    'category' => 'misconfiguration',
                    'severity' => 'high',
                    'title' => 'Potential credential file committed',
                    'description' => 'A file commonly used to store credentials, registry tokens, or service account keys is present in the repository.',
                    'recommendation' => 'Verify whether the file contains live credentials, remove it from git history, rotate any exposed secrets, and use environment variables or a secrets manager.',
                ];
            } elseif (preg_match('/\.(exe|dll|scr|vbs|bat|cmd|msi|jar)$/', $base)) {
                $rule = [
                    'id' => 'suspicious_executable',
                    'category' => 'suspicious_file',
                    'severity' => 'medium',
                    'title' => 'Executable or script file committed',
                    'description' => 'An executable or script file is committed to the repository. Such files are not scanned or executed by this tool and may be unexpected or malicious.',
                    'recommendation' => 'Confirm the file is intentional and trustworthy. Prefer building binaries from source in CI and avoid running downloaded executables.',
                ];
            }

            if ($rule === null) {
                continue;
            }
            $fingerprint = hash('sha256', 'file|'.$rule['id'].'|'.$path);
            if (isset($seen[$fingerprint])) {
                continue;
            }
            $seen[$fingerprint] = true;
            $findings[] = [
                'fingerprint' => $fingerprint,
                'category' => $rule['category'],
                'severity' => $rule['severity'],
                'confidence' => 'potential',
                'title' => $rule['title'],
                'description' => $rule['description'],
                'recommendation' => $rule['recommendation'],
                'file_path' => $path,
                'line_number' => null,
                'package_name' => null,
                'package_version' => null,
                'vulnerability_id' => null,
                'evidence_redacted' => sprintf('Repository tree contains %s; file contents were not executed and any secret material is intentionally not displayed.', $path),
                'references' => [],
            ];
            if (count($findings) >= 25) {
                break;
            }
        }

        return $findings;
    }

    /**
     * @param  array<int, array{path: string, size: int}>  $treeFiles
     * @return array<string, array{size: int, priority: int}>
     */
    private function selectFiles(array $treeFiles): array
    {
        $manifestNames = ['package.json', 'package-lock.json', 'npm-shrinkwrap.json', 'composer.lock', 'requirements.txt', 'go.mod', 'cargo.lock', 'gemfile.lock'];
        $candidates = [];

        foreach ($treeFiles as $file) {
            $path = $file['path'];
            $lower = strtolower($path);
            $base = basename($lower);
            $size = (int) $file['size'];
            if ($this->isIgnoredPath($lower) || $size > self::MAX_SINGLE_FILE_BYTES) {
                continue;
            }
            if (preg_match('~\.(png|jpe?g|gif|webp|svg|ico|pdf|zip|tar|gz|tgz|7z|rar|woff2?|ttf|eot|mp[34]|mov|avi|wasm|so|dylib|dll|exe|bin|class|o|a)$~', $lower)) {
                continue;
            }

            $priority = null;
            if (in_array($base, $manifestNames, true)) {
                $priority = 1;
            } elseif ($base === '.env' || (str_starts_with($base, '.env.') && ! in_array($base, ['.env.example', '.env.sample', '.env.template', '.env.dist'], true))) {
                $priority = 2;
            } elseif (in_array($base, ['dockerfile', 'docker-compose.yml', 'docker-compose.yaml', 'compose.yml', 'compose.yaml'], true) || preg_match('~^\.github/workflows/[^/]+\.ya?ml$~', $lower)) {
                $priority = 2;
            } else {
                $extension = pathinfo($lower, PATHINFO_EXTENSION);
                if (in_array($extension, self::SOURCE_EXTENSIONS, true) && ! str_contains($base, '.min.')) {
                    $priority = 3;
                }
            }

            if ($priority === null) {
                continue;
            }

            $candidates[] = [
                'path' => $path,
                'size' => $size,
                'priority' => $priority,
                'depth' => substr_count($path, '/'),
            ];
        }

        usort($candidates, static function (array $a, array $b): int {
            return [$a['priority'], $a['depth'], strlen($a['path']), $a['path']]
                <=> [$b['priority'], $b['depth'], strlen($b['path']), $b['path']];
        });

        $selected = [];
        $totalBytes = 0;
        $perManifestCount = [];
        foreach ($candidates as $candidate) {
            if (count($selected) >= self::MAX_FETCHED_FILES) {
                break;
            }
            $base = strtolower(basename($candidate['path']));
            if ($candidate['priority'] === 1) {
                $perManifestCount[$base] = ($perManifestCount[$base] ?? 0) + 1;
                if ($perManifestCount[$base] > 2) {
                    continue;
                }
            }
            if ($totalBytes + $candidate['size'] > self::MAX_FETCHED_BYTES) {
                continue;
            }
            $totalBytes += $candidate['size'];
            $selected[$candidate['path']] = ['size' => $candidate['size'], 'priority' => $candidate['priority']];
        }

        return $selected;
    }

    private function isIgnoredPath(string $lower): bool
    {
        foreach (self::IGNORED_SEGMENTS as $segment) {
            if (str_contains($lower, $segment)) {
                return true;
            }
        }
        if (preg_match('~(^|/)(tests?|specs?|__tests__|fixtures?|examples?|samples?|docs?)/~', $lower)) {
            return true;
        }

        return false;
    }

    /**
     * @param  array<int, array<string, mixed>>  $findings
     * @return array<int, array<string, mixed>>
     */
    private function deduplicateAndSort(array $findings): array
    {
        $unique = [];
        foreach ($findings as $finding) {
            $fingerprint = (string) ($finding['fingerprint'] ?? '');
            if ($fingerprint === '' || isset($unique[$fingerprint])) {
                continue;
            }
            $unique[$fingerprint] = $finding;
        }

        $severityOrder = ['critical' => 0, 'high' => 1, 'medium' => 2, 'low' => 3];
        $confidenceOrder = ['confirmed' => 0, 'potential' => 1];
        $values = array_values($unique);
        usort($values, static function (array $a, array $b) use ($severityOrder, $confidenceOrder): int {
            return [
                $confidenceOrder[$a['confidence'] ?? 'potential'] ?? 1,
                $severityOrder[$a['severity'] ?? 'low'] ?? 4,
                (string) ($a['category'] ?? ''),
                (string) ($a['file_path'] ?? ''),
                (int) ($a['line_number'] ?? 0),
            ] <=> [
                $confidenceOrder[$b['confidence'] ?? 'potential'] ?? 1,
                $severityOrder[$b['severity'] ?? 'low'] ?? 4,
                (string) ($b['category'] ?? ''),
                (string) ($b['file_path'] ?? ''),
                (int) ($b['line_number'] ?? 0),
            ];
        });

        return $values;
    }

    /**
     * @param  array<int, array<string, mixed>>  $findings
     * @return array{critical: int, high: int, medium: int, low: int}
     */
    private function countBySeverity(array $findings): array
    {
        $counts = ['critical' => 0, 'high' => 0, 'medium' => 0, 'low' => 0];
        foreach ($findings as $finding) {
            $severity = (string) ($finding['severity'] ?? 'low');
            if (isset($counts[$severity])) {
                $counts[$severity]++;
            }
        }

        return $counts;
    }

    /**
     * @param  array<int, array<string, mixed>>  $findings
     */
    private function calculateScore(array $findings): int
    {
        $confirmedWeights = ['critical' => 35, 'high' => 20, 'medium' => 9, 'low' => 3];
        $potentialWeights = ['critical' => 20, 'high' => 10, 'medium' => 5, 'low' => 2];
        $penalty = 0;
        foreach ($findings as $finding) {
            $confidence = (string) ($finding['confidence'] ?? 'potential');
            $severity = (string) ($finding['severity'] ?? 'low');
            $weights = $confidence === 'confirmed' ? $confirmedWeights : $potentialWeights;
            $penalty += $weights[$severity] ?? 1;
        }

        return max(0, 100 - min(100, $penalty));
    }

    /**
     * @param  array<int, array<string, mixed>>  $findings
     * @param  array{critical: int, high: int, medium: int, low: int}  $counts
     */
    private function calculateOverallStatus(int $score, array $findings, array $counts): string
    {
        $confirmedCritical = false;
        foreach ($findings as $finding) {
            if (($finding['confidence'] ?? '') === 'confirmed' && ($finding['severity'] ?? '') === 'critical') {
                $confirmedCritical = true;
                break;
            }
        }

        if ($confirmedCritical || $score < 45) {
            return 'critical';
        }
        if ($score < 85 || $counts['critical'] > 0 || $counts['high'] > 0) {
            return 'warning';
        }

        return 'secure';
    }
}
