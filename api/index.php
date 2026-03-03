<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');

$DATA_DIR = __DIR__ . '/data';
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$uri = rtrim($uri, '/');

// Strip base path if deployed in a subdirectory
// e.g. /ez-deck-13-rest-api/api/files -> /api/files
$scriptDir = rtrim(dirname($_SERVER['SCRIPT_NAME']), '/');
if ($scriptDir !== '' && strpos($uri, $scriptDir) === 0) {
    $uri = substr($uri, strlen($scriptDir));
}

function json_response($data, $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function read_json_file($filename) {
    global $DATA_DIR;
    $path = realpath($DATA_DIR . '/' . $filename);
    // Prevent directory traversal
    if ($path === false || strpos($path, realpath($DATA_DIR)) !== 0) {
        return null;
    }
    $content = file_get_contents($path);
    if ($content === false) return null;
    return json_decode($content, true);
}

function parse_bool_param($value) {
    if ($value === 'true' || $value === '1') return true;
    if ($value === 'false' || $value === '0') return false;
    return null;
}

// GET /
if ($uri === '' || $uri === '/') {
    json_response([
        'message' => 'Welcome to the JSON REST API',
        'endpoints' => [
            'GET /api/files' => 'Get list of available JSON files',
            'GET /api/data/:filename' => 'Get all data from a specific file',
            'GET /api/data/:filename?steamId=:steamId' => 'Get specific item by Steam App ID',
            'GET /api/data/:filename?official=true|false' => 'Filter by official flag',
            'GET /api/data/:filename?dlc=true|false' => 'Filter by dlc flag',
            'GET /api/data/:filename?demo=true|false' => 'Filter by demo flag',
            'GET /api/data/:filename/:id' => 'Get specific item by ID from a file',
        ]
    ]);
}

// GET /api/files
if ($uri === '/api/files') {
    $files = glob($DATA_DIR . '/*.json');
    $names = array_map('basename', $files);
    json_response(['success' => true, 'files' => array_values($names)]);
}

// GET /api/data/:filename or /api/data/:filename/:id
if (preg_match('#^/api/data/([^/]+)(?:/(\d+))?$#', $uri, $m)) {
    $filename = $m[1];
    if (!str_ends_with($filename, '.json')) {
        $filename .= '.json';
    }

    $data = read_json_file($filename);
    if ($data === null) {
        json_response(['success' => false, 'error' => "File $filename not found"], 404);
    }

    // /api/data/:filename/:id
    if (isset($m[2])) {
        $id = (int)$m[2];
        if (!is_array($data)) {
            json_response(['success' => false, 'error' => 'Data is not an array'], 400);
        }
        foreach ($data as $item) {
            if (isset($item['id']) && $item['id'] === $id) {
                json_response(['success' => true, 'data' => $item]);
            }
        }
        json_response(['success' => false, 'error' => "Item with id $id not found"], 404);
    }

    // /api/data/:filename?steamId=:steamId
    if (isset($_GET['steamId'])) {
        $steamId = $_GET['steamId'];
        if (!is_array($data)) {
            json_response(['success' => false, 'error' => 'Data is not an array'], 400);
        }
        foreach ($data as $item) {
            if (isset($item['steamId']) && $item['steamId'] === $steamId) {
                json_response(['success' => true, 'data' => $item]);
            }
        }
        json_response(['success' => false, 'error' => "Item with steamId $steamId not found"], 404);
    }

    // /api/data/:filename (with optional boolean filters)
    if (!is_array($data)) {
        json_response(['success' => true, 'data' => $data]);
    }

    $filters = [];
    foreach (['official', 'dlc', 'demo'] as $field) {
        if (isset($_GET[$field])) {
            $val = parse_bool_param($_GET[$field]);
            if ($val !== null) {
                $filters[$field] = $val;
            }
        }
    }

    if (!empty($filters)) {
        $data = array_values(array_filter($data, function($item) use ($filters) {
            foreach ($filters as $field => $expected) {
                $actual = isset($item[$field]) ? (bool)$item[$field] : false;
                if ($actual !== $expected) return false;
            }
            return true;
        }));
    }

    json_response(['success' => true, 'data' => $data]);
}

// 404
json_response(['success' => false, 'error' => 'Endpoint not found'], 404);
