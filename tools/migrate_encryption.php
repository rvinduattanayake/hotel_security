<?php
/*
 * Re-encrypts every legacy (static-IV AES-CBC) phone number as v2 (AES-256-GCM,
 * random nonce). Idempotent: rows already in v2 are skipped.
 *
 *   C:\xampp\php\php.exe tools/migrate_encryption.php            (dry run)
 *   C:\xampp\php\php.exe tools/migrate_encryption.php --apply    (write changes)
 *
 * Back up the database first (e.g. export from phpMyAdmin).
 */

if (PHP_SAPI !== "cli") {
    http_response_code(404);
    exit;
}

require __DIR__ . "/../includes/crypto.php";

$apply = in_array("--apply", $argv, true);
$cfg   = hs_config()["db"];

$pdo = new PDO($cfg["dsn"], $cfg["username"], $cfg["password"], [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);

// v2 values are longer than legacy ones — make sure the column can hold them.
if ($pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === "mysql") {
    $col = $pdo->query(
        "SELECT CHARACTER_MAXIMUM_LENGTH AS len, DATA_TYPE AS type, IS_NULLABLE AS nullable
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'customers' AND COLUMN_NAME = 'phone_encrypted'"
    )->fetch();

    if ($col && in_array($col["type"], ["varchar", "char"], true) && (int) $col["len"] < 255) {
        echo "phone_encrypted is {$col["type"]}({$col["len"]}) — needs widening to VARCHAR(255).\n";

        if ($apply) {
            $null = $col["nullable"] === "YES" ? "NULL" : "NOT NULL";
            $pdo->exec("ALTER TABLE customers MODIFY phone_encrypted VARCHAR(255) $null");
            echo "  → widened.\n";
        }
    }
}

$rows    = $pdo->query("SELECT id, phone_encrypted FROM customers")->fetchAll();
$update  = $pdo->prepare("UPDATE customers SET phone_encrypted = ? WHERE id = ?");
$done    = 0;
$skipped = 0;
$failed  = [];

foreach ($rows as $row) {
    if (!is_legacy_ciphertext($row["phone_encrypted"])) {
        $skipped++;
        continue;
    }

    $plain = decrypt_phone($row["phone_encrypted"]);

    if ($plain === null) {
        $failed[] = $row["id"];
        continue;
    }

    if ($apply) {
        $update->execute([encrypt_phone($plain), $row["id"]]);
    }

    $done++;
}

$verb = $apply ? "Re-encrypted" : "Would re-encrypt";
echo "$verb $done row(s); $skipped already v2.\n";

if ($failed) {
    echo "Could not decrypt row id(s): " . implode(", ", $failed) . " — left unchanged.\n";
}

if (!$apply && $done > 0) {
    echo "Dry run only. Re-run with --apply to write changes.\n";
}
