<?php
/*
 * Phone-number encryption, shared by the API and the legacy pages.
 *
 * New format ("v2"): AES-256-GCM with a random 12-byte nonce per value.
 *   stored = "v2:" . base64(nonce | tag | ciphertext)
 * Identical phone numbers produce different ciphertexts, and tampering is detected.
 *
 * Legacy format (pre-Phase 2): AES-256-CBC with a static key and an IV derived
 * from the key. Still readable so existing rows keep working; values are
 * re-encrypted as v2 on the next save, or in bulk by tools/migrate_encryption.php.
 */

function hs_config(): array
{
    static $config = null;

    if ($config === null) {
        $config = require __DIR__ . "/../config/config.php";
        date_default_timezone_set($config["timezone"]);
    }

    return $config;
}

function encrypt_phone(string $plain): string
{
    $key   = hs_config()["encryption_key"];
    $nonce = random_bytes(12);
    $tag   = "";

    $cipher = openssl_encrypt($plain, "aes-256-gcm", $key, OPENSSL_RAW_DATA, $nonce, $tag, "", 16);

    if ($cipher === false) {
        throw new RuntimeException("Encryption failed");
    }

    return "v2:" . base64_encode($nonce . $tag . $cipher);
}

/** Returns the plaintext, or null if the value can't be decrypted. */
function decrypt_phone(?string $stored): ?string
{
    if ($stored === null || $stored === "") {
        return null;
    }

    $config = hs_config();

    if (str_starts_with($stored, "v2:")) {
        $raw = base64_decode(substr($stored, 3), true);

        if ($raw === false || strlen($raw) < 28) {
            return null;
        }

        $plain = openssl_decrypt(
            substr($raw, 28),
            "aes-256-gcm",
            $config["encryption_key"],
            OPENSSL_RAW_DATA,
            substr($raw, 0, 12),
            substr($raw, 12, 16)
        );

        return $plain === false ? null : $plain;
    }

    // Legacy CBC value
    $legacyKey = $config["legacy_key"];

    $plain = openssl_decrypt(
        $stored,
        "AES-256-CBC",
        $legacyKey,
        0,
        substr(hash("sha256", $legacyKey), 0, 16)
    );

    return $plain === false ? null : $plain;
}

/** "+94 77 123 4567" → "•••• •••• 4567" (only the last 4 digits survive). Used for receptionists. */
function mask_phone(?string $phone): ?string
{
    if ($phone === null) {
        return null;
    }

    $digits = preg_replace('/\D/', '', $phone);

    return "•••• •••• " . substr($digits, -4);
}

function is_legacy_ciphertext(?string $stored): bool
{
    return $stored !== null && $stored !== "" && !str_starts_with($stored, "v2:");
}
