<?php

session_start();
require_once "../config/db.php";

$error = "";

if ($_SERVER["REQUEST_METHOD"] === "POST") {

    $username = trim($_POST["username"]);
    $password = $_POST["password"];

    $stmt = $conn->prepare(
        "SELECT id, username, password, role FROM users WHERE username = ?"
    );

    $stmt->bind_param("s", $username);
    $stmt->execute();

    $result = $stmt->get_result();

    if ($result->num_rows === 1) {

        $user = $result->fetch_assoc();

        if (password_verify($password, $user["password"])) {

            session_regenerate_id(true);

            $_SESSION["user_id"] = $user["id"];
            $_SESSION["username"] = $user["username"];
            $_SESSION["role"] = $user["role"];

            if ($user["role"] === "admin") {
                header("Location: ../admin/dashboard.php");
            } else {
                header("Location: ../receptionist/dashboard.php");
            }

            exit();

        } else {
            $error = "Invalid username or password.";
        }

    } else {
        $error = "Invalid username or password.";
    }

    $stmt->close();
}

?>

<?php
$pageTitle = "Login";
$bodyClass = "login-page";
$navMode   = "none";
require "../includes/header.php";
?>

<div class="login-container">

    <div class="login-card">

        <div class="brand-mark">
            <?php echo icon("shield-check", "icon icon-xl"); ?>
        </div>

        <h1>Walawwa Rockside</h1>

        <p class="subtitle">
            Customer Information Security System
        </p>

        <?php if ($error): ?>

            <div class="alert alert-danger" role="alert">
                <?php echo icon("circle-alert"); ?>
                <span><?php echo htmlspecialchars($error); ?></span>
            </div>

        <?php endif; ?>

        <form method="POST">

            <div class="field">

                <label for="username">Username</label>

                <div class="input-group">
                    <?php echo icon("user"); ?>
                    <input
                        type="text"
                        id="username"
                        name="username"
                        placeholder="Enter username"
                        autocomplete="username"
                        value="<?php echo htmlspecialchars($_POST["username"] ?? ""); ?>"
                        required
                        autofocus
                    >
                </div>

            </div>

            <div class="field">

                <label for="password">Password</label>

                <div class="input-group">
                    <?php echo icon("lock"); ?>
                    <input
                        type="password"
                        id="password"
                        name="password"
                        placeholder="Enter password"
                        autocomplete="current-password"
                        required
                    >
                </div>

            </div>

            <div class="form-actions">
                <button type="submit" class="btn btn-primary btn-lg btn-block">
                    <?php echo icon("log-in"); ?>
                    Sign in
                </button>
            </div>

        </form>

        <p class="login-footer">
            <?php echo icon("lock", "icon icon-sm"); ?>
            Authorised staff only · Activity is monitored
        </p>

    </div>

</div>

<?php require "../includes/footer.php"; ?>