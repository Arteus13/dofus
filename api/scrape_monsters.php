<?php
require_once 'db.php';

// 1. Ajouter la colonne details_json si elle n'existe pas
try {
    $pdo->exec("ALTER TABLE monstres ADD COLUMN details_json LONGTEXT NULL;");
    echo "Colonne details_json ajoutée avec succès.<br>";
} catch (PDOException $e) {
    // Si la colonne existe déjà, ça va fail, on ignore l'erreur
    echo "La colonne details_json existe probablement déjà.<br>";
}

// 2. Récupérer tous les monstres qui n'ont pas encore de détails
$stmt = $pdo->query("SELECT id_ankama FROM monstres WHERE details_json IS NULL");
$monstres = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo "Nombre de monstres à mettre à jour : " . count($monstres) . "<br><br>";

// 3. Boucler sur chaque monstre et fetch DofusDB
foreach ($monstres as $m) {
    $id = $m['id_ankama'];
    $url = "https://api.dofusdb.fr/monsters/$id";
    
    // Configurer un stream context pour éviter certains blocages (user-agent)
    $options = [
        "http" => [
            "header" => "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64)\r\n"
        ]
    ];
    $context = stream_context_create($options);
    
    echo "Fetch ID $id... \n";
    
    $json = @file_get_contents($url, false, $context);
    
    if ($json) {
        $updateStmt = $pdo->prepare("UPDATE monstres SET details_json = :json WHERE id_ankama = :id");
        $updateStmt->execute([
            ':json' => $json,
            ':id' => $id
        ]);
        echo "OK !\n";
    } else {
        echo "ERREUR ou INTROUVABLE.\n";
    }
    
    // Petit délai pour ne pas spammer l'API
    usleep(500000); // 0.5s
}

echo "\nTerminé !";
?>
