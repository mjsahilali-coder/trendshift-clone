<?php

namespace App\Services\Security;

class SecretScanner
{
    private const MAX_FINDINGS_PER_FILE = 8;

    /**
     * @var array<int, array{id: string, title: string, severity: string, regex: string, description: string, recommendation: string}>
     */
    private const PATTERNS = [
        [
            'id' => 'aws_access_key',
            'title' => 'Possible AWS access key ID committed',
            'severity' => 'critical',
            'regex' => '/(?<![A-Z0-9])(?:AKIA|ASIA)[0-9A-Z]{16}(?![A-Z0-9])/',
            'description' => 'A string matching the AWS access key ID format was found in repository source. Access key IDs are not secret by themselves, but they are paired with secret access keys and expose an AWS account to abuse if active.',
            'recommendation' => 'Disable and rotate the key in AWS IAM, remove it from git history, and load credentials from environment variables or a secrets manager.',
        ],
        [
            'id' => 'github_token',
            'title' => 'Possible GitHub token committed',
            'severity' => 'critical',
            'regex' => '/\b(?:gh[pousr]_[A-Za-z0-9]{36,255}|github_pat_[A-Za-z0-9_]{60,255})\b/',
            'description' => 'A string matching a GitHub personal access token or fine-grained token format was found in source.',
            'recommendation' => 'Revoke the token in GitHub settings, rotate it, remove it from git history, and use short-lived credentials stored outside the repository.',
        ],
        [
            'id' => 'stripe_live_key',
            'title' => 'Possible Stripe live secret key committed',
            'severity' => 'critical',
            'regex' => '/\b(?:sk|rk)_live_[0-9A-Za-z]{16,}\b/',
            'description' => 'A string matching a Stripe live secret or restricted key format was found in source, which could allow payment or customer data access.',
            'recommendation' => 'Roll the affected Stripe key immediately, remove it from git history, and store it only in server-side environment configuration.',
        ],
        [
            'id' => 'private_key',
            'title' => 'Private key block committed',
            'severity' => 'critical',
            'regex' => '/-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/',
            'description' => 'A private key PEM block was found in repository content. Anyone with the key can impersonate the associated service or decrypt traffic.',
            'recommendation' => 'Revoke the key pair, generate a new key, remove the private key from git history, and store it in a secrets manager with restricted access.',
        ],
        [
            'id' => 'slack_token',
            'title' => 'Possible Slack token committed',
            'severity' => 'high',
            'regex' => '/\bxox[baprs]-[0-9A-Za-z-]{10,}\b/',
            'description' => 'A string matching a Slack API token format was found in source.',
            'recommendation' => 'Revoke the token in the Slack app configuration, rotate it, and keep it in environment variables.',
        ],
        [
            'id' => 'google_api_key',
            'title' => 'Possible Google API key committed',
            'severity' => 'high',
            'regex' => '/\bAIza[0-9A-Za-z\-_]{35}\b/',
            'description' => 'A string matching a Google API key format was found in source.',
            'recommendation' => 'Restrict the API key by referrer/IP and API, rotate it if unrestricted, and move it to environment configuration.',
        ],
        [
            'id' => 'openai_key',
            'title' => 'Possible OpenAI API key committed',
            'severity' => 'high',
            'regex' => '/\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/',
            'description' => 'A string matching an OpenAI API key format was found in source.',
            'recommendation' => 'Revoke the key in the OpenAI dashboard, rotate it, and load it from environment variables or a secrets manager.',
        ],
        [
            'id' => 'generic_secret_assignment',
            'title' => 'Hardcoded credential or secret assignment',
            'severity' => 'high',
            'regex' => '/(?i)\b(?:password|passwd|pwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret)\b\s*[:=]\s*[\'"]([^\'"]{8,})[\'"]/',
            'description' => 'A password, token, or secret appears to be assigned a literal value in source code. Hardcoded credentials can leak through repository access, forks, or build artifacts.',
            'recommendation' => 'Move the value to an environment variable or secrets manager, rotate the credential, and remove it from git history.',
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
            if ($pattern['id'] === 'private_key') {
                if (preg_match_all($pattern['regex'], $content, $matches, PREG_OFFSET_CAPTURE)) {
                    foreach ($matches[0] as $match) {
                        $offset = (int) $match[1];
                        $lineNumber = substr_count(substr($content, 0, $offset), "\n") + 1;
                        $finding = $this->makeFinding($pattern, $path, $lineNumber, 'Private key block pattern matched; key material intentionally redacted.');
                        if ($finding !== null && ! isset($seen[$finding['fingerprint']])) {
                            $seen[$finding['fingerprint']] = true;
                            $findings[] = $finding;
                        }
                    }
                }

                continue;
            }

            foreach ($lines as $index => $line) {
                if (count($findings) >= self::MAX_FINDINGS_PER_FILE) {
                    break;
                }
                if ($this->isCommentLine($line)) {
                    continue;
                }
                if (! preg_match($pattern['regex'], $line, $matches)) {
                    continue;
                }
                if ($pattern['id'] === 'generic_secret_assignment') {
                    $value = (string) ($matches[1] ?? '');
                    if ($this->isLikelyPlaceholder($value)) {
                        continue;
                    }
                }
                $lineNumber = $index + 1;
                $finding = $this->makeFinding(
                    $pattern,
                    $path,
                    $lineNumber,
                    sprintf('Line %d matched the %s detection rule. The matched value is intentionally redacted.', $lineNumber, $pattern['id'])
                );
                if ($finding !== null && ! isset($seen[$finding['fingerprint']])) {
                    $seen[$finding['fingerprint']] = true;
                    $findings[] = $finding;
                }
            }
        }

        return $findings;
    }

