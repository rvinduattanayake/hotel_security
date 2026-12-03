<?php
/*
 * API bootstrap — plain PHP, no framework (PHP 8.0+).
 * Every endpoint file requires this first.
 *
 * Conventions
 *   - Requests and responses are JSON.
 *   - Success: { "data": ... }   Error: { "error": "message", "fields": {...}? }
 *   - State-changing requests (POST/PUT/DELETE) must send the session's CSRF
 *     token in an "X-CSRF-Token" header (login is the only exception).
 */

declare(strict_types=1);

require_once __DIR__ . "/../includes/crypto.php";

hs_config(); // loads config and sets the hotel's time zone

// ---------- Error handling: never leak PHP errors as HTML ----------

ini_set("display_errors", "0");

set_exception_handler(function (Throwable $e) {
    error_log("[hotel_security api] " . $e);

    // Most likely cause of a missing column/table: tools/migrate.php hasn't been run.
    if ($e instanceof PDOException && preg_match('/created_at|audit_log/i', $e->getMessage())) {
        json_error("The database needs upgrading. Run: C:\\xampp\\php\\php.exe tools\\migrate.php", 500);
    }

    json_error("Something went wrong on the server.", 500);
});

set_error_handler(function (int $severity, string $message, string $file, int $line) {
    throw new ErrorException($message, 0, $severity, $file, $line);
});

// ---------- Security headers ----------

header("Content-Type: application/json; charset=utf-8");
header("X-Content-Type-Options: nosniff");
header("X-Frame-Options: DENY");
header("Referrer-Policy: same-origin");
header("Cache-Control: no-store");

// ---------- Session ----------

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        "lifetime" => 0,
        "path"     => "/",
        "httponly" => true,
        "samesite" => "Strict",
        "secure"   => !empty($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off",
    ]);
    session_start();
}

// ---------- JSON helpers ----------

