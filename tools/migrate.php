<?php
/*
 * Schema upgrades for the new UI. Idempotent — safe to run more than once.
 *
 *   C:\xampp\php\php.exe tools/migrate.php
 *
 * 1. customers.created_at  — when the record was added (dashboard stats & chart).
 *    Existing rows get the time the migration runs (their real date is unknown).
 * 2. audit_log             — who did what, when (logins, changes, phone reveals).
 *
 * Back up the database first.
 */

if (PHP_SAPI !== "cli") {
    http_response_code(404);
    exit;
}

require __DIR__ . "/../includes/crypto.php";

$cfg = hs_config()["db"];
$pdo = new PDO($cfg["dsn"], $cfg["username"], $cfg["password"], [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);

$driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);

if (!in_array($driver, ["mysql", "sqlite"], true)) {
    exit("Unsupported database driver: $driver\n");
}

function column_exists(PDO $pdo, string $driver, string $table, string $column): bool
{
    if ($driver === "sqlite") {
        foreach ($pdo->query("PRAGMA table_info($table)") as $col) {
            if ($col["name"] === $column) {
                return true;
            }
        }
        return false;
    }

    $stmt = $pdo->prepare(
        "SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?"
    );
    $stmt->execute([$table, $column]);
    return (bool) $stmt->fetchColumn();
}

function table_exists(PDO $pdo, string $driver, string $table): bool
{
    if ($driver === "sqlite") {
        $stmt = $pdo->prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?");
    } else {
        $stmt = $pdo->prepare(
            "SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?"
        );
    }
    $stmt->execute([$table]);
    return (bool) $stmt->fetchColumn();
}

// ---- 1. customers.created_at ----

if (column_exists($pdo, $driver, "customers", "created_at")) {
    echo "✓ customers.created_at already exists\n";
} else {
    if ($driver === "mysql") {
        $pdo->exec("ALTER TABLE customers ADD COLUMN created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP");
    } else {
        // SQLite can't add a column with a CURRENT_TIMESTAMP default.
        $pdo->exec("ALTER TABLE customers ADD COLUMN created_at TEXT");
        $pdo->exec("UPDATE customers SET created_at = datetime('now', 'localtime')");
    }
    echo "+ added customers.created_at (existing rows dated now)\n";
}

// ---- 2. audit_log ----

if (table_exists($pdo, $driver, "audit_log")) {
    echo "✓ audit_log already exists\n";
} else {
    if ($driver === "mysql") {
        $pdo->exec(
            "CREATE TABLE audit_log (
                id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                user_id     INT NULL,
                username    VARCHAR(60) NULL,
                action      VARCHAR(40) NOT NULL,
                customer_id INT NULL,
                details     VARCHAR(255) NULL,
                ip          VARCHAR(45) NULL,
                created_at  DATETIME NOT NULL,
                INDEX idx_audit_created (created_at),
                INDEX idx_audit_action (action)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
        );
    } else {
        $pdo->exec(
            "CREATE TABLE audit_log (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id     INTEGER NULL,
                username    TEXT NULL,
                action      TEXT NOT NULL,
                customer_id INTEGER NULL,
                details     TEXT NULL,
                ip          TEXT NULL,
                created_at  TEXT NOT NULL
            )"
        );
    }
    echo "+ created audit_log\n";
}

echo "Done.\n";
