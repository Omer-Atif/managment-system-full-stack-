<?php
// api/config.php — shared by every endpoint file
//
// ---- Deployment ----
// Every setting below can be overridden with an environment variable, so the
// exact same code deploys to production without editing this file — set the
// env vars in your hosting panel / .env-loader / systemd unit instead:
//   APP_DEBUG, APP_ALLOWED_ORIGINS (comma-separated), DB_HOST, DB_PORT,
//   DB_NAME, DB_USER, DB_PASS
// If a variable isn't set, the values below are used as local-XAMPP-dev
// fallbacks — safe for `php -S` / Apache on localhost, NOT safe to leave as
// the real values on a public server.

function envOr(string $name, string $default): string {
    $v = getenv($name);
    return ($v === false || $v === '') ? $default : $v;
}

// Set APP_DEBUG=1 only while actively debugging on a machine only you can
// reach — it echoes real exception messages (DB/driver details, stack info)
// back to the client. Leave it off (the default) everywhere else, especially
// in production, since that detail is exactly what an attacker wants to see.
$DEBUG = envOr('APP_DEBUG', '0') === '1';

// Never display raw PHP errors/warnings to the client (they'd leak file
// paths and, worse, could break the JSON responses every endpoint relies
// on). Still log them server-side so you can see what actually happened.
ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

// Sends a JSON error response, logging the real exception server-side and
// only including it in the response body when $DEBUG is on. Use this instead
// of hand-rolling `['error'=>..., 'detail'=>$e->getMessage()]` in a catch
// block, so production never accidentally echoes internals.
function respondError(string $message, int $code, ?Throwable $e = null): void {
    global $DEBUG;
    if ($e) error_log($message . ': ' . $e->getMessage());
    $body = ['error' => $message];
    if ($DEBUG && $e) $body['detail'] = $e->getMessage();
    respond($body, $code);
}

// Origins allowed to talk to this API with cookies/credentials.
// Local dev origins are always allowed; add your real frontend's origin(s)
// via APP_ALLOWED_ORIGINS=https://app.example.com,https://www.example.com
// (comma-separated, no trailing slash) when you deploy.
$ALLOWED_ORIGINS = [
    'http://127.0.0.1:5500',
    'http://localhost:5500',
    'http://localhost:80',
    'http://127.0.0.1:80',
];
$extraOrigins = array_filter(array_map('trim', explode(',', envOr('APP_ALLOWED_ORIGINS', ''))));
$ALLOWED_ORIGINS = array_values(array_unique(array_merge($ALLOWED_ORIGINS, $extraOrigins)));

// The frontend and this API are different origins in local dev (different
// ports), so the session cookie is "cross-site" from the browser's point of
// view. Without this, PHP leaves SameSite unset, which browsers treat as Lax
// — that only tolerates cross-site cookies for a couple of minutes after
// login before silently dropping them from every request, which is why
// people.php / avatar.php / login.php start returning "Not logged in" a
// little while after a perfectly normal sign-in. SameSite=None fixes that.
// Must be called before session_start() to take effect.
//
// 'secure' must be true whenever SameSite=None (browsers reject the cookie
// otherwise), which means this cookie ONLY works over real HTTPS — except on
// localhost/127.0.0.1, which Chrome/Firefox treat as a secure context either
// way. So: if you're serving this over plain http on a real domain (not
// localhost), logins will silently fail to persist — you need HTTPS in
// production, not just for this cookie but for handling passwords at all.
$host = $_SERVER['HTTP_HOST'] ?? '';
$isLocalHost = (bool)preg_match('/^(localhost|127\.0\.0\.1)(:\d+)?$/', $host);
$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'); // set by most reverse proxies/load balancers
session_set_cookie_params([
    'lifetime' => 0,
    'path'     => '/',
    'domain'   => '',
    'secure'   => $isHttps || $isLocalHost,
    'httponly' => true,
    'samesite' => 'None',
]);

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $ALLOWED_ORIGINS, true)) {
    header("Access-Control-Allow-Origin: $origin");
    header('Access-Control-Allow-Credentials: true');
}

header('Content-Type: application/json');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Browsers send an OPTIONS preflight before real requests — just say OK.
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// ---- database connection settings ----
// Local-dev fallbacks below. In production, set these via environment
// variables instead (DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASS) — don't
// just replace the hardcoded strings here, since that's how dev passwords
// end up committed to a real deploy.
$DB_HOST = envOr('DB_HOST', '127.0.0.1');
$DB_PORT = envOr('DB_PORT', '5432');
$DB_NAME = envOr('DB_NAME', 'iteck');
$DB_USER = envOr('DB_USER', 'iteck_app');
$DB_PASS = envOr('DB_PASS', '12345678'); // change the real one via env var — never leave this default in production

try {
    $pdo = new PDO(
        "pgsql:host=$DB_HOST;port=$DB_PORT;dbname=$DB_NAME",
        $DB_USER,
        $DB_PASS,
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]
    );
} catch (PDOException $e) {
    error_log('DB connection failed: ' . $e->getMessage());
    http_response_code(500);
    $body = ['error' => 'Database connection failed'];
    if ($DEBUG) $body['detail'] = $e->getMessage();
    echo json_encode($body);
    exit;
}

// Reads a JSON request body (used for POST/PUT) into an associative array.
function input(): array {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

// Sends a JSON response and stops execution — every endpoint ends by calling this.
function respond($data, int $code = 200): void {
    http_response_code($code);
    echo json_encode($data);
    exit;
}


// Shared login gate for any endpoint that shouldn't be reachable by an
// anonymous request. Call this AFTER session_start(). Returns the caller's
// user id so it can be used as the real created_by/owner_id/actor instead of
// trusting whatever the client put in the request body (which is spoofable).
function requireLogin(): string {
    if (empty($_SESSION['user_id'])) {
        respond(['error' => 'Not logged in'], 401);
    }
    return $_SESSION['user_id'];
}