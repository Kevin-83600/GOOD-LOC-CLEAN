<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST");
header("Access-Control-Allow-Headers: Content-Type");

$avisFile = __DIR__ . '/../data/avis.json';

// --- 1) Lecture des avis ---
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (!file_exists($avisFile)) {
        echo json_encode([]);
        exit;
    }
    $data = json_decode(file_get_contents($avisFile), true);
    echo json_encode($data);
    exit;
}

// --- 2) Enregistrement d’un nouvel avis ---
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents("php://input"), true);

    if (!$input || !isset($input["nom"]) || !isset($input["message"]) || !isset($input["note"])) {
        http_response_code(400);
        echo json_encode(["error" => "Champs invalides"]);
        exit;
    }

    $avis = [
        "nom" => htmlspecialchars($input["nom"]),
        "message" => htmlspecialchars($input["message"]),
        "note" => intval($input["note"]),
        "statut" => "pending",
        "date" => date("c")
    ];

    $data = file_exists($avisFile)
        ? json_decode(file_get_contents($avisFile), true)
        : [];

    $data[] = $avis;

    file_put_contents($avisFile, json_encode($data, JSON_PRETTY_PRINT));

    echo json_encode(["success" => true]);
    exit;
}
