<?php
/*
 * /api/customers.php
 *   GET                       → list customers          (admin, receptionist*)
 *   GET    ?id=N              → one customer            (admin)
 *   POST                      → create                  (admin, CSRF)
 *   POST   ?id=N&action=reveal→ full phone number       (admin, receptionist; CSRF; audited)
 *   PUT    ?id=N              → update                  (admin, CSRF)
 *   DELETE ?id=N              → delete                  (admin, CSRF)
 *
 * * Receptionists receive masked phone numbers ("•••• •••• 4567"). The full number
 *   is only sent through the audited "reveal" action — never in the list.
 */

require __DIR__ . "/bootstrap.php";

/** Shape a DB row for the client, decrypting (and for receptionists, masking) the phone. */
function present_customer(array $row, array $user): array
{
    $phone  = decrypt_phone($row["phone_encrypted"]);
    $masked = $user["role"] !== "admin";

    return [
        "id"           => (int) $row["id"],
        "full_name"    => $row["full_name"],
        "email"        => $row["email"],
        "phone"        => $masked ? mask_phone($phone) : $phone,
        "phone_masked" => $masked,
        "room_number"  => $row["room_number"],
        "created_at"   => $row["created_at"] ?? null,
    ];
}

/** Validates input; returns clean values or sends a 422 with per-field messages. */
function validate_customer(array $in): array
{
    $clean = [
        "full_name"   => trim((string) ($in["full_name"] ?? "")),
        "email"       => trim((string) ($in["email"] ?? "")),
        "phone"       => trim((string) ($in["phone"] ?? "")),
        "room_number" => trim((string) ($in["room_number"] ?? "")),
    ];

    $errors = [];

    if ($clean["full_name"] === "" || mb_strlen($clean["full_name"]) > 120) {
        $errors["full_name"] = "Enter a name (up to 120 characters).";
    }

    if (!filter_var($clean["email"], FILTER_VALIDATE_EMAIL) || strlen($clean["email"]) > 190) {
        $errors["email"] = "Enter a valid email address.";
    }

    if (!preg_match('/^\+?[0-9 ()\-]{6,20}$/', $clean["phone"])) {
        $errors["phone"] = "Enter a valid phone number (digits, spaces, + - ( )).";
    }

    if (!preg_match('/^[A-Za-z0-9\-]{1,10}$/', $clean["room_number"])) {
        $errors["room_number"] = "Up to 10 letters, digits or -.";
    }

    if ($errors) {
        json_error("Please fix the highlighted fields.", 422, $errors);
    }

    return $clean;
}

function find_customer(int $id): array
{
    $stmt = db()->prepare("SELECT * FROM customers WHERE id = ?");
    $stmt->execute([$id]);
    $row = $stmt->fetch();

    if (!$row) {
        json_error("Customer not found.", 404);
    }

    return $row;
}

$id     = isset($_GET["id"]) ? (int) $_GET["id"] : null;
$action = $_GET["action"] ?? null;

switch (request_method()) {

    case "GET":
        if ($id !== null) {
            $user = require_role("admin");
            json_response(present_customer(find_customer($id), $user));
        }

        $user = require_role("admin", "receptionist");

        $rows = db()->query("SELECT * FROM customers ORDER BY id DESC")->fetchAll();
        json_response(array_map(fn ($row) => present_customer($row, $user), $rows));

    case "POST":
        // --- Reveal a full phone number (audited) ---
        if ($action === "reveal") {
            $user = require_role("admin", "receptionist");
            require_csrf();

            if ($id === null) {
                json_error("Missing customer id.", 400);
            }

            $row = find_customer($id);

            // No audit record → no reveal.
            if (!audit("phone.reveal", $id, $row["full_name"], $user)) {
                json_error("Couldn't record this access, so the number wasn't revealed.", 503);
            }

            json_response(["id" => $id, "phone" => decrypt_phone($row["phone_encrypted"])]);
        }

        // --- Create ---
        $user = require_role("admin");
        require_csrf();

        $c = validate_customer(json_body());

        $stmt = db()->prepare(
            "INSERT INTO customers (full_name, email, phone_encrypted, room_number, created_at) VALUES (?, ?, ?, ?, ?)"
        );
        $stmt->execute([$c["full_name"], $c["email"], encrypt_phone($c["phone"]), $c["room_number"], date("Y-m-d H:i:s")]);

        $newId = (int) db()->lastInsertId();
        audit("customer.create", $newId, $c["full_name"], $user);

        json_response(present_customer(find_customer($newId), $user), 201);

    case "PUT":
        $user = require_role("admin");
        require_csrf();

        if ($id === null) {
            json_error("Missing customer id.", 400);
        }

        find_customer($id); // 404 if missing
        $c = validate_customer(json_body());

        $stmt = db()->prepare(
            "UPDATE customers SET full_name = ?, email = ?, phone_encrypted = ?, room_number = ? WHERE id = ?"
        );
        $stmt->execute([$c["full_name"], $c["email"], encrypt_phone($c["phone"]), $c["room_number"], $id]);

        audit("customer.update", $id, $c["full_name"], $user);

        json_response(present_customer(find_customer($id), $user));

    case "DELETE":
        $user = require_role("admin");
        require_csrf();

        if ($id === null) {
            json_error("Missing customer id.", 400);
        }

        $row = find_customer($id);

        $stmt = db()->prepare("DELETE FROM customers WHERE id = ?");
        $stmt->execute([$id]);

        audit("customer.delete", $id, $row["full_name"], $user);

        json_response(["deleted" => $id]);

    default:
        method_not_allowed(["GET", "POST", "PUT", "DELETE"]);
}
