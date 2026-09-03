<?php
// Autoriser les requêtes CORS (pour que React sur le port 5173 puisse appeler l'API sur le port 80)
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET");
header("Content-Type: application/json; charset=UTF-8");

require_once 'db.php';

// Récupérer la catégorie (ex: 'objets', 'monstres') depuis l'URL
$category = isset($_GET['category']) ? $_GET['category'] : '';

// Liste des tables autorisées (pour éviter les injections SQL)
$allowed_tables = ['objets', 'panoplies', 'classes', 'quetes', 'succes', 'monstres', 'donjons', 'recettes'];

// Nettoyer le nom de la catégorie (ex: si l'URL est 'Objets', la table sera 'objets')
$category_clean = strtolower(trim($category));

// Mapping spécifique pour la table des succès qui s'appelle "achievements"
$table_name = $category_clean;
if ($category_clean === 'succes') {
    $table_name = 'achievements';
}

if (!in_array($category_clean, $allowed_tables)) {
    // Si la catégorie n'est pas reconnue ou si on a pas passé de catégorie, on renvoie un tableau vide
    echo json_encode([]);
    exit;
}

try {
    // La table est sécurisée car elle a été vérifiée dans $allowed_tables
    $stmt = $pdo->query("SELECT * FROM `$table_name` LIMIT 100"); // Limite à 100 pour éviter de surcharger
    $results = $stmt->fetchAll();
    
    echo json_encode($results);
} catch (PDOException $e) {
    // En cas d'erreur (ex: la table n'existe pas encore dans votre BDD)
    echo json_encode(['error' => "Erreur SQL: " . $e->getMessage()]);
}
?>
