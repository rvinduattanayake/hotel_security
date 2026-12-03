<?php

require_once "../includes/auth.php";
requireRole("admin");

require_once "../config/db.php";
require_once "../includes/crypto.php";

$message = "";

if ($_SERVER["REQUEST_METHOD"] === "POST") {

    $name = trim($_POST["full_name"]);
    $email = trim($_POST["email"]);
    $phone = trim($_POST["phone"]);
    $room = trim($_POST["room_number"]);

    $encrypted_phone = encrypt_phone($phone);

    $stmt = $conn->prepare(
        "INSERT INTO customers
        (full_name, email, phone_encrypted, room_number)
        VALUES (?, ?, ?, ?)"
    );

    $stmt->bind_param(
        "ssss",
        $name,
        $email,
        $encrypted_phone,
        $room
    );

    if ($stmt->execute()) {

        header("Location: ../admin/dashboard.php");
        exit();

    } else {

        $message = "Error adding customer.";

    }

}

?>

<?php
$pageTitle = "Add Customer";
$navMode   = "back";
require "../includes/header.php";
?>

<div class="form-container">

    <div class="card">

        <span class="eyebrow">New record</span>
        <h1>Add Customer</h1>

        <p>
            Customer phone number will be encrypted before storage.
        </p>

        <?php if ($message): ?>

            <div class="alert alert-danger" role="alert">
                <?php echo icon("circle-alert"); ?>
                <span><?php echo htmlspecialchars($message); ?></span>
            </div>

        <?php endif; ?>

        <form method="POST">

            <div class="field">
                <label for="full_name">Full Name</label>
                <div class="input-group">
                    <?php echo icon("user"); ?>
                    <input type="text" id="full_name" name="full_name" autocomplete="off" required>
                </div>
            </div>

            <div class="field">
                <label for="email">Email</label>
                <div class="input-group">
                    <?php echo icon("mail"); ?>
                    <input type="email" id="email" name="email" autocomplete="off" required>
                </div>
            </div>

            <div class="field">
                <label for="phone">Phone Number</label>
                <div class="input-group">
                    <?php echo icon("phone"); ?>
                    <input type="tel" id="phone" name="phone" autocomplete="off" required>
                </div>
                <p class="hint">
                    <?php echo icon("lock", "icon icon-sm"); ?>
                    Stored with AES-256 encryption
                </p>
            </div>

            <div class="field">
                <label for="room_number">Room Number</label>
                <div class="input-group">
                    <?php echo icon("bed"); ?>
                    <input type="text" id="room_number" name="room_number" autocomplete="off" required>
                </div>
            </div>

            <div class="form-actions">
                <a href="../admin/dashboard.php" class="btn btn-secondary">Cancel</a>
                <button type="submit" class="btn btn-primary">
                    <?php echo icon("check"); ?>
                    Save Customer
                </button>
            </div>

        </form>

    </div>

</div>

<?php require "../includes/footer.php"; ?>