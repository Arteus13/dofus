<?php
require_once 'db.php';
$stmt = $pdo->query("SELECT COUNT(*) FROM monstres WHERE details_json IS NOT NULL");
echo $stmt->fetchColumn();
?>
