<?php
declare(strict_types=1);

/**
 * MoMedia PLC — Advertising Inquiry Endpoint
 * Compatible with Yegara cPanel (PHP 7.4 / 8.x, zero external dependencies).
 * Supports authenticated cPanel SMTP via config/mail.php (or env vars) with PHP mail() fallback.
 */

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store, no-cache, must-revalidate');

const RECIPIENT_EMAIL = 'momediaplc@gmail.com';
const RECIPIENT_NAME  = 'MoMedia PLC';

function respond(int $status, array $payload): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function clean_header_value(string $value): string
{
    return trim(str_replace(["\r", "\n", "\0"], ' ', $value));
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(405, [
        'ok'    => false,
        'error' => 'Method not allowed. Please submit the inquiry form using POST.'
    ]);
}

// Parse JSON or standard form-encoded body
$rawBody = file_get_contents('php://input');
$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
if (stripos($contentType, 'application/json') !== false && $rawBody !== false && $rawBody !== '') {
    $input = json_decode($rawBody, true);
    if (!is_array($input)) {
        respond(400, ['ok' => false, 'error' => 'Invalid request payload.']);
    }
} else {
    $input = $_POST;
}

// Soft same-origin check when Origin header is present
if (!empty($_SERVER['HTTP_ORIGIN']) && !empty($_SERVER['HTTP_HOST'])) {
    $originHost = parse_url($_SERVER['HTTP_ORIGIN'], PHP_URL_HOST);
    $serverHost = preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST']);
    if ($originHost && strcasecmp($originHost, $serverHost) !== 0) {
        respond(403, ['ok' => false, 'error' => 'Cross-origin submissions are not permitted.']);
    }
}

// 1. Spam Protection: Honeypot & Minimum Fill-Time
$honeypot = trim((string)($input['website'] ?? ''));
if ($honeypot !== '') {
    respond(400, ['ok' => false, 'error' => 'Unable to process submission.']);
}

$startedAt = (int)($input['form_started_at'] ?? 0);
$nowMs = (int)round(microtime(true) * 1000);
if ($startedAt > 0) {
    $elapsedMs = $nowMs - $startedAt;
    if ($elapsedMs < 2000 || $elapsedMs > 43200000) {
        respond(400, ['ok' => false, 'error' => 'Please take a moment to complete the form and try again.']);
    }
}

// 2. IP-Based Rate Limiting (max 5 submissions per 15 minutes)
$clientIp = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$rateFile = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'momedia_rl_' . hash('sha256', $clientIp) . '.json';
$windowSeconds = 900;
$maxRequests = 5;
$nowSec = time();
$timestamps = [];

if (is_file($rateFile)) {
    $decoded = json_decode((string)@file_get_contents($rateFile), true);
    if (is_array($decoded)) {
        $timestamps = array_values(array_filter($decoded, static function ($ts) use ($nowSec, $windowSeconds): bool {
            return is_int($ts) && ($nowSec - $ts) < $windowSeconds;
        }));
    }
}

if (count($timestamps) >= $maxRequests) {
    respond(429, [
        'ok'    => false,
        'error' => 'Too many inquiries sent recently. Please wait a few minutes or call +251 905 199 951.'
    ]);
}

// 3. Server-Side Input Validation
$allowedServices = [
    'Radio Advertising',
    'Event Activations',
    'Video Production and Social Media',
    'Branding and Advertising',
    'The Addis Show Sponsorship',
];

$service = clean_header_value((string)($input['service'] ?? ''));
$name    = clean_header_value((string)($input['name'] ?? ''));
$email   = clean_header_value((string)($input['email'] ?? ''));
$phone   = clean_header_value((string)($input['phone'] ?? ''));
$message = trim(str_replace("\0", '', (string)($input['message'] ?? '')));

if (!in_array($service, $allowedServices, true)) {
    respond(422, ['ok' => false, 'field' => 'service', 'error' => 'Please select a valid advertising service.']);
}

$nameLen = function_exists('mb_strlen') ? mb_strlen($name, 'UTF-8') : strlen($name);
if ($nameLen < 2 || $nameLen > 80) {
    respond(422, ['ok' => false, 'field' => 'name', 'error' => 'Please enter your name or company (2–80 characters).']);
}

if ($email === '' || strlen($email) > 120 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(422, ['ok' => false, 'field' => 'email', 'error' => 'Please enter a valid email address.']);
}

