<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST');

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

// Each game lists its identifiers in the stores that sell it:
//   "storeIds": {"steam": "367520", "gog": "1308320804", "epic": "…", "itchio": "…"}
// Older entries (and hub sources not migrated yet) only have "steamId": it
// becomes storeIds.steam. "steamId" is still sent, copied from storeIds.steam,
// for plugin versions that only know that field.
function normalize_game($item) {
    if (!is_array($item) || (!isset($item['storeIds']) && !isset($item['steamId']))) return $item;
    $storeIds = [];
    if (is_array($item['storeIds'] ?? null)) {
        foreach ($item['storeIds'] as $store => $id) {
            if ($id !== null && $id !== '') $storeIds[$store] = (string)$id;
        }
    }
    if (!isset($storeIds['steam']) && isset($item['steamId']) && $item['steamId'] !== '') {
        $storeIds = ['steam' => (string)$item['steamId']] + $storeIds;
    }
    $item['storeIds'] = $storeIds ?: new stdClass(); // {} in JSON, not []
    if (isset($storeIds['steam'])) $item['steamId'] = $storeIds['steam'];
    else unset($item['steamId']);
    return $item;
}

function normalize_games($data) {
    if (!is_array($data) || ($data && array_keys($data) !== range(0, count($data) - 1))) return $data;
    return array_map('normalize_game', $data);
}

// The game's identifier in $store, or null.
function store_id($item, $store) {
    $ids = $item['storeIds'] ?? null;
    if (is_object($ids)) $ids = (array)$ids;
    return (is_array($ids) && isset($ids[$store])) ? (string)$ids[$store] : null;
}

// Store lookup asked for in the query: ?store=gog&storeId=1308320804,
// or ?steamId=367520 (same as ?store=steam&storeId=367520). Null if none.
function store_lookup() {
    if (isset($_GET['storeId']) && is_string($_GET['storeId'])) {
        $store = is_string($_GET['store'] ?? null) && $_GET['store'] !== '' ? $_GET['store'] : 'steam';
        return [$store, $_GET['storeId']];
    }
    if (isset($_GET['steamId']) && is_string($_GET['steamId'])) return ['steam', $_GET['steamId']];
    return null;
}

// Console ROM games list the dumps their translation is for in "roms":
// [{"system": "snes", "name": "Super Mario World (USA)", "crc32": "b19ed489", "size": 524288}] (NES/SNES: CRC32 without the header).
// Does the game have a ROM for $system?
function has_rom_system($item, $system) {
    foreach ((is_array($item['roms'] ?? null) ? $item['roms'] : []) as $rom) {
        if (is_array($rom) && ($rom['system'] ?? null) === $system) return true;
    }
    return false;
}

function not_found_message() {
    [$store, $id] = store_lookup();
    return "Item with $store id $id not found";
}

