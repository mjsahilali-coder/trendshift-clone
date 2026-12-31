<?php

namespace App\Services\Security;

class CodePatternScanner
{
    private const MAX_FINDINGS_PER_FILE = 5;

    /**
     * @var array<int, array{id: string, title: string, severity: string, regex: string, description: string, recommendation: string}>
     */
    private const PATTERNS = [
        [
            'id' => 'dynamic_eval',
            'title' => 'Dynamic code execution with eval()',
            'severity' => 'high',
            'regex' => '/\beval\s*\(/',
            'description' => 'The code calls eval(), which executes arbitrary input as code. If any part of the evaluated string can be influenced by a user or external data, it can lead to remote code execution.',
            'recommendation' => 'Replace eval() with explicit parsing, a safe interpreter, or a whitelist of allowed operations. Never pass user-controlled data to eval().',
        ],
        [
            'id' => 'command_injection_php',
            'title' => 'User input passed to a shell execution function',
            'severity' => 'critical',
            'regex' => '/(?:shell_exec|system|passthru|exec|popen|proc_open)\s*\([^;]*(?:\$_(?:GET|POST|REQUEST|COOKIE|SERVER)|request\s*\()/i',
            'description' => 'A request-controlled value appears to be passed into a shell execution function, which can allow command injection.',
            'recommendation' => 'Avoid shell execution. Use native APIs or escape arguments with escapeshellarg(), and validate input against a strict allowlist.',
        ],
        [
            'id' => 'command_injection_js',
            'title' => 'Dynamic input passed to child_process',
            'severity' => 'high',
            'regex' => '/(?:child_process\.)?(?:exec|execSync)\s*\(\s*(?:`[^`]*\$\{|[\'"][^\'"]*[\'"]\s*\+)/',
            'description' => 'A dynamically constructed command is passed to child_process.exec or execSync, which can allow command injection if input is user-controlled.',
            'recommendation' => 'Use execFile/spawn with an argument array, avoid shell interpolation, and validate all input with an allowlist.',
        ],
        [
            'id' => 'unsafe_deserialization',
            'title' => 'Unsafe deserialization of request data',
            'severity' => 'high',
            'regex' => '/\bunserialize\s*\(\s*\$_(?:GET|POST|REQUEST|COOKIE)/i',
            'description' => 'Request data is passed directly to unserialize(), which can trigger object injection and potentially remote code execution.',
            'recommendation' => 'Use JSON decoding instead of PHP serialization for untrusted input, or restrict allowed classes with an allowlist.',
        ],
        [
            'id' => 'sql_string_interpolation',
            'title' => 'SQL query built with string interpolation',
            'severity' => 'high',
            'regex' => '/(?:mysqli_query|mysql_query|->query|DB::select|DB::raw|->whereRaw)\s*\(\s*[\'"][^\'"]*(?:\$[A-Za-z_]|\{[^}]+\})/i',
            'description' => 'A SQL statement appears to be built by interpolating variables directly into the query string, which can allow SQL injection.',
            'recommendation' => 'Use parameterized queries or bound placeholders instead of concatenating or interpolating values into SQL.',
        ],
        [
            'id' => 'tls_verification_disabled',
            'title' => 'TLS certificate verification disabled',
            'severity' => 'medium',
            'regex' => '/(?:verify\s*=\s*False|NODE_TLS_REJECT_UNAUTHORIZED\s*[:=]\s*[\'"]?0|rejectUnauthorized\s*:\s*false|CURLOPT_SSL_VERIFYPEER\s*,\s*(?:false|0)|InsecureSkipVerify\s*:\s*true)/',
            'description' => 'TLS certificate verification is disabled in this code, making network connections vulnerable to man-in-the-middle attacks.',
            'recommendation' => 'Enable certificate verification and configure the correct CA bundle instead of disabling verification.',
        ],
        [
            'id' => 'wildcard_cors',
            'title' => 'Wildcard CORS origin configured',
            'severity' => 'medium',
            'regex' => '/Access-Control-Allow-Origin[\'"]?\s*[:=,]\s*[\'"]\*/i',
            'description' => 'The code allows any website origin to read responses. Combined with cookies or credentials this can expose authenticated data.',
            'recommendation' => 'Restrict Access-Control-Allow-Origin to an explicit allowlist of trusted frontend origins.',
        ],
    ];

