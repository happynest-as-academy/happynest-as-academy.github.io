<?php
/**
 * HappyNest After School Academy - Enquiry Mail Handler
 * ------------------------------------------------------
 * Receives enquiry/contact submissions via POST and emails them to:
 * sureshbabu.sokkamohan@gmail.com
 *
 * Requirements:
 * - PHP 7.4+ recommended.
 * - Your web host must allow PHP's mail() function.
 * - For production-grade SMTP delivery, see README-PHP-FORMS.md.
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=UTF-8');
header('X-Content-Type-Options: nosniff');

/* ----------------------------- Configuration ----------------------------- */

const RECIPIENT_EMAIL = 'sureshbabu.sokkamohan@gmail.com';
const ACADEMY_NAME    = 'HappyNest After School Academy';

/* ------------------------------ HTTP checks ------------------------------ */

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'message' => 'Only POST requests are accepted.'
    ]);
    exit;
}

/* ----------------------------- Helper methods ---------------------------- */

/**
 * Read and trim a POST value safely.
 */
function post_value(string $key): string {
    $value = $_POST[$key] ?? '';
    return is_string($value) ? trim($value) : '';
}

/**
 * Remove CR/LF characters to prevent email-header injection.
 */
function clean_header_value(string $value): string {
    return trim(str_replace(["\r", "\n"], '', $value));
}

/**
 * Convert user input to safe plain text for the email body.
 */
function clean_text(string $value, int $maxLength = 2000): string {
    $value = trim(strip_tags($value));
    if (function_exists('mb_substr')) {
        return mb_substr($value, 0, $maxLength);
    }
    return substr($value, 0, $maxLength);
}

/**
 * Return a JSON error and stop execution.
 */
function fail(string $message, int $status = 422): void {
    http_response_code($status);
    echo json_encode(['success' => false, 'message' => $message]);
    exit;
}

/* ----------------------------- Spam protection --------------------------- */

/*
 * Honeypot field:
 * Real users never see/fill this field. Simple bots often do.
 * Silently accept the request without sending mail so bots get no feedback.
 */
if (post_value('website') !== '') {
    echo json_encode(['success' => true, 'message' => 'Thank you.']);
    exit;
}

/*
 * Optional client timestamp check. This blocks forms submitted unrealistically
 * fast while remaining tolerant if the field is absent.
 */
$formStarted = (int) post_value('form_started');
if ($formStarted > 0 && (time() - $formStarted) < 2) {
    fail('Please wait a moment and submit the form again.', 429);
}

/* ------------------------------ Form fields ------------------------------ */

$name        = clean_text(post_value('name'), 120);
$email       = clean_header_value(post_value('email'));
$phone       = clean_text(post_value('phone'), 40);
$grade       = clean_text(post_value('grade'), 80);
$course      = clean_text(post_value('course'), 120);
$message     = clean_text(post_value('message'), 2500);
$requestType = clean_text(post_value('request_type'), 120);
$sourcePage  = clean_text(post_value('source_page'), 200);

/* ------------------------------ Validation ------------------------------- */

if ($name === '') {
    fail('Please enter the parent or learner name.');
}

if ($phone === '') {
    fail('Please enter a phone number.');
}

/* Allow common international phone formatting but reject unrelated content. */
if (!preg_match('/^[0-9+\-\s()]{7,25}$/', $phone)) {
    fail('Please enter a valid phone number.');
}

if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    fail('Please enter a valid email address.');
}

if ($requestType === '') {
    $requestType = 'General Enquiry';
}

/* --------------------------- Build email content ------------------------- */

$subject = sprintf(
    '[HappyNest Website] %s - %s',
    clean_header_value($requestType),
    clean_header_value($name)
);

/*
 * Use an address on the website's own domain as From.
 * This is safer for SPF/DMARC than using the visitor's email as From.
 */
$host = $_SERVER['HTTP_HOST'] ?? 'localhost';
$host = preg_replace('/:\d+$/', '', $host);
$host = preg_replace('/^www\./i', '', $host);
$host = preg_replace('/[^a-z0-9.-]/i', '', $host);

$fromEmail = 'no-reply@' . ($host !== '' ? $host : 'localhost');

$lines = [
    'New website enquiry received',
    '========================================',
    '',
    'Request Type : ' . $requestType,
    'Name         : ' . $name,
    'Phone        : ' . $phone,
    'Email        : ' . ($email !== '' ? $email : 'Not provided'),
    'Learner Grade: ' . ($grade !== '' ? $grade : 'Not provided'),
    'Course       : ' . ($course !== '' ? $course : 'Not provided'),
    '',
    'Message',
    '----------------------------------------',
    $message !== '' ? $message : 'No additional message provided.',
    '',
    'Submission Details',
    '----------------------------------------',
    'Source Page  : ' . ($sourcePage !== '' ? $sourcePage : 'Website'),
    'Submitted At : ' . date('Y-m-d H:i:s T'),
    'IP Address   : ' . ($_SERVER['REMOTE_ADDR'] ?? 'Unknown'),
];

$body = implode(PHP_EOL, $lines);

$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'From: ' . ACADEMY_NAME . ' Website <' . $fromEmail . '>',
];

if ($email !== '') {
    $headers[] = 'Reply-To: ' . $name . ' <' . $email . '>';
}

/* ------------------------------- Send mail ------------------------------- */

$sent = @mail(
    RECIPIENT_EMAIL,
    $subject,
    $body,
    implode("\r\n", $headers)
);

if (!$sent) {
    /*
     * Do not expose server internals to the browser.
     * The most common cause is mail() not being configured by the web host.
     */
    fail(
        'Your enquiry could not be emailed from this server. Please call or WhatsApp HappyNest, or configure SMTP as described in README-PHP-FORMS.md.',
        500
    );
}

echo json_encode([
    'success' => true,
    'message' => 'Thank you! Your enquiry has been sent to HappyNest.'
]);
