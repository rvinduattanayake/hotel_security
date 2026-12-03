<?php

require_once "../includes/auth.php";
requireRole("admin");

require_once "../config/db.php";

require_once "../includes/crypto.php";

if (!isset($_GET["id"])) {
    header("Location: ../admin/dashboard.php");
    exit();
}

$id = intval($_GET["id"]);


// Get existing customer
$stmt = $conn->prepare(
    "SELECT * FROM customers WHERE id = ?"
);

$stmt->bind_param("i", $id);
$stmt->execute();

$result = $stmt->get_result();

if ($result->num_rows !== 1) {
    die("Customer not found.");
}

$customer = $result->fetch_assoc();


// Decrypt phone number
$phone = decrypt_phone($customer["phone_encrypted"]) ?? "";


// Update customer
if ($_SERVER["REQUEST_METHOD"] === "POST") {

    $name = trim($_POST["full_name"]);
    $email = trim($_POST["email"]);
    $phone = trim($_POST["phone"]);
    $room = trim($_POST["room_number"]);


    // Encrypt phone number again
    $encrypted_phone = encrypt_phone($phone);


    $update = $conn->prepare(
        "UPDATE customers
         SET full_name = ?,
             email = ?,
             phone_encrypted = ?,
             room_number = ?
         WHERE id = ?"
    );

    $update->bind_param(
        "ssssi",
        $name,
        $email,
        $encrypted_phone,
        $room,
        $id
    );


    if ($update->execute()) {

        header("Location: ../admin/dashboard.php");
        exit();

    } else {

        $error = "Failed to update customer.";

    }
}

?>

<?php
$pageTitle = "Update Customer";
$navMode   = "back";
require "../includes/header.php";
?>


<div class="form-container">

    <div class="card">

        <span class="eyebrow">Customer #<?php echo $id; ?></span>
        <h1>Update Customer</h1>

        <p>
            Update customer information securely.
        </p>


        <?php if (isset($error)): ?>

            <div class="alert alert-danger" role="alert">
                <?php echo icon("circle-alert"); ?>
                <span><?php echo htmlspecialchars($error); ?></span>
            </div>

        <?php endif; ?>


        <form method="POST">

            <div class="field">
                <label for="full_name">Full Name</label>
                <div class="input-group">
                    <?php echo icon("user"); ?>
                    <input
                        type="text"
                        id="full_name"
                        name="full_name"
                        value="<?php echo htmlspecialchars($customer["full_name"]); ?>"
                        autocomplete="off"
                        required
                    >
                </div>
            </div>

            <div class="field">
                <label for="email">Email</label>
                <div class="input-group">
                    <?php echo icon("mail"); ?>
                    <input
                        type="email"
                        id="email"
                        name="email"
                        value="<?php echo htmlspecialchars($customer["email"]); ?>"
                        autocomplete="off"
                        required
                    >
                </div>
            </div>

            <div class="field">
                <label for="phone">Phone Number</label>
                <div class="input-group">
                    <?php echo icon("phone"); ?>
                    <input
                        type="tel"
                        id="phone"
                        name="phone"
                        value="<?php echo htmlspecialchars($phone); ?>"
                        autocomplete="off"
                        required
                    >
                </div>
                <p class="hint">
                    <?php echo icon("lock", "icon icon-sm"); ?>
                    Re-encrypted with AES-256 on save
                </p>
            </div>

            <div class="field">
                <label for="room_number">Room Number</label>
                <div class="input-group">
                    <?php echo icon("bed"); ?>
                    <input
                        type="text"
                        id="room_number"
                        name="room_number"
                        value="<?php echo htmlspecialchars($customer["room_number"]); ?>"
                        autocomplete="off"
                        required
                    >
                </div>
            </div>

            <div class="form-actions">
                <a href="../admin/dashboard.php" class="btn btn-secondary">Cancel</a>
                <button type="submit" class="btn btn-primary">
                    <?php echo icon("check"); ?>
                    Update Customer
                </button>
            </div>

        </form>

    </div>

</div>

<?php require "../includes/footer.php"; ?>