    /**
     * @return array<int, array<string, mixed>>
     */
    public function scan(string $path, string $content): array
    {
        if (! $this->shouldScanPath($path) || $content === '') {
            return [];
        }

        $findings = [];
        $seen = [];
        $lines = preg_split('/\r\n|\r|\n/', $content) ?: [];

        foreach (self::PATTERNS as $pattern) {
            foreach ($lines as $index => $line) {
                if (count($findings) >= self::MAX_FINDINGS_PER_FILE) {
                    break;
                }
                if ($this->isCommentLine($line)) {
                    continue;
                }
                if (preg_match($pattern['regex'], $line) !== 1) {
                    continue;
                }
                if ($pattern['id'] === 'wildcard_cors' && preg_match('/allow-credentials\s*[:=]\s*[\'"]?true/i', $content) !== 1) {
                    // Still report wildcard CORS, but only once per file.
                }
                $lineNumber = $index + 1;
                $fingerprint = hash('sha256', 'code|'.$pattern['id'].'|'.$path.'|'.$lineNumber);
                if (isset($seen[$fingerprint])) {
                    continue;
                }
                $seen[$fingerprint] = true;
                $findings[] = [
                    'fingerprint' => $fingerprint,
                    'category' => 'dangerous_code',
                    'severity' => $pattern['severity'],
                    'confidence' => 'potential',
                    'title' => $pattern['title'],
                    'description' => $pattern['description'],
                    'recommendation' => $pattern['recommendation'],
                    'file_path' => $path,
                    'line_number' => $lineNumber,
                    'package_name' => null,
                    'package_version' => null,
                    'vulnerability_id' => null,
                    'evidence_redacted' => sprintf('Line %d matched the %s static analysis rule. Review the surrounding code; this is heuristic and may be a false positive.', $lineNumber, $pattern['id']),
                    'references' => [],
                ];
            }
        }

        $workflowFindings = $this->scanWorkflow($path, $content, $seen);
        $findings = array_merge($findings, $workflowFindings);

        return $findings;
    }

    /**
     * @param  array<string, bool>  $seen
     * @return array<int, array<string, mixed>>
     */
    private function scanWorkflow(string $path, string $content, array &$seen): array
    {
        $lower = strtolower($path);
        if (! preg_match('~^\.github/workflows/[^/]+\.ya?ml$~', $lower)) {
            return [];
        }

        $findings = [];
        $lines = preg_split('/\r\n|\r|\n/', $content) ?: [];
        $rules = [
            [
                'id' => 'workflow_pull_request_target',
                'title' => 'Workflow uses pull_request_target trigger',
                'severity' => 'medium',
                'needle' => '/(?:^|\s)pull_request_target\s*(?::|\s*$)/',
                'description' => 'This GitHub Actions workflow uses pull_request_target, which runs with repository secrets and a write token for pull requests from forks. If it checks out or executes untrusted PR code, secrets can be exposed.',
                'recommendation' => 'Use pull_request for untrusted code, avoid checking out PR head code in pull_request_target workflows, and minimize token permissions.',
            ],
            [
                'id' => 'workflow_write_all',
                'title' => 'Workflow grants write-all permissions',
                'severity' => 'medium',
                'needle' => '/\bpermissions\s*:\s*write-all\b/',
                'description' => 'The workflow requests write-all GITHUB_TOKEN permissions, giving every job broad write access to the repository.',
                'recommendation' => 'Set explicit read-only permissions at workflow level and grant only the specific write scopes each job needs.',
            ],
        ];

        foreach ($rules as $rule) {
            foreach ($lines as $index => $line) {
                $trimmed = ltrim($line);
                if ($trimmed === '' || str_starts_with($trimmed, '#')) {
                    continue;
                }
                if (preg_match($rule['needle'], $line) !== 1) {
                    continue;
                }
                $lineNumber = $index + 1;
                $fingerprint = hash('sha256', 'misconfig|'.$rule['id'].'|'.$path.'|'.$lineNumber);
                if (isset($seen[$fingerprint])) {
                    continue;
                }
                $seen[$fingerprint] = true;
                $findings[] = [
                    'fingerprint' => $fingerprint,
                    'category' => 'misconfiguration',
                    'severity' => $rule['severity'],
                    'confidence' => 'potential',
                    'title' => $rule['title'],
                    'description' => $rule['description'],
                    'recommendation' => $rule['recommendation'],
                    'file_path' => $path,
                    'line_number' => $lineNumber,
                    'package_name' => null,
                    'package_version' => null,
                    'vulnerability_id' => null,
                    'evidence_redacted' => sprintf('Line %d matched the %s workflow configuration rule.', $lineNumber, $rule['id']),
                    'references' => [],
                ];
            }
        }

        return $findings;
    }

    private function shouldScanPath(string $path): bool
    {
        $lower = strtolower($path);
        $base = basename($lower);
        if (preg_match('~(^|/)(node_modules|vendor|dist|build|coverage|\.git)/~', $lower)) {
            return false;
        }
        if (preg_match('~(^|/)(tests?|specs?|__tests__|fixtures?|examples?|samples?)/~', $lower)) {
            return false;
        }
        if (preg_match('~\.min\.(js|css)$~', $lower) || preg_match('~\.(lock|map)$~', $lower)) {
            return false;
        }
        if (in_array($base, ['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'composer.lock', 'cargo.lock', 'gemfile.lock'], true)) {
            return false;
        }

        return true;
    }

    private function isCommentLine(string $line): bool
    {
        $trimmed = ltrim($line);

        return $trimmed !== '' && (str_starts_with($trimmed, '//') || str_starts_with($trimmed, '#') || str_starts_with($trimmed, '*') || str_starts_with($trimmed, '/*'));
    }
}