$digitsOnly = preg_replace('/\D+/', '', $phone);
if (!preg_match('/^\+?[0-9\s\-().]{7,25}$/', $phone) || strlen((string)$digitsOnly) < 7) {
    respond(422, ['ok' => false, 'field' => 'phone', 'error' => 'Please enter a valid phone number.']);
}

$msgLen = function_exists('mb_strlen') ? mb_strlen($message, 'UTF-8') : strlen($message);
if ($msgLen < 10 || $msgLen > 1500) {
    respond(422, ['ok' => false, 'field' => 'message', 'error' => 'Please share campaign details (10–1,500 characters).']);
}

// Block obvious link-spam payloads
if (preg_match_all('/https?:\/\//i', $message) > 3) {
    respond(422, ['ok' => false, 'field' => 'message', 'error' => 'Too many links in campaign details.']);
}

// Record rate-limit hit after passing validation
$timestamps[] = $nowSec;
@file_put_contents($rateFile, json_encode($timestamps), LOCK_EX);

// 4. Compose Email
$subject = "New Advertising Inquiry: {$service} — {$name}";
$submittedAt = gmdate('Y-m-d H:i:s') . ' UTC';
$bodyText = implode("\r\n", [
    'New advertising inquiry submitted through the MoMedia PLC website:',
    '',
    '------------------------------------------------------------',
    "Service:       {$service}",
    "Name / Brand:  {$name}",
    "Email:         {$email}",
    "Phone:         {$phone}",
    "Submitted At:  {$submittedAt}",
    '------------------------------------------------------------',
    '',
    'Campaign Details:',
    $message,
    '',
]);

// Load optional private SMTP configuration (gitignored) or environment variables
$configPath = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'config' . DIRECTORY_SEPARATOR . 'mail.php';
$mailConfig = is_file($configPath) ? require $configPath : [];
if (!is_array($mailConfig)) {
    $mailConfig = [];
}

$smtpHost   = (string)($mailConfig['smtp_host'] ?? getenv('MOMEDIA_SMTP_HOST') ?: '');
$smtpPort   = (int)($mailConfig['smtp_port'] ?? (getenv('MOMEDIA_SMTP_PORT') ?: 465));
$smtpSecure = strtolower((string)($mailConfig['smtp_secure'] ?? (getenv('MOMEDIA_SMTP_SECURE') ?: 'ssl')));
$smtpUser   = (string)($mailConfig['smtp_user'] ?? getenv('MOMEDIA_SMTP_USER') ?: '');
$smtpPass   = (string)($mailConfig['smtp_pass'] ?? getenv('MOMEDIA_SMTP_PASS') ?: '');
$fromEmail  = clean_header_value((string)($mailConfig['from_email'] ?? (getenv('MOMEDIA_FROM_EMAIL') ?: $smtpUser)));
$fromName   = clean_header_value((string)($mailConfig['from_name'] ?? 'MoMedia PLC Website'));

if ($fromEmail === '' || !filter_var($fromEmail, FILTER_VALIDATE_EMAIL)) {
    $hostDomain = preg_replace('/^www\./i', '', preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? 'momedia.local'));
    $fromEmail = 'noreply@' . ($hostDomain ?: 'momedia.local');
}

/**
 * Lightweight authenticated SMTP sender (supports SSL/465 and STARTTLS/587).
 */
