<?php
/*
 * Shared page header.
 *
 * Set these before including (all optional):
 *   $pageTitle  - text for the browser tab
 *   $bodyClass  - class on <body> (e.g. "login-page")
 *   $navMode    - "app"  : logo + user + theme toggle + logout (default)
 *                 "back" : logo + theme toggle + "Dashboard" link
 *                 "none" : no navbar; floating theme toggle (login page)
 *
 * All pages live one folder deep, so assets are referenced with "../".
 */

require_once __DIR__ . "/icons.php";

$pageTitle = $pageTitle ?? "Walawwa Rockside";
$bodyClass = $bodyClass ?? "";
$navMode   = $navMode ?? "app";

$themeToggle = function (string $extraClass = "") {
    return '<button type="button" class="theme-toggle ' . $extraClass . '" data-theme-toggle '
        . 'aria-label="Toggle dark mode" title="Toggle dark mode">'
        . icon("moon", "icon icon-moon") . icon("sun", "icon icon-sun")
        . '</button>';
};

?>
<!DOCTYPE html>
<html lang="en">

<head>

    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light dark">

    <title><?php echo htmlspecialchars($pageTitle); ?> · Walawwa Rockside</title>

    <!-- Apply saved theme before first paint to avoid a flash -->
    <script>
        (function () {
            try {
                var t = localStorage.getItem("theme");
                if (t === "light" || t === "dark") {
                    document.documentElement.setAttribute("data-theme", t);
                }
            } catch (e) {}
        })();
    </script>

    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">

    <link rel="stylesheet" href="../style.css">

</head>

<body class="<?php echo htmlspecialchars($bodyClass); ?>">

<?php if ($navMode === "none"): ?>

    <?php echo $themeToggle("floating"); ?>

<?php else: ?>

<nav>

    <a href="../index.php" class="logo">
        <?php echo icon("shield-check", "icon icon-lg"); ?>
        Walawwa <span>Rockside</span>
    </a>

    <div class="nav-right">

        <?php if ($navMode === "back"): ?>

            <?php echo $themeToggle(); ?>

            <a href="../admin/dashboard.php" class="nav-link">
                <?php echo icon("arrow-left", "icon icon-sm"); ?>
                <span class="label-text">Dashboard</span>
            </a>

        <?php else: ?>

            <span class="user-chip">
                <span class="avatar">
                    <?php echo htmlspecialchars(strtoupper(substr($_SESSION["username"] ?? "?", 0, 1))); ?>
                </span>
                <span>
                    <?php echo htmlspecialchars($_SESSION["username"] ?? ""); ?>
                    <small><?php echo htmlspecialchars(ucfirst($_SESSION["role"] ?? "")); ?></small>
                </span>
            </span>

            <?php echo $themeToggle(); ?>

            <a href="../auth/logout.php" class="nav-link logout">
                <?php echo icon("log-out", "icon icon-sm"); ?>
                <span class="label-text">Logout</span>
            </a>

        <?php endif; ?>

    </div>

</nav>

<?php endif; ?>
