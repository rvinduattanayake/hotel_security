<?php

require_once __DIR__ . "/crypto.php"; // hs_config()

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

function requireLogin()
{
    if (!isset($_SESSION['user_id'])) {
        header("Location: ../auth/login.php");
        exit();
    }

    // Same idle limit as the API (config: session_idle_minutes).
    $idle = max(1, hs_config()["session_idle_minutes"]) * 60;

    if (isset($_SESSION['last_activity']) && time() - $_SESSION['last_activity'] > $idle) {
        $_SESSION = [];
        session_destroy();
        header("Location: ../auth/login.php");
        exit();
    }

    $_SESSION['last_activity'] = time();
}

function requireRole($role)
{
    requireLogin();

    if ($_SESSION['role'] !== $role) {
        header("Location: ../index.php");
        exit();
    }
}

?>