function apply_game_filters($data) {
    if (!is_array($data)) return $data;

    $lookup = store_lookup();
    if ($lookup !== null) {
        [$store, $id] = $lookup;
        foreach ($data as $item) {
            if (store_id($item, $store) === $id) return $item;
        }
        return null;
    }

    // ?store=gog alone: only games sold in that store
    if (is_string($_GET['store'] ?? null) && $_GET['store'] !== '') {
        $store = $_GET['store'];
        $data = array_values(array_filter($data, fn($item) => store_id($item, $store) !== null));
    }

    // ?system=snes: only console ROM games for that platform
    if (is_string($_GET['system'] ?? null) && $_GET['system'] !== '') {
        $system = $_GET['system'];
        $data = array_values(array_filter($data, fn($item) => has_rom_system($item, $system)));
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

// All games of a hub (merged from its sources), normalized:
// ['name' => …, 'games' => [...], 'errors' => [...]], or null if there's no such hub.
function load_hub($hubname) {
    if (!str_ends_with($hubname, '.json')) {
        $hubname .= '.json';
    }

    $hub = read_json_file($hubname);
    if ($hub === null || !isset($hub['sources'])) return null;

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

    return ['name' => $hub['name'] ?? $hubname, 'games' => normalize_games($allGames), 'errors' => $errors];
}

// A game's "id" is "<store>:<id in that store>": its first store id in the
// order steam, gog, epic, itchio (e.g. "steam:367520", "gog:1308320804").
// Console ROM games: "<system>:<crc32>" of their first ROM (e.g. "snes:b19ed489").
// admin/jokoak.php sets it when the game is created.
const GAME_ID_PATTERN = '[a-z0-9]{1,20}:[A-Za-z0-9._-]{1,100}';

// Download counts per game id, outside data/ (which is served publicly):
//   stats/downloads.json = {"steam:367520": 42, "gog:1308320804": 3, …}
$STATS_FILE = __DIR__ . '/stats/downloads.json';

// Adds one to $key's count. The file is locked while it's read and written,
// so downloads reported at the same time aren't lost.
function count_download($key) {
    global $STATS_FILE;
    $dir = dirname($STATS_FILE);
    if (!is_dir($dir) && !@mkdir($dir, 0755, true)) return false;
    $fp = @fopen($STATS_FILE, 'c+');
    if (!$fp) return false;
    if (!flock($fp, LOCK_EX)) { fclose($fp); return false; }
    $content = stream_get_contents($fp);
    $counts = $content === '' ? [] : json_decode($content, true);
    if (!is_array($counts)) { // unreadable: leave it as it is rather than start from zero
        flock($fp, LOCK_UN);
        fclose($fp);
        return false;
    }
    $counts[$key] = (int)($counts[$key] ?? 0) + 1;
    ftruncate($fp, 0);
    rewind($fp);
    $ok = fwrite($fp, json_encode($counts, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)) !== false;
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    return $ok;
}

// GET /
if ($uri === '' || $uri === '/') {
    json_response([
        'message' => 'Welcome to the JSON REST API',
        'endpoints' => [
            'GET /api/files' => 'Get list of available JSON files',
            'GET /api/hub/:hubname' => 'Get all games from a hub (merged from all sources)',
            'GET /api/hub/:hubname?store=:store&storeId=:id' => 'Find game by its id in a store (steam, gog, epic, itchio) across hub',
            'GET /api/hub/:hubname?steamId=:steamId' => 'Find game by Steam App ID across hub (same as store=steam&storeId=)',
            'GET /api/hub/:hubname?store=:store' => 'Only games sold in that store',
            'GET /api/hub/:hubname?system=:system' => 'Only console ROM games for that platform (nes, snes, gb, gbc, gba, mastersystem, gamegear, megadrive, n64, nds)',
            'GET /api/hub/:hubname?official=true|false' => 'Filter hub games by official flag',
            'GET /api/hub/:hubname?dlc=true|false' => 'Filter hub games by dlc flag',
            'GET /api/hub/:hubname?demo=true|false' => 'Filter hub games by demo flag',
            'GET /api/data/:filename' => 'Get all data from a specific file',
            'GET /api/data/:filename?store=:store&storeId=:id' => 'Get specific item by its id in a store',
            'GET /api/data/:filename?steamId=:steamId' => 'Get specific item by Steam App ID (same as store=steam&storeId=)',
            'GET /api/data/:filename?store=:store' => 'Only items sold in that store',
            'GET /api/data/:filename?system=:system' => 'Only console ROM items for that platform',
            'GET /api/data/:filename?official=true|false' => 'Filter by official flag',
            'GET /api/data/:filename?dlc=true|false' => 'Filter by dlc flag',
            'GET /api/data/:filename?demo=true|false' => 'Filter by demo flag',
            'GET /api/data/:filename/:id' => 'Get specific item by ID from a file',
            'POST /api/stats/download' => 'Count a download of a game (form fields: id, hub = hub-ofiziala)',
        ]
    ]);
}

// GET /api/files
if ($uri === '/api/files') {
    $files = glob($DATA_DIR . '/*.json');
    $names = array_map('basename', $files);
    json_response(['success' => true, 'files' => array_values($names)]);
}

// POST /api/stats/download  (id[, hub])
// The plugin reports each installer it downloaded. Only games in the hub
// are counted. Sent as a form (not JSON) so the browser needs no CORS preflight.
if ($uri === '/api/stats/download') {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        json_response(['success' => false, 'error' => 'Use POST'], 405);
    }
    $id      = $_POST['id'] ?? null;
    $hubname = $_POST['hub'] ?? 'hub-ofiziala';
    if (!is_string($id) || !preg_match('/^' . GAME_ID_PATTERN . '$/', $id)
        || !is_string($hubname) || !preg_match('/^[A-Za-z0-9_-]{1,100}$/', $hubname)) {
        json_response(['success' => false, 'error' => 'Invalid id or hub'], 400);
    }

    $hub = load_hub($hubname);
    if ($hub === null) {
        json_response(['success' => false, 'error' => "Hub $hubname not found"], 404);
    }
    $found = false;
    foreach ($hub['games'] as $item) {
        if ((string)($item['id'] ?? '') === $id) { $found = true; break; }
    }
    if (!$found) {
        json_response(['success' => false, 'error' => "Item with id $id not found"], 404);
    }

    if (!count_download($id)) {
        json_response(['success' => false, 'error' => 'Could not save the count'], 500);
    }
    json_response(['success' => true]);
}

// GET /api/hub/:hubname
if (preg_match('#^/api/hub/([^/]+)$#', $uri, $m)) {
    $hubname = $m[1];
    $hub = load_hub($hubname);
    if ($hub === null) {
        $shown = str_ends_with($hubname, '.json') ? $hubname : "$hubname.json";
        json_response(['success' => false, 'error' => "Hub $shown not found"], 404);
    }

    $result = apply_game_filters($hub['games']);

    if ($result === null) {
        json_response(['success' => false, 'error' => not_found_message()], 404);
    }

    $response = ['success' => true, 'hub' => $hub['name'], 'data' => $result];
    if (!empty($hub['errors'])) $response['errors'] = $hub['errors'];
    json_response($response);
}

// GET /api/data/:filename or /api/data/:filename/:id  (id: steam:367520, or steam%3A367520)
if (preg_match('#^/api/data/([^/]+)(?:/([^/]+))?$#', $uri, $m)) {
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
        $id = rawurldecode($m[2]);
        if (!is_array($data)) {
            json_response(['success' => false, 'error' => 'Data is not an array'], 400);
        }
        foreach ($data as $item) {
            if (isset($item['id']) && (string)$item['id'] === $id) {
                json_response(['success' => true, 'data' => normalize_game($item)]);
            }
        }
        json_response(['success' => false, 'error' => "Item with id $id not found"], 404);
    }

    if (!is_array($data)) {
        json_response(['success' => true, 'data' => $data]);
    }

    $result = apply_game_filters(normalize_games($data));

    if ($result === null) {
        json_response(['success' => false, 'error' => not_found_message()], 404);
    }

    // A store lookup returns a single item, not an array
    json_response(['success' => true, 'data' => $result]);
}

// 404
json_response(['success' => false, 'error' => 'Endpoint not found'], 404);
