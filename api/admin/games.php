<?php
error_reporting(0);
header('Cache-Control: no-store, no-cache, must-revalidate');
$HUB_FILE = __DIR__ . '/../data/hub-ofiziala.json';

function load_sources() {
    global $HUB_FILE;
    $content = @file_get_contents($HUB_FILE);
    $hub = $content !== false ? json_decode($content, true) : null;
    return (is_array($hub) && is_array($hub['sources'] ?? null)) ? $hub['sources'] : [];
}

// Only accept sources that point to a local .json file we can read/write.
function source_filename($url) {
    $path = parse_url($url, PHP_URL_PATH);
    $name = $path ? basename($path) : '';
    if (!preg_match('/^[a-zA-Z0-9\-_]+\.json$/', $name)) return null;
    return $name;
}

$sources = load_sources();
$sourceIndex = isset($_POST['source']) ? (int)$_POST['source'] : (int)($_GET['source'] ?? 0);
if ($sourceIndex < 0 || $sourceIndex >= count($sources)) $sourceIndex = 0;
$sourceUrl = $sources[$sourceIndex] ?? null;
$sourceFilename = $sourceUrl ? source_filename($sourceUrl) : null;
$DATA_FILE = __DIR__ . '/../data/' . ($sourceFilename ?: 'games.json');

function load_games() {
    global $DATA_FILE;
    $content = file_get_contents($DATA_FILE);
    return $content !== false ? json_decode($content, true) : [];
}

function save_games($games) {
    global $DATA_FILE;
    return file_put_contents($DATA_FILE, json_encode(array_values($games), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
}


// Download the file at $url and return its SHA-256 (hex), or null on failure.
// The file is streamed straight into the hash, so large files are never held in memory.
function compute_checksum($url) {
    $scheme = strtolower((string)parse_url($url, PHP_URL_SCHEME));
    if ($scheme !== 'http' && $scheme !== 'https') return null;

    $ctx = hash_init('sha256');

    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
        curl_setopt($ch, CURLOPT_MAXREDIRS, 5);
        curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 15);
        curl_setopt($ch, CURLOPT_TIMEOUT, 300);
        curl_setopt($ch, CURLOPT_FAILONERROR, true);
        if (defined('CURLOPT_PROTOCOLS')) {
            curl_setopt($ch, CURLOPT_PROTOCOLS, CURLPROTO_HTTP | CURLPROTO_HTTPS);
        }
        curl_setopt($ch, CURLOPT_WRITEFUNCTION, function ($ch, $chunk) use ($ctx) {
            hash_update($ctx, $chunk);
            return strlen($chunk);
        });
        $ok = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($ok === false || $httpCode < 200 || $httpCode >= 300) return null;
        return hash_final($ctx);
    }

    $stream = @fopen($url, 'rb', false, stream_context_create(['http' => ['timeout' => 300]]));
    if ($stream === false) return null;
    while (!feof($stream)) {
        $chunk = fread($stream, 1 << 16);
        if ($chunk === false) { fclose($stream); return null; }
        hash_update($ctx, $chunk);
    }
    fclose($stream);
    return hash_final($ctx);
}

// Where an installer can run ("<os>-<arch>"); the plugin compares it with the device.
$PLATFORMS = [
    'linux-x64'   => 'GNU/Linux eta Steam Deck',
    'linux-arm64' => 'Mugikorrak (ARM)',
    'windows-x64' => 'Windows',
];

// Platforms an installer declares. Old entries have none: the plugin treats
// them as "linux-any", i.e. both Linux architectures.
function installer_platforms($inst) {
    global $PLATFORMS;
    $list = is_array($inst['platforms'] ?? null) ? $inst['platforms'] : [];
    if (!$list || in_array('linux-any', $list, true)) $list = array_merge($list, ['linux-x64', 'linux-arm64']);
    return array_values(array_intersect(array_keys($PLATFORMS), $list));
}

// Stores a game can be identified in: storeIds.<key> in the JSON.
$STORES = [
    'steam'  => ['Steam',    'App ID',          '367520'],
    'gog'    => ['GOG',      'product ID',      '1308320804'],
    'epic'   => ['Epic',     'Legendary app_name', 'Salt'],
    'itchio' => ['itch.io',  'game ID',         '2295033'],
];

