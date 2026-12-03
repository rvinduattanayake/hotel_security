<?php
/*
 * /api/audit.php  (admin only)
 *   GET  ?page=&category=&user=&q=&range=   → paginated audit events (newest first)
 *   GET  ...&format=csv                     → same filters, as a CSV download (itself audited)
 *
 *   category: all | auth | failed | changes | reveals
 *   range:    24h | 7d | 30d | all
 */

require __DIR__ . "/bootstrap.php";

if (request_method() !== "GET") {
    method_not_allowed(["GET"]);
}

$user = require_role("admin");

const PAGE_SIZE = 25;

const CATEGORIES = [
    "auth"    => ["auth.login", "auth.logout", "auth.timeout"],
    "failed"  => ["auth.failed"],
    "changes" => ["customer.create", "customer.update", "customer.delete"],
    "reveals" => ["phone.reveal"],
];

const RANGES = [
    "24h" => "-24 hours",
    "7d"  => "-7 days",
    "30d" => "-30 days",
];

// ---- Build filters ----

$where  = [];
$params = [];

$category = $_GET["category"] ?? "all";
if (isset(CATEGORIES[$category])) {
    $where[] = "a.action IN (" . implode(",", array_fill(0, count(CATEGORIES[$category]), "?")) . ")";
    array_push($params, ...CATEGORIES[$category]);
}

$range = $_GET["range"] ?? "7d";
if (isset(RANGES[$range])) {
    $where[]  = "a.created_at >= ?";
    $params[] = date("Y-m-d H:i:s", strtotime(RANGES[$range]));
}

$filterUser = trim((string) ($_GET["user"] ?? ""));
if ($filterUser !== "") {
    $where[]  = "a.username = ?";
    $params[] = $filterUser;
}

$q = trim((string) ($_GET["q"] ?? ""));
if ($q !== "") {
    // "!" as the LIKE escape character behaves the same in MySQL and SQLite.
    $where[]  = "(a.details LIKE ? ESCAPE '!' OR a.username LIKE ? ESCAPE '!' OR a.ip LIKE ? ESCAPE '!')";
    $like     = "%" . str_replace(["!", "%", "_"], ["!!", "!%", "!_"], $q) . "%";
    array_push($params, $like, $like, $like);
}

$whereSql = $where ? "WHERE " . implode(" AND ", $where) : "";

$select = "SELECT a.id, a.user_id, a.username, a.action, a.customer_id, a.details, a.ip, a.created_at,
                  CASE WHEN c.id IS NULL THEN 0 ELSE 1 END AS customer_exists
           FROM audit_log a
           LEFT JOIN customers c ON c.id = a.customer_id
           $whereSql
           ORDER BY a.id DESC";

// ---- CSV export ----

if (($_GET["format"] ?? null) === "csv") {
    $stmt = db()->prepare($select);
    $stmt->execute($params);

    audit("audit.export", null, "category=$category range=$range" . ($filterUser !== "" ? " user=$filterUser" : ""), $user);

    header("Content-Type: text/csv; charset=utf-8");
    header('Content-Disposition: attachment; filename="audit-log-' . date("Y-m-d") . '.csv"');

    // Neutralise spreadsheet formula injection (=, +, -, @ at the start of a cell).
    $safe = fn ($v) => is_string($v) && preg_match('/^[=+\-@\t\r]/', $v) ? "'" . $v : $v;

    $out = fopen("php://output", "w");
    fwrite($out, "\xEF\xBB\xBF"); // UTF-8 BOM so Excel shows names correctly
    fputcsv($out, ["id", "time", "user", "action", "customer_id", "details", "ip"]);
    while ($row = $stmt->fetch()) {
        fputcsv($out, array_map($safe, [
            $row["id"], $row["created_at"], $row["username"], $row["action"],
            $row["customer_id"], $row["details"], $row["ip"],
        ]));
    }
    fclose($out);
    exit;
}

// ---- JSON page ----

$page = max(1, (int) ($_GET["page"] ?? 1));

$count = db()->prepare("SELECT COUNT(*) FROM audit_log a $whereSql");
$count->execute($params);
$total = (int) $count->fetchColumn();

$stmt = db()->prepare($select . " LIMIT " . PAGE_SIZE . " OFFSET " . (($page - 1) * PAGE_SIZE));
$stmt->execute($params);

$items = array_map(fn ($r) => [
    "id"              => (int) $r["id"],
    "username"        => $r["username"],
    "action"          => $r["action"],
    "customer_id"     => $r["customer_id"] !== null ? (int) $r["customer_id"] : null,
    "customer_exists" => (bool) $r["customer_exists"],
    "details"         => $r["details"],
    "ip"              => $r["ip"],
    "created_at"      => $r["created_at"],
], $stmt->fetchAll());

// Last-24h summary (unfiltered) for the header tiles.
$summaryStmt = db()->prepare("SELECT action, COUNT(*) AS n FROM audit_log WHERE created_at >= ? GROUP BY action");
$summaryStmt->execute([date("Y-m-d H:i:s", strtotime("-24 hours"))]);
$byAction = [];
foreach ($summaryStmt->fetchAll() as $row) {
    $byAction[$row["action"]] = (int) $row["n"];
}
$sum = fn (array $actions) => array_sum(array_map(fn ($a) => $byAction[$a] ?? 0, $actions));

$users = db()->query(
    "SELECT DISTINCT username FROM audit_log WHERE username IS NOT NULL ORDER BY username"
)->fetchAll(PDO::FETCH_COLUMN);

json_response([
    "items"     => $items,
    "total"     => $total,
    "page"      => $page,
    "page_size" => PAGE_SIZE,
    "users"     => $users,
    "summary"   => [
        "sign_ins" => $sum(["auth.login"]),
        "failed"   => $sum(CATEGORIES["failed"]),
        "changes"  => $sum(CATEGORIES["changes"]),
        "reveals"  => $sum(CATEGORIES["reveals"]),
    ],
]);
