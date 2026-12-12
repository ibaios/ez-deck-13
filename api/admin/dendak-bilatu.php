<?php
// Store lookups for the jokoak.php form, answered as JSON.
//
//   dendak-bilatu.php?q=<text>      Steam games whose name matches, with thumbnail and developers.
//   dendak-bilatu.php?steam=<appid> The Steam game's details and its IDs in the other stores:
//                                   gog, epic (Legendary app_name), itchio (game ID).
//
// The browser cannot call these stores itself (no CORS), so the server does it.
// Where the IDs come from:
//   - PCGamingWiki (the page whose "steam appid" holds the App ID): GOG ID and itch.io page.
//   - GOG catalog, by identical title, when PCGamingWiki has no GOG ID.
//   - egdata.app: Epic offer with the same title → its sandbox → executable item → releaseInfo appId.
//   - itch.io: the page's data.json gives the game ID. Without a PCGamingWiki link, a search
//     result is only taken if its title is identical AND one of its authors is a Steam developer.
error_reporting(0);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

const LOOKUP_UA = 'ez-deck-13-admin/1.0 (+https://ibaios.eus/ez-deck-13)';
const CACHE_TTL = 86400; // one day

function cache_file($url) {
    $dir = sys_get_temp_dir() . '/ez-deck-13-dendak';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    return $dir . '/' . sha1($url) . '.cache';
}

// GET every URL (in parallel when cURL is there). Returns [url => body|null].
// Successful answers are cached on disk for CACHE_TTL.
function fetch_many(array $urls) {
    $out = [];
    $todo = [];
    foreach (array_unique($urls) as $url) {
        $file = cache_file($url);
        if (is_file($file) && filemtime($file) > time() - CACHE_TTL) {
            $out[$url] = file_get_contents($file);
        } else {
            $todo[] = $url;
        }
    }
    if (!$todo) return $out;

    if (function_exists('curl_multi_init')) {
        $mh = curl_multi_init();
        $handles = [];
        foreach ($todo as $url) {
            $ch = curl_init($url);
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_FOLLOWLOCATION => true,
                CURLOPT_MAXREDIRS      => 5,
                CURLOPT_CONNECTTIMEOUT => 8,
                CURLOPT_TIMEOUT        => 15,
                CURLOPT_USERAGENT      => LOOKUP_UA,
                CURLOPT_ENCODING       => '',
            ]);
            if (defined('CURLOPT_PROTOCOLS')) curl_setopt($ch, CURLOPT_PROTOCOLS, CURLPROTO_HTTPS);
            curl_multi_add_handle($mh, $ch);
            $handles[$url] = $ch;
        }
        do {
            $status = curl_multi_exec($mh, $running);
            if ($running) curl_multi_select($mh, 1.0);
        } while ($running && $status === CURLM_OK);
        foreach ($handles as $url => $ch) {
            $body = curl_multi_getcontent($ch);
            $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $out[$url] = ($code >= 200 && $code < 300 && $body !== '') ? $body : null;
            curl_multi_remove_handle($mh, $ch);
            curl_close($ch);
        }
        curl_multi_close($mh);
    } else {
        $ctx = stream_context_create(['http' => ['timeout' => 15, 'user_agent' => LOOKUP_UA]]);
        foreach ($todo as $url) {
            $body = @file_get_contents($url, false, $ctx);
            $out[$url] = ($body !== false && $body !== '') ? $body : null;
        }
    }

    foreach ($todo as $url) {
        if ($out[$url] !== null) @file_put_contents(cache_file($url), $out[$url]);
    }
    return $out;
}

function fetch_json($url) {
    $body = fetch_many([$url])[$url];
    return $body === null ? null : json_decode($body, true);
}

// Title comparison key: no accents, case, punctuation or ™/®.
function norm_title($s) {
    $s = (string)$s;
    if (function_exists('iconv')) {
        $t = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $s);
        if ($t !== false) $s = $t;
    }
    $s = strtolower(str_replace('&', ' and ', $s));
    return preg_replace('/[^a-z0-9]+/', '', $s);
}

