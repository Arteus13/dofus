<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET");
header("Content-Type: application/json; charset=UTF-8");

require_once 'db.php';

$id = isset($_GET['id']) ? (int)$_GET['id'] : 0;

if ($id <= 0) {
    echo json_encode(['error' => "ID invalide"]);
    exit;
}

try {
    $stmt = $pdo->prepare("SELECT * FROM `monstres` WHERE `id_ankama` = ? LIMIT 1");
    $stmt->execute([$id]);
    $result = $stmt->fetch();
    
    if ($result) {
        echo json_encode($result);
    } else {
        echo json_encode(['error' => "Monstre introuvable"]);
    }
} catch (PDOException $e) {
    echo json_encode(['error' => "Erreur SQL: " . $e->getMessage()]);
}
?>
