<?php

require_once "../includes/auth.php";
requireRole("receptionist");

require_once "../config/db.php";

require_once "../includes/crypto.php";

$result = $conn->query(
    "SELECT * FROM customers ORDER BY id DESC"
);

?>

<?php
$pageTitle = "Receptionist Dashboard";
require "../includes/header.php";
?>

<div class="container">

    <div class="page-header">

        <div>

            <span class="eyebrow">Front Desk</span>
            <h1>Receptionist Dashboard</h1>

            <p>
                Limited customer information access
            </p>

        </div>

    </div>

    <div class="alert alert-warning">

        <?php echo icon("lock"); ?>

        <p>
            <strong>Role-Based Access:</strong>
            You are logged in as a Receptionist.
            Customer deletion is restricted.
        </p>

    </div>

    <div class="card">

        <div class="card-header">
            <h2 class="card-title">
                <?php echo icon("users"); ?>
                Customer Information
            </h2>
            <span class="badge"><?php echo $result->num_rows; ?> records</span>
        </div>

        <div class="table-container">

            <table>

                <thead>
                <tr>

                    <th>ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Room</th>

                </tr>
                </thead>

                <tbody>

                <?php while ($customer = $result->fetch_assoc()): ?>

                    <?php

                    // Receptionists only see the last 4 digits (full numbers: new app, audited reveal).
                    $phone = mask_phone(decrypt_phone($customer["phone_encrypted"])) ?? "—";

                    ?>

                    <tr>

                        <td class="text-muted mono">
                            #<?php echo $customer["id"]; ?>
                        </td>

                        <td class="cell-strong">
                            <?php echo htmlspecialchars($customer["full_name"]); ?>
                        </td>

                        <td>
                            <?php echo htmlspecialchars($customer["email"]); ?>
                        </td>

                        <td class="mono">
                            <?php echo htmlspecialchars($phone); ?>
                        </td>

                        <td>
                            <span class="badge badge-gold">
                                <?php echo icon("bed", "icon icon-sm"); ?>
                                <?php echo htmlspecialchars($customer["room_number"]); ?>
                            </span>
                        </td>

                    </tr>

                <?php endwhile; ?>

                </tbody>

            </table>

        </div>

    </div>

</div>

<?php require "../includes/footer.php"; ?>