// Help panel next to each store's ID field (the "?" icon): where to find the ID.
// [title, HTML body]. Written here, never from user input.
$STORE_HELP = [
    'steam' => ['Nola aurkitu Steam-eko joko baten IDa', <<<'HTML'
<ol>
  <li>Ireki nabigatzailea eta sartu jokoaren orrira Steam-eko dendan: <a href="https://store.steampowered.com/" target="_blank" rel="noopener">store.steampowered.com</a>.</li>
  <li>Begiratu helbide-barrari. Helbideak itxura hau du:<br><code>store.steampowered.com/app/<b>367520</b>/Hollow_Knight/</code></li>
  <li><code>/app/</code> ondorengo zenbakia da IDa: adibide honetan, <b>367520</b>.</li>
</ol>
<p class="help-note">Saiatu zara lehenengo jokoaren izena idatzita bilatzen? Automatikoki bilatuko ditu denda guztietako IDak.</p>
HTML],
    'gog' => ['Nola aurkitu GOG-eko joko baten IDa', <<<'HTML'
<ol>
  <li>Ireki nabigatzailea eta sartu GOG Database webgunera: <a href="https://www.gogdb.org/" target="_blank" rel="noopener">gogdb.org</a>.</li>
  <li>Bilatu jokoaren izena eta ireki jokoaren fitxa. Egiaztatu mota <i>Game</i> dela, ez <i>DLC</i> edo <i>Pack</i>.</li>
  <li>IDa fitxaren helbidean dago:<br><code>gogdb.org/product/<b>1308320804</b></code></li>
</ol>
<p class="help-note">Saiatu zara lehenengo jokoaren izena idatzita bilatzen? Automatikoki bilatuko ditu denda guztietako IDak.</p>
HTML],
    'epic' => ['Nola aurkitu Epic-eko joko baten IDa', <<<'HTML'
<ol>
  <li>Ireki nabigatzailea eta sartu EGDATA webgunera: <a href="https://egdata.app/" target="_blank" rel="noopener">egdata.app</a>.</li>
  <li>Bertan, ireki itemen zerrenda (<i>Items</i>). Aukeratu jokoaren item exekutagarria (ez soinu-banda, DLCa, mugikorreko bertsioa edo <i>Staging</i> itemak).</li>
  <li>Item horren argitalpen-informazioko <i>App ID</i> datua da behar duzuna.</li>
</ol>
<p class="help-note">Saiatu zara lehenengo jokoaren izena idatzita bilatzen? Automatikoki bilatuko ditu denda guztietako IDak.</p>
HTML],
    'itchio' => ['Nola aurkitu itch.io-ko joko baten IDa', <<<'HTML'
<ol>
  <li>Ireki nabigatzailea eta sartu jokoaren orrira itch.io-n: <a href="https://itch.io/games" target="_blank" rel="noopener">itch.io</a>.</li>
  <li>Ikusi orriaren iturburu-kodea: <kbd>Ctrl</kbd>+<kbd>U</kbd>, edo eskuineko botoia → «Ikusi orriaren iturburu-kodea».</li>
  <li>Bilatu <code>itch:path</code> (<kbd>Ctrl</kbd>+<kbd>F</kbd>). Lerro hau aurkituko duzu:<br><code>&lt;meta name="itch:path" content="games/<b>2814184</b>"&gt;</code></li>
  <li><code>games/</code> ondorengo zenbakia da IDa: adibide honetan, <b>2814184</b>.</li>
</ol>
<p class="help-note">Saiatu zara lehenengo jokoaren izena idatzita bilatzen? Automatikoki bilatuko ditu denda guztietako IDak.</p>
HTML],
];

// The game's store identifiers. Old entries only have "steamId".
function game_store_ids($g) {
    $ids = is_array($g['storeIds'] ?? null) ? $g['storeIds'] : [];
    if (!isset($ids['steam']) && !empty($g['steamId'])) $ids = ['steam' => (string)$g['steamId']] + $ids;
    return $ids;
}

// A game's id: "<store>:<id in that store>" for its first store, in $STORES
// order (steam, gog, epic, itchio), e.g. "steam:367520". Set when the game is
// created and kept: only recomputed if the id of the store it was made from
// changes or is removed (it was wrong, so it must not stay taken).
function game_id_for($storeIds) {
    global $STORES;
    $order = array_merge(array_keys($STORES), array_diff(array_keys($storeIds), array_keys($STORES)));
    foreach ($order as $store) {
        if (isset($storeIds[$store]) && $storeIds[$store] !== '') return $store . ':' . $storeIds[$store];
    }
    return null;
}

// The id to save for a game being updated from $oldId with $storeIds.
function updated_game_id($oldId, $storeIds) {
    $parts = explode(':', (string)$oldId, 2);
    if (count($parts) === 2 && isset($storeIds[$parts[0]]) && (string)$storeIds[$parts[0]] === $parts[1]) return $oldId;
    return game_id_for($storeIds);
}

// The game (other than $exceptId) that already has $id, or null.
function game_with_id($games, $id, $exceptId = null) {
    foreach ($games as $g) {
        $gid = (string)($g['id'] ?? '');
        if ($gid === $id && $gid !== $exceptId) return $g;
    }
    return null;
}

// Download counts the plugin reports (see POST /api/stats/download in ../index.php):
// {"steam:367520": 42, …}, keyed by game id.
function load_download_counts() {
    $content = @file_get_contents(__DIR__ . '/../stats/downloads.json');
    $counts = $content !== false ? json_decode($content, true) : null;
    return is_array($counts) ? $counts : [];
}

// Store identifiers from the form, in $STORES order. Identifiers of stores
// the form doesn't know (added by hand to the JSON) are kept from $previous.
function collect_store_ids($previous = []) {
    global $STORES;
    $raw = is_array($_POST['storeIds'] ?? null) ? $_POST['storeIds'] : [];
    $ids = [];
    foreach (array_keys($STORES) as $store) {
        $val = trim((string)($raw[$store] ?? ''));
        if ($val !== '') $ids[$store] = $val;
    }
    foreach ($previous as $store => $val) {
        if (!isset($STORES[$store]) && $val !== '') $ids[$store] = (string)$val;
    }
    return $ids;
}

// URLs whose checksum could not be computed during this request.
$checksumErrors = [];