    /**
     * @param  array{id: string, title: string, severity: string, regex: string, description: string, recommendation: string}  $pattern
     * @return array<string, mixed>|null
     */
    private function makeFinding(array $pattern, string $path, int $lineNumber, string $evidence): ?array
    {
        return [
            'fingerprint' => hash('sha256', 'secret|'.$pattern['id'].'|'.$path.'|'.$lineNumber),
            'category' => 'secret',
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
            'evidence_redacted' => $evidence,
            'references' => [],
        ];
    }

    private function shouldScanPath(string $path): bool
    {
        $lower = strtolower($path);
        $base = basename($lower);
        if (preg_match('~(^|/)(node_modules|vendor|dist|build|coverage|\.git)/~', $lower)) {
            return false;
        }
        if (preg_match('~(^|/)(tests?|specs?|__tests__|fixtures?|examples?|samples?|docs?)/~', $lower)) {
            return false;
        }
        if (preg_match('~\.min\.(js|css)$~', $lower) || preg_match('~\.(lock|map)$~', $lower)) {
            return false;
        }
        if (in_array($base, ['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'composer.lock', 'cargo.lock', 'gemfile.lock', 'go.sum'], true)) {
            return false;
        }
        if (preg_match('/^(readme|changelog|license|contributing)/', $base)) {
            return false;
        }

        return true;
    }

    private function isCommentLine(string $line): bool
    {
        $trimmed = ltrim($line);

        return $trimmed !== '' && (str_starts_with($trimmed, '//') || str_starts_with($trimmed, '#') || str_starts_with($trimmed, '*') || str_starts_with($trimmed, '/*'));
    }

    private function isLikelyPlaceholder(string $value): bool
    {
        $lower = strtolower(trim($value));
        if (strlen($lower) < 8) {
            return true;
        }
        $placeholders = ['example', 'placeholder', 'your_', 'your-', 'changeme', 'change_me', 'dummy', 'sample', 'todo', 'xxxx', '****', '<', '>', '${', '{{', 'process.env', 'os.environ', 'import.meta.env', 'getenv', 'env(', 'null', 'undefined', 'true', 'false', 'none', 'secret_here', 'password_here', 'test_', '_test', 'demo'];
        foreach ($placeholders as $needle) {
            if (str_contains($lower, $needle)) {
                return true;
            }
        }
        if (preg_match('/^[a-z_][a-z0-9_]*$/', $value)) {
            return true;
        }
        if (preg_match('/^(.)\1+$/', $value)) {
            return true;
        }

        return false;
    }
}
