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

function next_id($games) {
    $maxId = 0;
    foreach ($games as $g) {
        if (isset($g['id']) && $g['id'] > $maxId) $maxId = $g['id'];
    }
    return $maxId + 1;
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
    'epic'   => ['Epic',     'catalog item ID', '1e6af8b98bb644d7ac51fc810bc36d85'],
    'humble' => ['Humble',   'dendako slug-a',  'hollow-knight'],
    'itchio' => ['itch.io',  'game ID',         '2295033'],
];

// The game's store identifiers. Old entries only have "steamId".
function game_store_ids($g) {
    $ids = is_array($g['storeIds'] ?? null) ? $g['storeIds'] : [];
    if (!isset($ids['steam']) && !empty($g['steamId'])) $ids = ['steam' => (string)$g['steamId']] + $ids;
    return $ids;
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
        $id = (int)($_POST['id'] ?? 0);
        $games = array_filter($games, fn($g) => $g['id'] !== $id);
        save_games($games);
        header('Location: games.php?source=' . $sourceIndex . '&msg=' . urlencode("Jokoa ezabatuta."));
        exit;

    } elseif ($action === 'add' || $action === 'update') {
        @set_time_limit(0); // downloading installers to checksum them can take a while
        $previousIds = [];
        if ($action === 'update') {
            $updId = (int)($_POST['id'] ?? 0);
            foreach ($games as $g) if (($g['id'] ?? null) === $updId) { $previousIds = game_store_ids($g); break; }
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

        if (!$storeIds || $checksumErrors) {
            // Do not save: re-render the form with the submitted data and the error.
            $error = !$storeIds
                ? "Ez da gorde. Gutxienez denda bateko IDa behar da (Steam, GOG…)."
                : "Ez da gorde. Ezin izan da fitxategia deskargatu checksum-a kalkulatzeko: "
                  . implode(', ', array_keys($checksumErrors));
            $failedGame = $game;
            if ($action === 'update') $failedGame['id'] = (int)($_POST['id'] ?? 0);
            $failedIsUpdate = ($action === 'update');
        } elseif ($action === 'add') {
            $game['id'] = next_id($games);
            $games[] = $game;
            $success = "Jokoa gehituta (id: {$game['id']}).";
        } else {
            $id = (int)($_POST['id'] ?? 0);
            $game['id'] = $id;
            foreach ($games as &$g) {
                if ($g['id'] === $id) { $g = $game; break; }
            }
            unset($g);
            $success = "Jokoa eguneratuta.";
        }

        if ($storeIds && !$checksumErrors) {
            save_games($games);
            header('Location: games.php?source=' . $sourceIndex . '&msg=' . urlencode($success));
            exit;
        }
    }
}

$games = load_games();
usort($games, fn($a, $b) => ($a['id'] ?? 0) <=> ($b['id'] ?? 0));