function collect_installers() {
    global $checksumErrors;
    $raw = $_POST['installers'] ?? [];
    if (!is_array($raw)) return [];
    $installers = [];
    $cache = []; // several installers often share the same URL
    foreach ($raw as $inst) {
        if (!is_array($inst)) continue;
        // Skip blank installers (no label and no url)
        if (trim($inst['label'] ?? '') === '' && trim($inst['url'] ?? '') === '') continue;
        $url = trim($inst['url'] ?? '');
        $checksum = '';
        if ($url !== '') {
            if (!array_key_exists($url, $cache)) $cache[$url] = compute_checksum($url);
            if ($cache[$url] === null) {
                $checksumErrors[$url] = true;
            } else {
                $checksum = $cache[$url];
            }
        }
        $installers[] = [
            'type'                   => trim($inst['type'] ?? 'shell'),
            'label'                  => trim($inst['label'] ?? ''),
            'description'            => trim($inst['description'] ?? ''),
            'url'                    => $url,
            'checksum'               => $checksum,
            'command'                => trim($inst['command'] ?? ''),
            'postInstallInstructions'=> trim($inst['postInstallInstructions'] ?? ''),
            'platforms'              => array_values(array_intersect(array_keys($GLOBALS['PLATFORMS']),
                                            is_array($inst['platforms'] ?? null) ? $inst['platforms'] : [])),
        ];
    }
    return $installers;
}

$error = '';
$success = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';
    $games = load_games();

    if ($action === 'delete') {
        $id = (string)($_POST['id'] ?? '');
        $games = array_filter($games, fn($g) => (string)($g['id'] ?? '') !== $id);
        save_games($games);
        header('Location: games.php?source=' . $sourceIndex . '&msg=' . urlencode("Jokoa ezabatuta."));
        exit;

    } elseif ($action === 'add' || $action === 'update') {
        @set_time_limit(0); // downloading installers to checksum them can take a while
        $previousIds = [];
        $updId = null;
        if ($action === 'update') {
            $updId = (string)($_POST['id'] ?? '');
            foreach ($games as $g) if ((string)($g['id'] ?? '') === $updId) { $previousIds = game_store_ids($g); break; }
        }
        $storeIds = collect_store_ids($previousIds);
        $game = [
            'storeIds'    => $storeIds ?: new stdClass(),
            'title'       => trim($_POST['title'] ?? ''),
            'official'    => isset($_POST['official']),
            'dlc'         => isset($_POST['dlc']),
            'demo'        => isset($_POST['demo']),
            'author'      => trim($_POST['author'] ?? ''),
            'instructions'=> trim($_POST['instructions'] ?? ''),
            'installers'  => collect_installers(),
            'lastUpdated' => trim($_POST['lastUpdated'] ?? date('Y-m-d')),
        ];

        $gameId = !$storeIds ? null : ($action === 'update' ? updated_game_id($updId, $storeIds) : game_id_for($storeIds));
        $sameId = $gameId !== null ? game_with_id($games, $gameId, $updId) : null;

        if (!$storeIds || $checksumErrors || $sameId) {
            // Do not save: re-render the form with the submitted data and the error.
            $error = !$storeIds
                ? "Ez da gorde. Gutxienez denda bateko IDa behar da (Steam, GOG…)."
                : ($sameId
                    ? "Ez da gorde. Badago $gameId IDa duen beste joko bat fitxategi honetan: " . ($sameId['title'] ?? '') . "."
                    : "Ez da gorde. Ezin izan da fitxategia deskargatu checksum-a kalkulatzeko: "
                      . implode(', ', array_keys($checksumErrors)));
            $failedGame = $game;
            if ($action === 'update') $failedGame['id'] = $updId;
            $failedIsUpdate = ($action === 'update');
        } elseif ($action === 'add') {
            $game['id'] = $gameId;
            $games[] = $game;
            $success = "Jokoa gehituta (id: $gameId).";
        } else {
            $game['id'] = $gameId;
            foreach ($games as &$g) {
                if ((string)($g['id'] ?? '') === $updId) { $g = $game; break; }
            }
            unset($g);
            $success = $gameId === $updId
                ? "Jokoa eguneratuta."
                : "Jokoa eguneratuta. IDa aldatu da ($updId → $gameId): deskargak zerotik kontatuko dira.";
        }

        if ($storeIds && !$checksumErrors && !$sameId) {
            save_games($games);
            header('Location: games.php?source=' . $sourceIndex . '&msg=' . urlencode($success));
            exit;
        }
    }
}

$games = load_games();
usort($games, fn($a, $b) => strnatcasecmp($a['title'] ?? '', $b['title'] ?? ''));
$downloadCounts = load_download_counts();

$editGame = null;
if (isset($_GET['edit'])) {
    $editId = (string)$_GET['edit'];
    foreach ($games as $g) {
        if ((string)($g['id'] ?? '') === $editId) { $editGame = $g; break; }
    }
}

// $editGame decides add/update mode; $formGame holds the values shown in the form.
$formGame = $editGame;
if (isset($failedGame)) {
    $formGame = $failedGame;
    $editGame = $failedIsUpdate ? $failedGame : null;
}

$msg = htmlspecialchars($_GET['msg'] ?? '');
$err = htmlspecialchars($error);

