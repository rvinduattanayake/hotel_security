<?php

require_once "../includes/auth.php";
requireRole("admin");

require_once "../config/db.php";

if (!isset($_GET["id"])) {

    header("Location: ../admin/dashboard.php");
    exit();

}

$id = intval($_GET["id"]);

$stmt = $conn->prepare(
    "DELETE FROM customers WHERE id = ?"
);

$stmt->bind_param("i", $id);

$stmt->execute();

$stmt->close();

header("Location: ../admin/dashboard.php");

exit();

?>