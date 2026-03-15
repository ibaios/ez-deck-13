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

function fetch_url($url) {
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, 10);
        curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
        $result = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($result !== false && $httpCode === 200) return $result;
        return null;
    }
    $ctx = stream_context_create(['http' => ['timeout' => 10]]);
    $result = @file_get_contents($url, false, $ctx);
    return $result !== false ? $result : null;
}

function apply_game_filters($data) {
    if (!is_array($data)) return $data;

    if (isset($_GET['steamId'])) {
        $steamId = $_GET['steamId'];
        foreach ($data as $item) {
            if (isset($item['steamId']) && $item['steamId'] === $steamId) {
                return $item;
            }
        }
        return null;
    }

    $filters = [];
    foreach (['official', 'dlc', 'demo'] as $field) {
        if (isset($_GET[$field])) {
            $val = parse_bool_param($_GET[$field]);
            if ($val !== null) $filters[$field] = $val;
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

    return $data;
}

// GET /
if ($uri === '' || $uri === '/') {
    json_response([
        'message' => 'Welcome to the JSON REST API',
        'endpoints' => [
            'GET /api/files' => 'Get list of available JSON files',
            'GET /api/hub/:hubname' => 'Get all games from a hub (merged from all sources)',
            'GET /api/hub/:hubname?steamId=:steamId' => 'Find game by Steam App ID across hub',
            'GET /api/hub/:hubname?official=true|false' => 'Filter hub games by official flag',
            'GET /api/hub/:hubname?dlc=true|false' => 'Filter hub games by dlc flag',
            'GET /api/hub/:hubname?demo=true|false' => 'Filter hub games by demo flag',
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

// GET /api/hub/:hubname
if (preg_match('#^/api/hub/([^/]+)$#', $uri, $m)) {
    $hubname = $m[1];
    if (!str_ends_with($hubname, '.json')) {
        $hubname .= '.json';
    }

    $hub = read_json_file($hubname);
    if ($hub === null || !isset($hub['sources'])) {
        json_response(['success' => false, 'error' => "Hub $hubname not found"], 404);
    }

    $allGames = [];
    $errors = [];
    foreach ($hub['sources'] as $url) {
        $content = fetch_url($url);
        if ($content === null) {
            $errors[] = "Could not fetch: $url";
            continue;
        }
        $games = json_decode($content, true);
        if (!is_array($games)) {
            $errors[] = "Invalid JSON at: $url";
            continue;
        }
        // Unwrap if source returned an API-format response { success: true, data: [...] }
        if (isset($games['success']) && isset($games['data']) && is_array($games['data'])) {
            $games = $games['data'];
        }
        $allGames = array_merge($allGames, $games);
    }

    $result = apply_game_filters($allGames);

    if ($result === null) {
        $steamId = $_GET['steamId'] ?? '';
        json_response(['success' => false, 'error' => "Item with steamId $steamId not found"], 404);
    }

    $response = ['success' => true, 'hub' => $hub['name'] ?? $hubname, 'data' => $result];
    if (!empty($errors)) $response['errors'] = $errors;
    json_response($response);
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

    if (!is_array($data)) {
        json_response(['success' => true, 'data' => $data]);
    }

    $result = apply_game_filters($data);

    if ($result === null) {
        $steamId = $_GET['steamId'] ?? '';
        json_response(['success' => false, 'error' => "Item with steamId $steamId not found"], 404);
    }

    // steamId returns a single item, not an array
    if (isset($_GET['steamId'])) {
        json_response(['success' => true, 'data' => $result]);
    }

    json_response(['success' => true, 'data' => $result]);
}

// 404
json_response(['success' => false, 'error' => 'Endpoint not found'], 404);
