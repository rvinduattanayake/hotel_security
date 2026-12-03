<?php

require_once "../includes/auth.php";
requireRole("admin");

$pageTitle = "Style Guide";
require "../includes/header.php";

$swatches = [
    ["Navy 800 (brand)", "var(--navy-800)"],
    ["Gold 500 (accent)", "var(--gold-500)"],
    ["Background", "var(--bg)"],
    ["Surface", "var(--surface)"],
    ["Border", "var(--border)"],
    ["Primary", "var(--primary)"],
    ["Info", "var(--info)"],
    ["Success", "var(--success)"],
    ["Warning", "var(--warning)"],
    ["Danger", "var(--danger)"],
];

$icons = ["shield-check", "lock", "user", "users", "user-plus", "mail", "phone", "bed",
          "pencil", "trash", "plus", "check", "log-in", "log-out", "arrow-left",
          "info", "circle-alert", "sun", "moon"];

?>

<div class="container">

    <div class="page-header">
        <div>
            <span class="eyebrow">Design System</span>
            <h1>Style Guide</h1>
            <p>Tokens and components from <code>style.css</code>. Use the moon/sun button to check both themes.</p>
        </div>
    </div>

    <section class="card sg-section">
        <h2>Colour tokens</h2>
        <div class="sg-swatches">
            <?php foreach ($swatches as [$name, $value]): ?>
                <div class="sg-swatch">
                    <div style="background: <?php echo $value; ?>"></div>
                    <span><?php echo $name; ?><br><code><?php echo $value; ?></code></span>
                </div>
            <?php endforeach; ?>
        </div>
    </section>

    <section class="card sg-section">
        <h2>Typography</h2>
        <span class="eyebrow">Eyebrow · 12px</span>
        <h1>Heading 1 · 28px</h1>
        <h2>Heading 2 · 18px</h2>
        <h3>Heading 3 · 16px</h3>
        <p>Body text · 15px. The quick brown fox jumps over the lazy dog.</p>
        <p class="text-muted text-sm">Muted small text · 13px</p>
        <p class="mono">Mono / tabular · +94 77 123 4567</p>
    </section>

    <section class="card sg-section">
        <h2>Buttons</h2>
        <div class="sg-row">
            <button class="btn btn-primary"><?php echo icon("plus"); ?> Primary</button>
            <button class="btn btn-secondary">Secondary</button>
            <button class="btn btn-danger"><?php echo icon("trash"); ?> Danger</button>
            <button class="btn btn-sm btn-soft-info"><?php echo icon("pencil", "icon icon-sm"); ?> Soft info</button>
            <button class="btn btn-sm btn-soft-danger"><?php echo icon("trash", "icon icon-sm"); ?> Soft danger</button>
            <button class="btn btn-lg btn-primary">Large</button>
        </div>
    </section>

    <section class="card sg-section">
        <h2>Badges</h2>
        <div class="sg-row">
            <span class="badge">Neutral</span>
            <span class="badge badge-gold"><?php echo icon("bed", "icon icon-sm"); ?> 204</span>
            <span class="badge badge-info">Info</span>
            <span class="badge badge-success">Success</span>
            <span class="badge badge-warning">Warning</span>
            <span class="badge badge-danger">Danger</span>
        </div>
    </section>

    <section class="card sg-section">
        <h2>Alerts</h2>
        <div class="alert alert-info"><?php echo icon("info"); ?><p><strong>Info:</strong> Neutral system message.</p></div>
        <div class="alert alert-success"><?php echo icon("check"); ?><p><strong>Success:</strong> Customer saved.</p></div>
        <div class="alert alert-warning"><?php echo icon("lock"); ?><p><strong>Warning:</strong> Restricted action.</p></div>
        <div class="alert alert-danger"><?php echo icon("circle-alert"); ?><p><strong>Error:</strong> Something went wrong.</p></div>
    </section>

    <section class="card sg-section">
        <h2>Form fields</h2>
        <div class="field">
            <label for="sg-a">Plain input</label>
            <input type="text" id="sg-a" placeholder="Placeholder">
        </div>
        <div class="field">
            <label for="sg-b">Input with icon</label>
            <div class="input-group">
                <?php echo icon("mail"); ?>
                <input type="email" id="sg-b" placeholder="guest@example.com">
            </div>
            <p class="hint"><?php echo icon("lock", "icon icon-sm"); ?> Hint text</p>
        </div>
    </section>

    <section class="card sg-section">
        <h2>Icons <span class="text-muted text-sm">(Lucide, via <code>icon("name")</code>)</span></h2>
        <div class="sg-row">
            <?php foreach ($icons as $name): ?>
                <span class="badge" title="<?php echo $name; ?>">
                    <?php echo icon($name, "icon icon-sm"); ?> <?php echo $name; ?>
                </span>
            <?php endforeach; ?>
        </div>
    </section>

</div>

<?php require "../includes/footer.php"; ?>
