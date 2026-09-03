<?php
// Configuration de la base de données (XAMPP par défaut)
$host = 'localhost';
$dbname = 'dofusdb'; // Remplacez par le nom de votre base de données Dofus
$username = 'root'; // Par défaut sur XAMPP
$password = ''; // Par défaut vide sur XAMPP

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    // Configuration des options PDO pour une meilleure gestion des erreurs
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    // En cas d'erreur de connexion, on renvoie une erreur JSON
    header('Content-Type: application/json');
    echo json_encode(['error' => "Erreur de connexion à la base de données: " . $e->getMessage()]);
    exit;
}
?>
