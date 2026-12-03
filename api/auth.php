<?php
/*
 * /api/auth.php
 *   GET                 → current user (or null), CSRF token and session info
 *   POST                → sign in   { username, password }
 *   POST ?action=ping   → keep the session alive while the user is active (CSRF)
 *   DELETE              → sign out  (CSRF)
 */

require __DIR__ . "/bootstrap.php";

/** Session details the UI shows: idle limit, previous sign-in, failed attempts since. */
function session_info(): ?array
{
    if (current_user() === null) {
        return null;
    }

    return [
        "idle_timeout"    => session_idle_seconds(),
        "signed_in_at"    => $_SESSION["signed_in_at"] ?? null,
        "previous_login"  => $_SESSION["previous_login"] ?? null,
        "failed_attempts" => $_SESSION["failed_since_last_login"] ?? 0,
    ];
}

function auth_state(): array
{
    return [
        "user"    => current_user(),
        "csrf"    => csrf_token(),
        "session" => session_info(),
    ];
}

/**
 * Looks up the user's previous sign-in and how many failed attempts were made
 * on their username since then — shown as a security notice after sign-in.
 */
function login_history(array $user): array
{
    try {
        $stmt = db()->prepare(
            "SELECT created_at, ip FROM audit_log
             WHERE user_id = ? AND action = 'auth.login'
             ORDER BY id DESC LIMIT 1"
        );
        $stmt->execute([$user["id"]]);
        $previous = $stmt->fetch() ?: null;

        $since = $previous["created_at"] ?? date("Y-m-d H:i:s", strtotime("-30 days"));
        $stmt = db()->prepare(
            "SELECT COUNT(*) FROM audit_log WHERE action = 'auth.failed' AND username = ? AND created_at > ?"
        );
        $stmt->execute([$user["username"], $since]);

        return [
            $previous ? ["at" => $previous["created_at"], "ip" => $previous["ip"]] : null,
            (int) $stmt->fetchColumn(),
        ];
    } catch (PDOException $e) {
        return [null, 0]; // audit_log not migrated yet — not fatal for sign-in
    }
}

switch (request_method()) {

    case "GET":
        json_response(auth_state());

    case "POST":
        if (($_GET["action"] ?? null) === "ping") {
            require_user();
            require_csrf();
            json_response(["idle_timeout" => session_idle_seconds()]);
        }

        $body     = json_body();
        $username = trim((string) ($body["username"] ?? ""));
        $password = (string) ($body["password"] ?? "");

        if ($username === "" || $password === "") {
            json_error("Enter your username and password.", 422);
        }

        $retry = throttle_retry_after($username);

        if ($retry > 0) {
            header("Retry-After: " . $retry);
            json_error("Too many failed attempts. Try again in " . ceil($retry / 60) . " minute(s).", 429);
        }

        $stmt = db()->prepare("SELECT id, username, password, role FROM users WHERE username = ?");
        $stmt->execute([$username]);
        $user = $stmt->fetch();

        // Same message for unknown user and wrong password (no username enumeration).
        if (!$user || !password_verify($password, $user["password"])) {
            throttle_hit($username);
            audit("auth.failed", null, null, ["id" => null, "username" => mb_substr($username, 0, 60)]);
            json_error("Invalid username or password.", 401);
        }

        throttle_clear($username);
        session_regenerate_id(true);

        $_SESSION["user_id"]  = (int) $user["id"];
        $_SESSION["username"] = $user["username"];
        $_SESSION["role"]     = $user["role"];
        unset($_SESSION["csrf"]); // fresh token for the new session

        [$previous, $failed] = login_history(current_user());
        $_SESSION["previous_login"]          = $previous;
        $_SESSION["failed_since_last_login"] = $failed;
        $_SESSION["signed_in_at"]            = date("Y-m-d H:i:s");
        $_SESSION["last_activity"]           = time();

        audit("auth.login");

        json_response(auth_state());

    case "DELETE":
        require_csrf();

        audit("auth.logout", null, ($_GET["reason"] ?? null) === "idle" ? "idle" : null);

        $_SESSION = [];
        session_destroy();

        json_response(["user" => null]);

    default:
        method_not_allowed(["GET", "POST", "DELETE"]);
}
