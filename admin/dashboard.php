<?php

require_once "../includes/auth.php";
requireRole("admin");

require_once "../config/db.php";

require_once "../includes/crypto.php";

$result = $conn->query(
    "SELECT * FROM customers ORDER BY id DESC"
);

?>

<?php
$pageTitle = "Admin Dashboard";
require "../includes/header.php";
?>

<div class="container">

    <div class="page-header">

        <div>
            <span class="eyebrow">Administrator</span>
            <h1>Admin Dashboard</h1>

            <p>
                Full customer information management
            </p>
        </div>

        <a href="../customer/add.php" class="btn btn-primary">
            <?php echo icon("user-plus"); ?>
            Add Customer
        </a>

    </div>

    <div class="alert alert-info">

        <?php echo icon("shield-check"); ?>

        <p>
            <strong>Security:</strong>
            You are logged in as an Administrator.
            You have permission to manage customer records.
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
                    <th><span class="sr-only">Actions</span></th>

                </tr>
                </thead>

                <tbody>

                <?php while ($customer = $result->fetch_assoc()): ?>

                    <?php

                    $phone = decrypt_phone($customer["phone_encrypted"]) ?? "—";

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

                        <td>
                            <div class="actions">

                                <a
                                    class="btn btn-sm btn-soft-info"
                                    href="../customer/update.php?id=<?php echo $customer["id"]; ?>"
                                >
                                    <?php echo icon("pencil", "icon icon-sm"); ?>
                                    Update
                                </a>

                                <a
                                    class="btn btn-sm btn-soft-danger"
                                    href="../customer/delete.php?id=<?php echo $customer["id"]; ?>"
                                    onclick="return confirm('Delete this customer?');"
                                >
                                    <?php echo icon("trash", "icon icon-sm"); ?>
                                    Delete
                                </a>

                            </div>
                        </td>

                    </tr>

                <?php endwhile; ?>

                </tbody>

            </table>

        </div>

    </div>

</div>

<?php require "../includes/footer.php"; ?>