function respond($data) {
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function steam_url($path, $params) {
    return 'https://store.steampowered.com/api/' . $path . '?' . http_build_query($params);
}

// ── Suggestions ─────────────────────────────────────────────────────────

function search_steam($q) {
    $res = fetch_json(steam_url('storesearch/', ['term' => $q, 'l' => 'english', 'cc' => 'ES']));
    $items = array_slice(is_array($res['items'] ?? null) ? $res['items'] : [], 0, 8);
    $items = array_values(array_filter($items, fn($it) => ($it['type'] ?? '') === 'app' && !empty($it['id'])));

    // Developers are not in the search result: one small appdetails call per game.
    $devUrls = [];
    foreach ($items as $it) {
        $devUrls[$it['id']] = steam_url('appdetails', ['appids' => $it['id'], 'filters' => 'developers']);
    }
    $bodies = fetch_many(array_values($devUrls));

    $out = [];
    foreach ($items as $it) {
        $id = (string)$it['id'];
        $det = json_decode($bodies[$devUrls[$it['id']]] ?? 'null', true);
        $devs = $det[$id]['data']['developers'] ?? [];
        $out[] = [
            'steam'      => $id,
            'name'       => (string)($it['name'] ?? ''),
            'image'      => (string)($it['tiny_image'] ?? ''),
            'developers' => is_array($devs) ? array_values($devs) : [],
        ];
    }
    return $out;
}

// ── IDs in the other stores ─────────────────────────────────────────────

// PCGamingWiki page (title, wikitext) whose "steam appid" holds $appid, or null.
function pcgw_page($appid, $name) {
    $base = 'https://www.pcgamingwiki.com/w/api.php?';
    $common = ['action' => 'query', 'prop' => 'revisions', 'rvprop' => 'content', 'rvslots' => 'main',
               'format' => 'json', 'formatversion' => '2', 'redirects' => '1'];
    $clean = str_replace('|', ' ', $name);
    $variants = array_unique([$clean, ucfirst(strtolower($clean))]); // "INSIDE" lives at "Inside"
    $queries = [
        $base . http_build_query($common + ['titles' => implode('|', $variants)]),
        $base . http_build_query($common + ['generator' => 'search', 'gsrsearch' => $clean, 'gsrlimit' => '5']),
    ];
    foreach ($queries as $url) {
        $res = fetch_json($url);
        foreach ($res['query']['pages'] ?? [] as $page) {
            $text = $page['revisions'][0]['slots']['main']['content'] ?? '';
            if (!preg_match('/\|\s*steam appid\s*=\s*([^\n|]*)/i', $text, $m)) continue;
            preg_match_all('/\d+/', $m[1], $ids);
            if (in_array((string)$appid, $ids[0], true)) return ['title' => $page['title'], 'text' => $text];
        }
    }
    return null;
}

function gog_by_title($name) {
    $res = fetch_json('https://catalog.gog.com/v1/catalog?' . http_build_query([
        'limit' => '10', 'query' => 'like:' . $name, 'productType' => 'in:game,dlc,pack',
    ]));
    foreach ($res['products'] ?? [] as $p) {
        if (norm_title($p['title'] ?? '') === norm_title($name)) return (string)$p['id'];
    }
    return null;
}

// Legendary app_name: the appId of the executable item in the sandbox of the
// Epic offer that has the same title.
function epic_app_name($name) {
    $key = norm_title($name);
    $queries = [trim(preg_replace('/\s+/', ' ', preg_replace('/[^\p{L}\p{N}\s]+/u', ' ', $name)))];
    $short = preg_split('/\s*(?::| - )\s*/', $name)[0]; // "Alba: A Wildlife Adventure" → "Alba"
    if ($short !== $name && $short !== '') $queries[] = $short;

    $urls = array_map(fn($q) => 'https://api.egdata.app/autocomplete?' . http_build_query(['query' => $q]), $queries);
    $namespaces = [];
    foreach (fetch_many($urls) as $body) {
        $res = json_decode($body ?? 'null', true);
        foreach ($res['elements'] ?? [] as $offer) {
            if (!in_array($offer['offerType'] ?? '', ['BASE_GAME', 'DLC', 'ADD_ON'], true)) continue;
            if (norm_title($offer['title'] ?? '') !== $key || empty($offer['namespace'])) continue;
            $namespaces[$offer['namespace']] = true;
        }
    }

    foreach (array_keys($namespaces) as $ns) {
        if (!preg_match('/^[A-Za-z0-9]+$/', $ns)) continue;
        $items = fetch_json('https://api.egdata.app/sandboxes/' . $ns . '/items');
        if (isset($items['elements'])) $items = $items['elements'];
        $best = null; $bestScore = 0;
        foreach (is_array($items) ? $items : [] as $it) {
            if (($it['entitlementType'] ?? '') !== 'EXECUTABLE') continue;
            if (isset($it['status']) && $it['status'] !== 'ACTIVE') continue;
            $appId = null;
            foreach ($it['releaseInfo'] ?? [] as $r) if (!empty($r['appId'])) { $appId = (string)$r['appId']; break; }
            if ($appId === null) continue;
            if (norm_title($it['title'] ?? '') === $key) {
                $score = 2;
            } elseif (preg_match('/staging|soundtrack|\bost\b|dummy|\bmobile\b|android|\bios\b|\btest|\bbeta\b|\bdemo\b|\bserver\b|\beditor\b|\bsdk\b/i',
                                  ($it['title'] ?? '') . ' ' . $appId)) {
                continue;
            } else {
                $score = 1;
            }
            if ($score > $bestScore) { $best = $appId; $bestScore = $score; }
        }
        if ($best !== null) return $best;
    }
    return null;
}

function itch_game_id($pageUrl) {
    if (!preg_match('#^https://[a-z0-9-]+\.itch\.io/[A-Za-z0-9_-]+$#', $pageUrl)) return null;
    $data = fetch_json($pageUrl . '/data.json');
    return !empty($data['id']) ? (string)$data['id'] : null;
}

// itch.io search fallback: same title and one of the authors is a Steam developer.
function itch_by_title($name, $developers) {
    $html = fetch_many(['https://itch.io/search?' . http_build_query(['q' => $name])]);
    $html = reset($html) ?: '';
    preg_match_all('#data-label="game:(\d+):title" href="(https://[a-z0-9-]+\.itch\.io/[A-Za-z0-9_-]+)">([^<]*)<#', $html, $m, PREG_SET_ORDER);
    $devKeys = array_map('norm_title', $developers);
    $candidates = [];
    foreach ($m as [, $id, $href, $title]) {
        if (norm_title(html_entity_decode($title, ENT_QUOTES)) === norm_title($name)) $candidates[] = $href;
        if (count($candidates) === 3) break;
    }
    if (!$candidates) return null;
    $bodies = fetch_many(array_map(fn($h) => $h . '/data.json', $candidates));
    foreach ($bodies as $body) {
        $data = json_decode($body ?? 'null', true);
        foreach ($data['authors'] ?? [] as $a) {
            if (in_array(norm_title($a['name'] ?? ''), $devKeys, true) && !empty($data['id'])) return (string)$data['id'];
        }
    }
    return null;
}

function lookup_ids($appid) {
    $det = fetch_json(steam_url('appdetails', ['appids' => $appid, 'l' => 'english']));
    $data = $det[$appid]['data'] ?? null;
    if (!is_array($data) || empty($data['name'])) return null;
    $name = $data['name'];
    $developers = is_array($data['developers'] ?? null) ? array_values($data['developers']) : [];

    $ids = [];
    $page = pcgw_page($appid, $name);
    $itchUrl = null;
    if ($page) {
        if (preg_match('/\|\s*gogcom id\s*=\s*(\d+)/i', $page['text'], $m)) {
            $ids['gog'] = ['id' => $m[1], 'source' => 'PCGamingWiki'];
        }
        if (preg_match('#\{\{Availability/row\|\s*itch\.io\s*\|\s*(https?://[a-z0-9-]+\.itch\.io/[A-Za-z0-9_-]+)#i', $page['text'], $m)) {
            $itchUrl = preg_replace('#^http:#', 'https:', $m[1]);
        }
    }
    if (!isset($ids['gog']) && ($gog = gog_by_title($name))) {
        $ids['gog'] = ['id' => $gog, 'source' => 'GOG (izen bera)'];
    }
    if ($epic = epic_app_name($name)) {
        $ids['epic'] = ['id' => $epic, 'source' => 'egdata.app'];
    }
    if ($itchUrl && ($itch = itch_game_id($itchUrl))) {
        $ids['itchio'] = ['id' => $itch, 'source' => 'PCGamingWiki'];
    } elseif (!$itchUrl && ($itch = itch_by_title($name, $developers))) {
        $ids['itchio'] = ['id' => $itch, 'source' => 'itch.io (izena + egilea)'];
    }

    return [
        'steam'      => (string)$appid,
        'name'       => $name,
        'type'       => (string)($data['type'] ?? ''), // game, dlc, demo…
        'developers' => $developers,
        'pcgw'       => $page ? 'https://www.pcgamingwiki.com/wiki/' . rawurlencode(str_replace(' ', '_', $page['title'])) : null,
        'ids'        => $ids ?: new stdClass(),
    ];
}

// ── Router ──────────────────────────────────────────────────────────────

if (isset($_GET['q'])) {
    $q = trim((string)$_GET['q']);
    if (strlen($q) < 2) respond(['ok' => true, 'results' => []]);
    respond(['ok' => true, 'results' => search_steam(substr($q, 0, 100))]);
}

if (isset($_GET['steam'])) {
    $appid = (string)$_GET['steam'];
    if (!preg_match('/^\d{1,10}$/', $appid)) respond(['ok' => false, 'error' => 'Steam ID okerra.']);
    @set_time_limit(60);
    $game = lookup_ids($appid);
    respond($game ? ['ok' => true, 'game' => $game] : ['ok' => false, 'error' => 'Steam-en ez da jokoa aurkitu.']);
}

http_response_code(400);
respond(['ok' => false, 'error' => 'Erabili ?q=<testua> edo ?steam=<appid>.']);
