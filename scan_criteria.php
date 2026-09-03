<?php
/**
 * Script de scan des conditions de drop dans la base de données Dofus.
 * 
 * Ce script parcourt tous les monstres, extrait leurs drops, 
 * et utilise une expression régulière pour trouver tous les codes de critères uniques.
 */

// Configuration de la DB (Mêmes identifiants que api/db.php)
$host = 'localhost';
$dbname = 'dofusdb';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    die("Erreur de connexion à la base de données: " . $e->getMessage() . "\n");
}

echo "Début du scan des monstres...\n";

// Récupération de tous les monstres ayant des détails JSON
$stmt = $pdo->query("SELECT details_json FROM monstres WHERE details_json IS NOT NULL");
$monstres = $stmt->fetchAll();

echo "Nombre de monstres à analyser : " . count($monstres) . "\n\n";

$uniqueCodes = [];
$totalDropsWithConditions = 0;
$totalDropsAnalyzed = 0;

foreach ($monstres as $monstre) {
    $details = json_decode($monstre['details_json'], true);
    
    if (!$details || !isset($details['drops'])) {
        continue;
    }
    
    foreach ($details['drops'] as $drop) {
        $totalDropsAnalyzed++;
        
        if (!empty($drop['criterions']) && is_string($drop['criterions'])) {
            $totalDropsWithConditions++;
            $condition = $drop['criterions'];
            
            // On nettoie la chaîne pour simplifier le regex
            // On enlève les parenthèses, les & et les | pour ne garder que les conditions brutes
            $cleanCondition = str_replace(['(', ')', '&', '|'], ' ', $condition);
            
            // On cherche tous les codes composés de lettres suivis directement ou non d'un opérateur
            // Ex: ST==5, PO<100, SC!5, Qa=1999
            preg_match_all('/([a-zA-Z]+)\s*[!<=>]+/', $cleanCondition, $matches);
            
            if (!empty($matches[1])) {
                foreach ($matches[1] as $code) {
                    if (!isset($uniqueCodes[$code])) {
                        $uniqueCodes[$code] = [
                            'count' => 0,
                            'examples' => []
                        ];
                    }
                    
                    $uniqueCodes[$code]['count']++;
                    
                    // On garde jusqu'à 3 exemples pour comprendre le contexte
                    if (count($uniqueCodes[$code]['examples']) < 3 && !in_array($condition, $uniqueCodes[$code]['examples'])) {
                        $uniqueCodes[$code]['examples'][] = $condition;
                    }
                }
            }
        }
    }
}

// Tri par ordre alphabétique
ksort($uniqueCodes);

echo "=================================================\n";
echo "RÉSULTATS DU SCAN\n";
echo "=================================================\n";
echo "Drops analysés : $totalDropsAnalyzed\n";
echo "Drops avec conditions : $totalDropsWithConditions\n";
echo "Codes uniques trouvés : " . count($uniqueCodes) . "\n\n";

echo "Liste des codes (avec nombre d'occurrences et exemples) :\n";
echo "-------------------------------------------------\n";

foreach ($uniqueCodes as $code => $data) {
    echo "Code: [$code] (utilisé " . $data['count'] . " fois)\n";
    foreach ($data['examples'] as $i => $ex) {
        echo "   Ex " . ($i+1) . ": $ex\n";
    }
    echo "\n";
}

echo "=================================================\n";
echo "BASE POUR criteriaMapping.js :\n";
echo "=================================================\n";
foreach ($uniqueCodes as $code => $data) {
    echo "  \"$code\": { text: \"Code $code inconnu\", type: \"stat\" },\n";
}
echo "\nTerminé !\n";
?>
