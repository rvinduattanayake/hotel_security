<?php
/*
 * Entry point.
 * The React app (built into app/) is the main UI. If it hasn't been built yet,
 * fall back to the legacy PHP pages so the system keeps working.
 */

if (is_file(__DIR__ . "/app/index.html")) {
    header("Location: app/");
    exit();
}

session_start();

if (!isset($_SESSION['user_id'])) {
    header("Location: auth/login.php");
    exit();
}

if ($_SESSION['role'] === 'admin') {
    header("Location: admin/dashboard.php");
    exit();
}

if ($_SESSION['role'] === 'receptionist') {
    header("Location: receptionist/dashboard.php");
    exit();
}

?>