// Installers for the current form, as JSON for JS
$formInstallers = json_encode(is_array($formGame) ? ($formGame['installers'] ?? []) : [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT);
?>
<!DOCTYPE html>
<html lang="eu">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Jokoen kudeaketa</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,600..800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap">
<link rel="stylesheet" href="admin.css?v=7">
</head>
<body>

<nav class="topnav" aria-label="Administrazioa">
  <div class="wrap">
    <a class="brand" href="games.php">Ez Deck <span>13</span><small>admin</small></a>
    <ul>
      <li><a href="games.php" aria-current="page">Jokoak</a></li>
      <li><a href="hub.php">Hubak</a></li>
      <li><a href="instalazio-sortzailea.php">Script sortzailea</a></li>
      <li><a href="egitekoak.php">Egitekoak</a></li>
    </ul>
  </div>
</nav>

<header class="page-head">
  <div class="wrap">
    <p class="eyebrow">Administrazioa · jokoak</p>
    <h1>Jokoen kudeaketa</h1>
  </div>
</header>

<main class="wrap">

<?php if ($msg): ?><div class="msg-ok"><?= $msg ?></div><?php endif; ?>
<?php if ($err): ?><div class="msg-err"><?= $err ?></div><?php endif; ?>

<!-- SOURCE SELECTOR -->
<div class="card">
  <?php if ($sources): ?>
    <div class="field" style="max-width: 640px; margin-bottom: 0;">
      <label>Iturria (hub-ofiziala.json)</label>
      <select onchange="window.location.href = 'games.php?source=' + this.value">
        <?php foreach ($sources as $i => $src): ?>
          <option value="<?= $i ?>" <?= $i === $sourceIndex ? 'selected' : '' ?>>
            <?= htmlspecialchars(source_filename($src) ?: $src) ?>
          </option>
        <?php endforeach; ?>
      </select>
    </div>
    <?php if (!$sourceFilename): ?>
      <p class="warn">Hautatutako iturria (<?= htmlspecialchars($sourceUrl) ?>) ez da fitxategi lokal baliogarria; "games.json" erakusten ari da ordez.</p>
    <?php endif; ?>
  <?php else: ?>
    <p class="warn">Ez da iturririk aurkitu hub-ofiziala.json fitxategian. "games.json" erakusten ari da lehenetsita.</p>
  <?php endif; ?>
</div>

<!-- ADD / EDIT FORM -->
<details class="card form-card"<?= ($editGame || isset($failedGame)) ? ' open' : '' ?>>
  <summary><h2><?= $editGame ? 'Jokoa editatu (id: ' . htmlspecialchars($editGame['id']) . ')' : 'Joko berria gehitu' ?></h2></summary>
  <form method="POST" action="games.php" id="game-form">
    <input type="hidden" name="action" value="<?= $editGame ? 'update' : 'add' ?>">
    <input type="hidden" name="source" value="<?= $sourceIndex ?>">
    <?php if ($editGame): ?>
      <input type="hidden" name="id" value="<?= htmlspecialchars($editGame['id']) ?>">
    <?php endif; ?>

    <div class="field game-search">
      <label for="game-title">Jokoaren izena</label>
      <div class="combo">
        <input type="text" id="game-title" name="title" value="<?= htmlspecialchars($formGame['title'] ?? '') ?>" required
               autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false"
               aria-controls="game-suggestions" placeholder="Idatzi izena Steam-en bilatzeko…">
        <ul id="game-suggestions" class="suggestions" role="listbox" aria-label="Steam-eko jokoak" hidden></ul>
      </div>
      <p class="hint" id="game-lookup-status" aria-live="polite">Idazten duzun bitartean Steam-eko jokoak proposatuko dira; bat aukeratuz gero, denden IDak bilatu eta beteko dira.</p>
    </div>

    <?php $formStoreIds = is_array($formGame) ? game_store_ids($formGame) : []; ?>
    <div class="field">
      <label>Denden IDak *</label>
      <div class="row">
        <?php foreach ($STORES as $store => [$name, $what, $example]): ?>
          <div class="field">
            <div class="store-label">
              <label for="store-<?= $store ?>"><?= $name ?></label>
              <?php if (isset($STORE_HELP[$store])): [$helpTitle, $helpBody] = $STORE_HELP[$store]; ?>
                <div class="help">
                  <button type="button" class="help-btn" aria-label="<?= htmlspecialchars($helpTitle) ?>" aria-describedby="help-<?= $store ?>">
                    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>
                  </button>
                  <div class="help-panel" id="help-<?= $store ?>">
                    <p class="help-title"><?= htmlspecialchars($helpTitle) ?></p>
                    <?= $helpBody ?>
                  </div>
                </div>
              <?php endif; ?>
            </div>
            <input type="text" id="store-<?= $store ?>" name="storeIds[<?= $store ?>]" class="mono store-id"
                   value="<?= htmlspecialchars($formStoreIds[$store] ?? '') ?>">
            <p class="store-status" id="store-status-<?= $store ?>"></p>
          </div>
        <?php endforeach; ?>
      </div>
      <p class="hint">* Gutxienez bat beharrezkoa da.</p>
    </div>

    <div class="row">
      <div class="field">
        <label>Egilea</label>
        <input type="text" name="author" value="<?= htmlspecialchars($formGame['author'] ?? '') ?>">
      </div>
      <div class="field">
        <label>Azken eguneratzea</label>
        <input type="date" name="lastUpdated" value="<?= htmlspecialchars($formGame['lastUpdated'] ?? date('Y-m-d')) ?>">
      </div>
    </div>

    <div class="field">
      <label>Ezaugarriak</label>
      <div class="check-group">
        <label><input type="checkbox" name="official" <?= !empty($formGame['official']) ? 'checked' : '' ?>> Itzulpen ofiziala</label>
        <label><input type="checkbox" name="dlc"      <?= !empty($formGame['dlc'])      ? 'checked' : '' ?>> DLCa</label>
        <label><input type="checkbox" name="demo"     <?= !empty($formGame['demo'])     ? 'checked' : '' ?>> Demoa</label>
      </div>
    </div>

    <div class="field">
      <label>Argibideak</label>
      <textarea name="instructions" rows="2"><?= htmlspecialchars($formGame['instructions'] ?? '') ?></textarea>
    </div>

    <!-- INSTALLERS -->
    <div class="field">
      <label>Instalatzaileak</label>
      <div id="installers-list"></div>
      <button type="button" class="btn btn-add btn-small" onclick="addInstaller()">+ Instalatzaile berria</button>
    </div>

    <div class="form-actions">
      <button type="submit" class="btn btn-primary"><?= $editGame ? 'Eguneratu' : 'Gehitu' ?></button>
      <?php if ($editGame): ?>
        <a href="games.php?source=<?= $sourceIndex ?>" class="btn btn-secondary">Utzi</a>
      <?php endif; ?>
    </div>
  </form>
</details>

<!-- GAMES LIST -->
<div class="card">
  <h2>Jokoen zerrenda <span class="count" id="games-count"><?= count($games) ?></span></h2>
  <div class="filter-bar">
    <input type="search" id="filter-text" placeholder="Bilatu izena, dendako IDa, egilea…" aria-label="Bilatu">
    <select id="filter-flag" aria-label="Ezaugarria">
      <option value="">Ezaugarri guztiak</option>
      <option value="official">Ofizialak</option>
      <option value="unofficial">Ez ofizialak</option>
      <option value="dlc">DLCak</option>
      <option value="demo">Demoak</option>
      <option value="noinst">Instalatzailerik gabe</option>
    </select>
    <select id="filter-platform" aria-label="Plataforma">
      <option value="">Plataforma guztiak</option>
      <?php foreach ($PLATFORMS as $key => $name): ?>
        <option value="<?= $key ?>"><?= $key ?> (<?= htmlspecialchars($name) ?>)</option>
      <?php endforeach; ?>
    </select>
  </div>
  <p class="installer-empty" id="filter-empty" hidden>Ez dago iragazkiarekin bat datorren jokorik.</p>
  <div class="table-wrap">
  <table>
    <thead>
      <tr>
        <th>Titulua</th>
        <th>Dendak</th>
        <th>Egilea</th>
        <th>Ofi.</th>
        <th>Plataformak</th>
        <th>Noiz eguner.</th>
        <th title="Pluginak deskargatu dituen instalatzaileak, instalatzaile guztienak batera">Desk.</th>
        <th>Ekintzak</th>
      </tr>
    </thead>
    <tbody>
    <?php foreach ($games as $g):
        $gPlatforms = [];
        foreach ($g['installers'] ?? [] as $inst) $gPlatforms = array_merge($gPlatforms, installer_platforms($inst));
        $gPlatforms = array_values(array_intersect(array_keys($PLATFORMS), $gPlatforms));
        $flags = array_filter([
            !empty($g['official']) ? 'official' : 'unofficial',
            !empty($g['dlc']) ? 'dlc' : '',
            !empty($g['demo']) ? 'demo' : '',
            empty($g['installers']) ? 'noinst' : '',
        ]);
        $gStoreIds = game_store_ids($g);
        // $STORES order first (Steam, GOG, Epic, itch.io), then stores the form doesn't know
        $gStoreIds = array_merge(array_intersect_key(array_flip(array_keys($STORES)), $gStoreIds), $gStoreIds);
        $search = implode(' ', array_merge([$g['id'] ?? '', $g['title'] ?? '', $g['author'] ?? ''], array_values($gStoreIds), array_keys($gStoreIds)));
    ?>
      <tr data-search="<?= htmlspecialchars($search) ?>"
          data-flags="<?= implode(' ', $flags) ?>"
          data-platforms="<?= implode(' ', $gPlatforms) ?>">
        <td><?= htmlspecialchars($g['title'] ?? '') ?></td>
        <td class="platforms"><?php foreach ($gStoreIds as $store => $sid): ?><span class="badge badge-platform" data-tip="<?= htmlspecialchars($sid) ?>"><?= htmlspecialchars($STORES[$store][0] ?? $store) ?></span><?php endforeach; ?></td>
        <td><?= htmlspecialchars($g['author'] ?? '') ?></td>
        <td><?= !empty($g['official']) ? '<span class="badge badge-yes">bai</span>' : '<span class="badge">ez</span>' ?></td>
        <td class="platforms"><?php foreach ($gPlatforms as $pl): ?><span class="badge badge-platform"><?= $pl ?></span><?php endforeach; ?></td>
        <td class="mono"><?= htmlspecialchars($g['lastUpdated'] ?? '') ?></td>
        <td class="num"><?= (int)($downloadCounts[$g['id'] ?? ''] ?? 0) ?></td>
        <td class="actions">
          <a href="games.php?source=<?= $sourceIndex ?>&edit=<?= urlencode($g['id'] ?? '') ?>" class="btn btn-secondary btn-icon" title="Editatu" aria-label="Editatu"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></a>
          <form method="POST" action="games.php" onsubmit="return confirm('Ziur zaude?')">
            <input type="hidden" name="action" value="delete">
            <input type="hidden" name="source" value="<?= $sourceIndex ?>">
            <input type="hidden" name="id" value="<?= htmlspecialchars($g['id'] ?? '') ?>">
            <button type="submit" class="btn btn-danger btn-icon" title="Ezabatu" aria-label="Ezabatu"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg></button>
          </form>
        </td>
      </tr>
    <?php endforeach; ?>
    </tbody>
  </table>
  </div>
</div>

<script>
const INITIAL_INSTALLERS = <?= $formInstallers ?>;
const PLATFORMS = <?= json_encode($PLATFORMS, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;
let installerCount = 0;

function installerLabel(inst) {
    return inst.label || inst.url || '(instalatzaile berria)';
}

function addInstaller(data) {
    const list = document.getElementById('installers-list');
    const idx = installerCount++;
    const d = data || {};
    // New installer: linux-x64. Saved one without platforms: both Linux (what the plugin assumes).
    let platforms = Array.isArray(d.platforms) && d.platforms.length ? d.platforms.slice()
                  : (data ? ['linux-x64', 'linux-arm64'] : ['linux-x64']);
    if (platforms.includes('linux-any')) platforms.push('linux-x64', 'linux-arm64');
    const platformChecks = Object.entries(PLATFORMS).map(([key, name]) => `
              <label><input type="checkbox" name="installers[${idx}][platforms][]" value="${key}"
                     ${platforms.includes(key) ? 'checked' : ''}> <code>${key}</code> ${escHtml(name)}</label>`).join('');

    const block = document.createElement('div');
    block.className = 'installer-block';
    block.id = 'installer-' + idx;

    block.innerHTML = `
      <div class="installer-header" onclick="toggleInstaller(${idx})">
        <span class="handle" id="installer-label-${idx}">${escHtml(installerLabel(d))}</span>
        <button type="button" class="btn btn-danger btn-icon" onclick="removeInstaller(event, ${idx})" title="Ezabatu" aria-label="Ezabatu"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg></button>
        <span class="toggle-icon" id="installer-icon-${idx}">▲</span>
      </div>
      <div class="installer-body" id="installer-body-${idx}">
        <div class="row">
          <div class="field">
            <label>Mota</label>
            <select name="installers[${idx}][type]">
              <option value="shell" ${(d.type||'shell')==='shell'?'selected':''}>shell</option>
              <option value="app" ${d.type==='app'?'selected':''}>app (exekutagarria, GUI)</option>
            </select>
          </div>
          <div class="field" style="flex:3">
            <label>Etiketa</label>
            <input type="text" name="installers[${idx}][label]" value="${escAttr(d.label||'')}"
                   oninput="updateInstallerLabel(${idx}, this.value)" placeholder="Instalatu gaztelania ordezkatuta">
          </div>
        </div>
        <div class="field platforms-field">
          <label>Plataformak</label>
          <div class="check-group">${platformChecks}
          </div>
          <p class="hint">Non exekuta daiteke instalatzailea? Markatu dagozkion guztiak; gailu horietan bakarrik agertuko da.<br>
            <code>linux-x64</code>: GNU/Linux banaketa arruntak (ordenagailuak) eta Steam Deck.<br>
            <code>linux-arm64</code>: gailu mugikorrak (adb. Android telefonoak, DroidDeck bidez).<br>
            <code>windows-x64</code>: Windows.<br>
            Bash script hutsa bada, bi Linux aukerak markatu. Programa exekutagarri bat deskargatzen badu (adb. ItzulTool), markatu programa horren bertsioa duten plataformak bakarrik.</p>
        </div>
        <div class="field">
          <label>Deskribapena</label>
          <input type="text" name="installers[${idx}][description]" value="${escAttr(d.description||'')}"
                 placeholder="Ordezkatu gaztelaniazko bertsioa">
        </div>
        <div class="field">
          <label>URLa</label>
          <input type="text" name="installers[${idx}][url]" value="${escAttr(d.url||'')}"
                 placeholder="https://ibaios.eus/itzulpenak/.../script.sh">
          <div class="checksum">SHA-256: ${d.checksum ? escHtml(d.checksum) : '(gordetzean kalkulatuko da)'}</div>
        </div>
        <div class="field">
          <label>Komandoa</label>
          <input type="text" name="installers[${idx}][command]" value="${escAttr(d.command||'')}"
                 placeholder="bash ./script.sh es \$(gamedir)/Data">
        </div>
        <div class="field">
          <label>Instalatu ondorengo argibideak</label>
          <textarea name="installers[${idx}][postInstallInstructions]" rows="3">${escHtml(d.postInstallInstructions||'')}</textarea>
        </div>
      </div>
    `;

    list.appendChild(block);
}

function removeInstaller(event, idx) {
    event.stopPropagation();
    const block = document.getElementById('installer-' + idx);
    if (block) block.remove();
}

function toggleInstaller(idx) {
    const body = document.getElementById('installer-body-' + idx);
    const icon = document.getElementById('installer-icon-' + idx);
    if (!body) return;
    const collapsed = body.classList.toggle('collapsed');
    icon.textContent = collapsed ? '▼' : '▲';
}

function updateInstallerLabel(idx, value) {
    const lbl = document.getElementById('installer-label-' + idx);
    if (lbl) lbl.textContent = value || '(instalatzaile berria)';
}

function escHtml(str) {
    return String(str)
        .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
        .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function escAttr(str) {
    return String(str).replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

// Every installer must say where it runs
document.getElementById('game-form').addEventListener('submit', e => {
    for (const block of document.querySelectorAll('#installers-list .installer-block')) {
        if (!block.querySelector('.platforms-field input:checked')) {
            e.preventDefault();
            const body = block.querySelector('.installer-body');
            if (body.classList.contains('collapsed')) toggleInstaller(Number(block.id.replace('installer-', '')));
            block.scrollIntoView({ behavior: 'smooth', block: 'center' });
            alert('Instalatzaile bakoitzak plataforma bat behintzat izan behar du.');
            return;
        }
    }
});

// Render existing installers on page load
INITIAL_INSTALLERS.forEach(inst => addInstaller(inst));

// ── Game name: Steam suggestions, then the IDs in every store ──
// Store fields are only filled when empty or filled by an earlier choice
// (data-auto); an ID typed by hand is never overwritten.
(function () {
    const form = document.getElementById('game-form');
    const input = document.getElementById('game-title');
    const list = document.getElementById('game-suggestions');
    const status = document.getElementById('game-lookup-status');
    const OTHER_STORES = ['gog', 'epic', 'itchio'];
    let timer = null, searchCtrl = null, lookupCtrl = null;
    let results = [], active = -1;

    const field = store => document.getElementById('store-' + store);
    const storeStatus = store => document.getElementById('store-status-' + store);

    function setStoreStatus(store, text, kind) {
        const el = storeStatus(store);
        el.textContent = text;
        el.className = 'store-status' + (kind ? ' is-' + kind : '');
    }

    function fillStore(store, id, source) {
        const el = field(store);
        const current = el.value.trim();
        if (current === '' || el.dataset.auto === '1') {
            el.value = id;
            el.dataset.auto = '1';
            setStoreStatus(store, '✓ ' + source, 'found');
        } else if (current === id) {
            setStoreStatus(store, '✓ Bat dator (' + source + ')', 'found');
        } else {
            const st = storeStatus(store);
            st.className = 'store-status is-conflict';
            st.textContent = 'Aurkitua: ' + id + ' (' + source + ') ';
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn btn-secondary btn-small';
            btn.textContent = 'Ordeztu';
            btn.addEventListener('click', () => { el.dataset.auto = ''; fillStore(store, id, source); });
            st.appendChild(btn);
        }
    }

    function clearStore(store, text) {
        const el = field(store);
        if (el.dataset.auto === '1') { el.value = ''; el.dataset.auto = ''; }
        setStoreStatus(store, text, 'missing');
    }

    // Typing an ID by hand makes it the user's own.
    document.querySelectorAll('input.store-id').forEach(el => el.addEventListener('input', () => {
        el.dataset.auto = '';
        setStoreStatus(el.id.replace('store-', ''), '', '');
    }));

    // ── Suggestion list ──
    function openList() { list.hidden = false; input.setAttribute('aria-expanded', 'true'); }
    function closeList() {
        list.hidden = true;
        input.setAttribute('aria-expanded', 'false');
        input.removeAttribute('aria-activedescendant');
        active = -1;
    }
    function note(text) {
        results = []; active = -1;
        list.innerHTML = '<li class="suggestion-note">' + escHtml(text) + '</li>';
        openList();
    }

    function render() {
        if (!results.length) { note('Ez da jokorik aurkitu Steam-en.'); return; }
        list.innerHTML = results.map((r, i) => `
          <li id="suggestion-${i}" role="option" aria-selected="false" data-index="${i}">
            ${r.image ? `<img src="${escAttr(r.image)}" alt="" loading="lazy">` : '<span class="no-img"></span>'}
            <span class="s-text">
              <span class="s-name">${escHtml(r.name)}</span>
              <span class="s-dev">${r.developers.length ? escHtml(r.developers.join(', ')) : '(garatzailea ezezaguna)'}</span>
            </span>
            <span class="s-id">${escHtml(r.steam)}</span>
          </li>`).join('');
        active = -1;
        openList();
    }

    function setActive(i) {
        const options = list.querySelectorAll('[role=option]');
        if (!options.length) return;
        active = (i + options.length) % options.length;
        options.forEach((o, n) => o.setAttribute('aria-selected', n === active ? 'true' : 'false'));
        input.setAttribute('aria-activedescendant', options[active].id);
        options[active].scrollIntoView({ block: 'nearest' });
    }

    async function search(q) {
        if (searchCtrl) searchCtrl.abort();
        searchCtrl = new AbortController();
        note('Steam-en bilatzen…');
        try {
            const res = await fetch('dendak-bilatu.php?q=' + encodeURIComponent(q), { signal: searchCtrl.signal });
            const data = await res.json();
            if (input.value.trim() !== q) return;
            if (!data.ok) throw new Error(data.error);
            results = data.results || [];
            render();
        } catch (e) {
            if (e.name !== 'AbortError') note('Ezin izan da Steam-en bilatu.');
        }
    }

    input.addEventListener('input', () => {
        clearTimeout(timer);
        const q = input.value.trim();
        if (q.length < 2) { if (searchCtrl) searchCtrl.abort(); closeList(); return; }
        timer = setTimeout(() => search(q), 350);
    });

    input.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            if (list.hidden && results.length) openList();
            if (list.hidden) return;
            e.preventDefault();
            setActive(e.key === 'ArrowDown' ? active + 1 : (active < 0 ? -1 : active - 1));
        } else if (e.key === 'Enter' && !list.hidden && active >= 0) {
            e.preventDefault(); // choose, don't submit the form
            choose(results[active]);
        } else if (e.key === 'Escape' && !list.hidden) {
            e.preventDefault();
            closeList();
        }
    });
    input.addEventListener('blur', () => closeList());

    // mousedown would blur the input (closing the list) before click
    list.addEventListener('mousedown', e => e.preventDefault());
    list.addEventListener('click', e => {
        const li = e.target.closest('[role=option]');
        if (li) choose(results[Number(li.dataset.index)]);
    });

    // ── Choosing a game ──
    async function choose(r) {
        if (!r) return;
        clearTimeout(timer);
        if (searchCtrl) searchCtrl.abort();
        closeList();
        input.value = r.name;
        fillStore('steam', r.steam, 'Steam');
        OTHER_STORES.forEach(s => setStoreStatus(s, 'Bilatzen…', 'busy'));
        status.textContent = r.name + ': beste dendetako IDak bilatzen…';

        if (lookupCtrl) lookupCtrl.abort();
        lookupCtrl = new AbortController();
        try {
            const res = await fetch('dendak-bilatu.php?steam=' + encodeURIComponent(r.steam), { signal: lookupCtrl.signal });
            const data = await res.json();
            if (!data.ok) throw new Error(data.error);
            const g = data.game;
            OTHER_STORES.forEach(s => g.ids[s] ? fillStore(s, g.ids[s].id, g.ids[s].source) : clearStore(s, 'Ez da aurkitu'));

            const notes = [];
            if (g.type === 'dlc' || g.type === 'demo') {
                const box = form.querySelector(`input[name=${g.type}]`);
                if (!box.checked) { box.checked = true; notes.push((g.type === 'dlc' ? 'DLC' : 'Demo') + ' markatuta (Steam-eko mota).'); }
            }
            status.innerHTML = '<b>' + escHtml(g.name) + '</b>'
                + (g.developers.length ? ' · ' + escHtml(g.developers.join(', ')) : '')
                + ' · <a href="https://store.steampowered.com/app/' + encodeURIComponent(g.steam) + '/" target="_blank" rel="noopener">Steam</a>'
                + (g.pcgw ? ' · <a href="' + escAttr(g.pcgw) + '" target="_blank" rel="noopener">PCGamingWiki</a>' : '')
                + (notes.length ? '<br>' + escHtml(notes.join(' ')) : '');
        } catch (e) {
            if (e.name === 'AbortError') return;
            OTHER_STORES.forEach(s => setStoreStatus(s, '', ''));
            status.textContent = 'Ezin izan dira beste dendetako IDak bilatu' + (e.message ? ': ' + e.message : '.');
        }
    }
})();

// ── Games list filter (kept across reloads, e.g. after saving) ──
(function () {
    const text = document.getElementById('filter-text');
    const flag = document.getElementById('filter-flag');
    const platform = document.getElementById('filter-platform');
    const rows = Array.from(document.querySelectorAll('table tbody tr'));
    for (const row of rows) row.dataset.search = row.dataset.search.toLowerCase();
    const count = document.getElementById('games-count');
    const empty = document.getElementById('filter-empty');
    const KEY = 'ezdeck13-admin-filter';

    function apply() {
        const words = text.value.toLowerCase().split(/\s+/).filter(Boolean);
        let shown = 0;
        for (const row of rows) {
            const ok = words.every(w => row.dataset.search.includes(w))
                && (!flag.value || row.dataset.flags.split(' ').includes(flag.value))
                && (!platform.value || row.dataset.platforms.split(' ').includes(platform.value));
            row.hidden = !ok;
            if (ok) shown++;
        }
        count.textContent = shown === rows.length ? rows.length : shown + ' / ' + rows.length;
        empty.hidden = shown > 0 || rows.length === 0;
        try { sessionStorage.setItem(KEY, JSON.stringify({ t: text.value, f: flag.value, p: platform.value })); } catch {}
    }

    try {
        const saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
        if (saved) { text.value = saved.t || ''; flag.value = saved.f || ''; platform.value = saved.p || ''; }
    } catch {}
    [text, flag, platform].forEach(el => el.addEventListener('input', apply));
    apply();
})();

// Help panels ("?" next to each store's ID): open leftwards when there's
// no room for them on the right. Escape closes a panel opened with the keyboard.
document.querySelectorAll('.help').forEach(help => {
    const place = () => {
        const width = Math.min(380, window.innerWidth - 32);
        help.classList.toggle('align-right', help.getBoundingClientRect().left + width > window.innerWidth - 16);
    };
    help.addEventListener('mouseenter', place);
    help.addEventListener('focusin', place);
    help.addEventListener('keydown', e => { if (e.key === 'Escape') document.activeElement.blur(); });
});

// Tooltip for [data-tip] (the store's id on each store label in the list).
// Fixed position, so .table-wrap's scrolling box doesn't cut it off.
(function () {
    const tip = document.createElement('div');
    tip.className = 'tooltip';
    tip.hidden = true;
    document.body.appendChild(tip);

    document.addEventListener('mouseover', e => {
        const el = e.target.closest('[data-tip]');
        if (!el) { tip.hidden = true; return; }
        tip.textContent = el.dataset.tip;
        tip.hidden = false;
        const r = el.getBoundingClientRect(), t = tip.getBoundingClientRect();
        const left = Math.min(Math.max(4, r.left + r.width / 2 - t.width / 2), window.innerWidth - t.width - 4);
        const top = r.top - t.height - 6 >= 4 ? r.top - t.height - 6 : r.bottom + 6; // above, or below if no room
        tip.style.left = left + 'px';
        tip.style.top = top + 'px';
    });
    window.addEventListener('scroll', () => { tip.hidden = true; }, true);
})();
</script>

</main>

</body>
</html>