function json_response($data, int $status = 200): void
{
    http_response_code($status);
    echo json_encode(["data" => $data], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function json_error(string $message, int $status, array $fields = []): void
{
    http_response_code($status);

    $body = ["error" => $message];
    if ($fields) {
        $body["fields"] = $fields;
    }

    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function request_method(): string
{
    return $_SERVER["REQUEST_METHOD"] ?? "GET";
}

/** Decoded JSON body (object), or a 400/415 error. */
function json_body(): array
{
    $type = $_SERVER["CONTENT_TYPE"] ?? "";

    if (stripos($type, "application/json") !== 0) {
        json_error("Expected a JSON request body.", 415);
    }

    $data = json_decode(file_get_contents("php://input") ?: "", true);

    if (!is_array($data)) {
        json_error("Malformed JSON.", 400);
    }

    return $data;
}

function method_not_allowed(array $allowed): void
{
    header("Allow: " . implode(", ", $allowed));
    json_error("Method not allowed.", 405);
}

// ---------- Database (PDO) ----------

function db(): PDO
{
    static $pdo = null;

    if ($pdo === null) {
        $cfg = hs_config()["db"];

        try {
            $pdo = new PDO($cfg["dsn"], $cfg["username"], $cfg["password"], [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ]);

            // Keep MySQL's CURRENT_TIMESTAMP in the same zone as PHP's date().
            if ($pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === "mysql") {
                $pdo->exec("SET time_zone = '" . date("P") . "'");
            }
        } catch (PDOException $e) {
            error_log("[hotel_security api] DB connection failed: " . $e->getMessage());
            json_error("Database is unavailable.", 503);
        }
    }

    return $pdo;
}

// ---------- Auth & roles ----------

function current_user(): ?array
{
    if (!isset($_SESSION["user_id"])) {
        return null;
    }

    return [
        "id"       => (int) $_SESSION["user_id"],
        "username" => $_SESSION["username"],
        "role"     => $_SESSION["role"],
    ];
}

function require_user(): array
{
    $user = current_user();

    if ($user === null) {
        if (!empty($GLOBALS["hs_session_expired"])) {
            json_error("You were signed out after a period of inactivity. Please sign in again.", 401);
        }
        json_error("Please sign in.", 401);
    }

    return $user;
}

function require_role(string ...$roles): array
{
    $user = require_user();

    if (!in_array($user["role"], $roles, true)) {
        json_error("You don't have permission to do that.", 403);
    }

    return $user;
}

// ---------- CSRF ----------

function csrf_token(): string
{
    if (empty($_SESSION["csrf"])) {
        $_SESSION["csrf"] = bin2hex(random_bytes(32));
    }

    return $_SESSION["csrf"];
}

function require_csrf(): void
{
    $sent = $_SERVER["HTTP_X_CSRF_TOKEN"] ?? "";

    if (empty($_SESSION["csrf"]) || !hash_equals($_SESSION["csrf"], $sent)) {
        json_error("Your session expired. Please refresh and try again.", 419);
    }
}

// ---------- Audit log ----------

/**
 * Records a security-relevant event. Returns false if it couldn't be written
 * (callers that must not proceed without a record — e.g. phone reveals — check this).
 */
function audit(string $action, ?int $customerId = null, ?string $details = null, ?array $user = null): bool
{
    $user = $user ?? current_user();

    try {
        $stmt = db()->prepare(
            "INSERT INTO audit_log (user_id, username, action, customer_id, details, ip, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)"
        );
        $stmt->execute([
            $user["id"] ?? null,
            $user["username"] ?? null,
            $action,
            $customerId,
            $details !== null ? mb_substr($details, 0, 255) : null,
            $_SERVER["REMOTE_ADDR"] ?? null,
            date("Y-m-d H:i:s"),
        ]);
        return true;
    } catch (PDOException $e) {
        error_log("[hotel_security api] audit failed: " . $e->getMessage());
        return false;
    }
}

// ---------- Login throttling (file-based, per IP + username) ----------

function throttle_file(string $username): string
{
    $ip = $_SERVER["REMOTE_ADDR"] ?? "cli";
    return __DIR__ . "/../storage/throttle/" . hash("sha256", $ip . "|" . strtolower($username)) . ".json";
}

/** Returns seconds until the user may retry, or 0 if allowed. */
function throttle_retry_after(string $username): int
{
    $cfg  = hs_config()["throttle"];
    $file = throttle_file($username);

    if (!is_file($file)) {
        return 0;
    }

    $attempts = json_decode((string) file_get_contents($file), true) ?: [];
    $cutoff   = time() - $cfg["window_secs"];
    $attempts = array_values(array_filter($attempts, fn ($t) => $t > $cutoff));

    if (count($attempts) < $cfg["max_attempts"]) {
        return 0;
    }

    return max(1, $attempts[0] + $cfg["window_secs"] - time());
}

function throttle_hit(string $username): void
{
    $cfg  = hs_config()["throttle"];
    $file = throttle_file($username);

    $attempts = is_file($file) ? (json_decode((string) file_get_contents($file), true) ?: []) : [];
    $cutoff   = time() - $cfg["window_secs"];
    $attempts = array_values(array_filter($attempts, fn ($t) => $t > $cutoff));
    $attempts[] = time();

    file_put_contents($file, json_encode($attempts), LOCK_EX);
}

function throttle_clear(string $username): void
{
    $file = throttle_file($username);

    if (is_file($file)) {
        unlink($file);
    }
}

// ---------- Idle session timeout (runs on every API request) ----------
//
// A signed-in session that has seen no request for `session_idle_minutes` is
// ended and recorded as auth.timeout. Every request counts as activity; the
// front end also pings while the user is active (see POST auth.php?action=ping).

function session_idle_seconds(): int
{
    return max(1, hs_config()["session_idle_minutes"]) * 60;
}

if (isset($_SESSION["user_id"])) {
    $lastActivity = $_SESSION["last_activity"] ?? time();

    if (time() - $lastActivity > session_idle_seconds()) {
        audit("auth.timeout", null, null, current_user());
        $_SESSION = [];
        session_regenerate_id(true);
        $GLOBALS["hs_session_expired"] = true;
    } else {
        $_SESSION["last_activity"] = time();
    }
}