$editGame = null;
if (isset($_GET['edit'])) {
    $editId = (int)$_GET['edit'];
    foreach ($games as $g) {
        if ($g['id'] === $editId) { $editGame = $g; break; }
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
<link rel="stylesheet" href="admin.css?v=6">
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
  <summary><h2><?= $editGame ? 'Jokoa editatu (id: ' . $editGame['id'] . ')' : 'Joko berria gehitu' ?></h2></summary>
  <form method="POST" action="games.php" id="game-form">
    <input type="hidden" name="action" value="<?= $editGame ? 'update' : 'add' ?>">
    <input type="hidden" name="source" value="<?= $sourceIndex ?>">
    <?php if ($editGame): ?>
      <input type="hidden" name="id" value="<?= $editGame['id'] ?>">
    <?php endif; ?>

    <?php $formStoreIds = is_array($formGame) ? game_store_ids($formGame) : []; ?>
    <div class="field">
      <label>Denden IDak (storeIds)</label>
      <div class="row">
        <?php foreach ($STORES as $store => [$name, $what, $example]): ?>
          <div class="field">
            <label for="store-<?= $store ?>"><?= $name ?> <small>(<?= $what ?>)</small></label>
            <input type="text" id="store-<?= $store ?>" name="storeIds[<?= $store ?>]" class="mono"
                   value="<?= htmlspecialchars($formStoreIds[$store] ?? '') ?>" placeholder="<?= htmlspecialchars($example) ?>">
          </div>
        <?php endforeach; ?>
      </div>
      <p class="hint">Gutxienez bat. Deck-eko pluginak Steam-ekoa erabiltzen du.</p>
    </div>

    <div class="row">
      <div class="field">
        <label>Titulua</label>
        <input type="text" name="title" value="<?= htmlspecialchars($formGame['title'] ?? '') ?>" required>
      </div>
      <div class="field">
        <label>Egilea</label>
        <input type="text" name="author" value="<?= htmlspecialchars($formGame['author'] ?? '') ?>">
      </div>
      <div class="field">
        <label>Azken eguneraketa</label>
        <input type="date" name="lastUpdated" value="<?= htmlspecialchars($formGame['lastUpdated'] ?? date('Y-m-d')) ?>">
      </div>
    </div>

    <div class="field">
      <label>Ezaugarriak</label>
      <div class="check-group">
        <label><input type="checkbox" name="official" <?= !empty($formGame['official']) ? 'checked' : '' ?>> Official</label>
        <label><input type="checkbox" name="dlc"      <?= !empty($formGame['dlc'])      ? 'checked' : '' ?>> DLC</label>
        <label><input type="checkbox" name="demo"     <?= !empty($formGame['demo'])     ? 'checked' : '' ?>> Demo</label>
      </div>
    </div>

    <div class="field">
      <label>Argibideak (instructions)</label>
      <textarea name="instructions" rows="2"><?= htmlspecialchars($formGame['instructions'] ?? '') ?></textarea>
    </div>

    <!-- INSTALLERS -->
    <div class="field">
      <label>Instalatzaileak (installers)</label>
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
        <th>ID</th>
        <th>Steam ID</th>
        <th>Beste dendak</th>
        <th>Titulua</th>
        <th>Egilea</th>
        <th>Off.</th>
        <th>DLC</th>
        <th>Demo</th>
        <th>Inst.</th>
        <th>Plataformak</th>
        <th>Eguneratuta</th>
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
        $otherStores = array_diff_key($gStoreIds, ['steam' => true]);
        $search = implode(' ', array_merge([$g['id'] ?? '', $g['title'] ?? '', $g['author'] ?? ''], array_values($gStoreIds), array_keys($otherStores)));
    ?>
      <tr data-search="<?= htmlspecialchars($search) ?>"
          data-flags="<?= implode(' ', $flags) ?>"
          data-platforms="<?= implode(' ', $gPlatforms) ?>">
        <td class="num"><?= $g['id'] ?></td>
        <td class="mono"><?= htmlspecialchars($gStoreIds['steam'] ?? '') ?></td>
        <td class="platforms"><?php foreach ($otherStores as $store => $sid): ?><span class="badge badge-platform" title="<?= htmlspecialchars($sid) ?>"><?= htmlspecialchars($STORES[$store][0] ?? $store) ?></span><?php endforeach; ?></td>
        <td><?= htmlspecialchars($g['title'] ?? '') ?></td>
        <td><?= htmlspecialchars($g['author'] ?? '') ?></td>
        <td><?= !empty($g['official']) ? '<span class="badge badge-yes">bai</span>' : '<span class="badge">ez</span>' ?></td>
        <td><?= !empty($g['dlc'])      ? '<span class="badge badge-yes">bai</span>' : '<span class="badge">ez</span>' ?></td>
        <td><?= !empty($g['demo'])     ? '<span class="badge badge-yes">bai</span>' : '<span class="badge">ez</span>' ?></td>
        <td class="num"><?= count($g['installers'] ?? []) ?></td>
        <td class="platforms"><?php foreach ($gPlatforms as $pl): ?><span class="badge badge-platform"><?= $pl ?></span><?php endforeach; ?></td>
        <td class="mono"><?= htmlspecialchars($g['lastUpdated'] ?? '') ?></td>
        <td class="actions">
          <a href="games.php?source=<?= $sourceIndex ?>&edit=<?= $g['id'] ?>" class="btn btn-secondary btn-icon" title="Editatu" aria-label="Editatu"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></a>
          <form method="POST" action="games.php" onsubmit="return confirm('Ziur zaude?')">
            <input type="hidden" name="action" value="delete">
            <input type="hidden" name="source" value="<?= $sourceIndex ?>">
            <input type="hidden" name="id" value="<?= $g['id'] ?>">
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
            <label>Mota (type)</label>
            <select name="installers[${idx}][type]">
              <option value="shell" ${(d.type||'shell')==='shell'?'selected':''}>shell</option>
              <option value="app" ${d.type==='app'?'selected':''}>app (exekutagarria, GUI)</option>
            </select>
          </div>
          <div class="field" style="flex:3">
            <label>Etiketa (label)</label>
            <input type="text" name="installers[${idx}][label]" value="${escAttr(d.label||'')}"
                   oninput="updateInstallerLabel(${idx}, this.value)" placeholder="Instalatu gaztelania ordezkatuta">
          </div>
        </div>
        <div class="field platforms-field">
          <label>Plataformak (platforms)</label>
          <div class="check-group">${platformChecks}
          </div>
          <p class="hint">Non exekuta daiteke instalatzailea? Markatu dagozkion guztiak; gailu horietan bakarrik agertuko da.<br>
            <code>linux-x64</code>: GNU/Linux banaketa arruntak (ordenagailuak) eta Steam Deck.<br>
            <code>linux-arm64</code>: gailu mugikorrak (adb. Android telefonoak, DroidDeck bidez).<br>
            <code>windows-x64</code>: Windows.<br>
            Bash script hutsa bada, bi Linux aukerak markatu. Programa exekutagarri bat deskargatzen badu (adb. ItzulTool), markatu programa horren bertsioa duten plataformak bakarrik.</p>
        </div>
        <div class="field">
          <label>Deskribapena (description)</label>
          <input type="text" name="installers[${idx}][description]" value="${escAttr(d.description||'')}"
                 placeholder="Ordezkatu gaztelaniazko bertsioa">
        </div>
        <div class="field">
          <label>URL</label>
          <input type="text" name="installers[${idx}][url]" value="${escAttr(d.url||'')}"
                 placeholder="https://ibaios.eus/itzulpenak/.../script.sh">
          <div class="checksum">SHA-256: ${d.checksum ? escHtml(d.checksum) : '(gordetzean kalkulatuko da)'}</div>
        </div>
        <div class="field">
          <label>Komandoa (command)</label>
          <input type="text" name="installers[${idx}][command]" value="${escAttr(d.command||'')}"
                 placeholder="bash ./script.sh es \$(gamedir)/Data">
        </div>
        <div class="field">
          <label>Instalatu ondorengo argibideak (postInstallInstructions)</label>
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
</script>

</main>

</body>
</html>