function send_via_smtp(
    string $host,
    int $port,
    string $secure,
    string $user,
    string $pass,
    string $fromEmail,
    string $fromName,
    string $toEmail,
    string $replyToEmail,
    string $replyToName,
    string $subject,
    string $body
): bool {
    $transport = ($secure === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port;
    $errno = 0;
    $errstr = '';
    $socket = @stream_socket_client($transport, $errno, $errstr, 12, STREAM_CLIENT_CONNECT);
    if (!$socket) {
        return false;
    }
    stream_set_timeout($socket, 12);

    $read = static function () use ($socket): string {
        $data = '';
        while (($line = fgets($socket, 515)) !== false) {
            $data .= $line;
            if (strlen($line) < 4 || $line[3] === ' ') {
                break;
            }
        }
        return $data;
    };

    $expect = static function (string $code) use ($read): bool {
        return strpos($read(), $code) === 0;
    };

    $write = static function (string $cmd) use ($socket): void {
        fwrite($socket, $cmd . "\r\n");
    };

    if (!$expect('220')) {
        fclose($socket);
        return false;
    }

    $ehloHost = preg_replace('/[^a-zA-Z0-9.-]/', '', $_SERVER['HTTP_HOST'] ?? 'localhost') ?: 'localhost';
    $write("EHLO {$ehloHost}");
    if (!$expect('250')) {
        fclose($socket);
        return false;
    }

    if ($secure === 'tls') {
        $write('STARTTLS');
        if (!$expect('220') || !@stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
            fclose($socket);
            return false;
        }
        $write("EHLO {$ehloHost}");
        if (!$expect('250')) {
            fclose($socket);
            return false;
        }
    }

    $write('AUTH LOGIN');
    if (!$expect('334')) {
        fclose($socket);
        return false;
    }
    $write(base64_encode($user));
    if (!$expect('334')) {
        fclose($socket);
        return false;
    }
    $write(base64_encode($pass));
    if (!$expect('235')) {
        fclose($socket);
        return false;
    }

    $write("MAIL FROM:<{$fromEmail}>");
    if (!$expect('250')) {
        fclose($socket);
        return false;
    }
    $write("RCPT TO:<{$toEmail}>");
    if (!$expect('250') && !$expect('251')) {
        fclose($socket);
        return false;
    }
    $write('DATA');
    if (!$expect('354')) {
        fclose($socket);
        return false;
    }

    $encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $safeFromName = str_replace('"', '', $fromName);
    $safeReplyName = str_replace('"', '', $replyToName);

    $headers = [
        'Date: ' . date('r'),
        "From: \"{$safeFromName}\" <{$fromEmail}>",
        "To: \"" . RECIPIENT_NAME . "\" <{$toEmail}>",
        "Reply-To: \"{$safeReplyName}\" <{$replyToEmail}>",
        "Subject: {$encodedSubject}",
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
    ];

    // Dot-stuff body lines per RFC 5321
    $safeBody = preg_replace('/^\./m', '..', str_replace(["\r\n", "\r"], "\n", $body));
    $safeBody = str_replace("\n", "\r\n", (string)$safeBody);

    fwrite($socket, implode("\r\n", $headers) . "\r\n\r\n" . $safeBody . "\r\n.\r\n");
    $sent = $expect('250');
    $write('QUIT');
    fclose($socket);
    return $sent;
}

$delivered = false;
$deliveryErrorCode = '';

if ($smtpHost !== '' && $smtpUser !== '' && $smtpPass !== '') {
    $delivered = send_via_smtp(
        $smtpHost,
        $smtpPort,
        $smtpSecure,
        $smtpUser,
        $smtpPass,
        $fromEmail,
        $fromName,
        RECIPIENT_EMAIL,
        $email,
        $name,
        $subject,
        $bodyText
    );
    if (!$delivered) {
        $deliveryErrorCode = 'SMTP_DELIVERY_FAILED';
    }
} else {
    $encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $safeFromName = str_replace('"', '', $fromName);
    $safeReplyName = str_replace('"', '', $name);
    $headers = implode("\r\n", [
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        "From: \"{$safeFromName}\" <{$fromEmail}>",
        "Reply-To: \"{$safeReplyName}\" <{$email}>",
        'X-Mailer: PHP/' . PHP_VERSION,
    ]);
    $envelopeParam = filter_var($fromEmail, FILTER_VALIDATE_EMAIL) ? "-f{$fromEmail}" : '';
    $delivered = $envelopeParam !== ''
        ? @mail(RECIPIENT_EMAIL, $encodedSubject, $bodyText, $headers, $envelopeParam)
        : @mail(RECIPIENT_EMAIL, $encodedSubject, $bodyText, $headers);
    if (!$delivered) {
        $deliveryErrorCode = 'MAIL_DELIVERY_FAILED';
    }
}

if (!$delivered) {
    respond(500, [
        'ok'         => false,
        'error_code' => $deliveryErrorCode,
        'error'      => 'We could not deliver your inquiry right now. Please configure cPanel SMTP in config/mail.php or contact us directly at +251 905 199 951.'
    ]);
}

respond(200, [
    'ok'      => true,
    'message' => 'Your advertising inquiry has been sent to MoMedia PLC. Our team will respond shortly.'
]);
