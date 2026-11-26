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
        $game = [
            'steamId'     => trim($_POST['steamId'] ?? ''),
            'title'       => trim($_POST['title'] ?? ''),
            'official'    => isset($_POST['official']),
            'dlc'         => isset($_POST['dlc']),
            'demo'        => isset($_POST['demo']),
            'author'      => trim($_POST['author'] ?? ''),
            'instructions'=> trim($_POST['instructions'] ?? ''),
            'installers'  => collect_installers(),
            'lastUpdated' => trim($_POST['lastUpdated'] ?? date('Y-m-d')),
        ];

        if ($checksumErrors) {
            // Do not save: re-render the form with the submitted data and the error.
            $error = "Ez da gorde. Ezin izan da fitxategia deskargatu checksum-a kalkulatzeko: "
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

        if (!$checksumErrors) {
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
<title>Jokoen kudeaketa</title>
<style>
* { box-sizing: border-box; }
body { font-family: sans-serif; margin: 0; padding: 20px; background: #f5f5f5; color: #222; }
h1, h2, h3 { margin-top: 0; }
a { color: #0066cc; }
nav { margin-bottom: 20px; }
nav a { margin-right: 15px; font-weight: bold; }
.card { background: #fff; border-radius: 6px; padding: 20px; margin-bottom: 20px; box-shadow: 0 1px 4px rgba(0,0,0,.1); }
table { border-collapse: collapse; width: 100%; }
th, td { text-align: left; padding: 8px 12px; border-bottom: 1px solid #e0e0e0; }
th { background: #f0f0f0; font-weight: 600; }
tr:hover td { background: #fafafa; }
input[type=text], input[type=date], textarea, select {
    width: 100%; padding: 7px 10px; border: 1px solid #ccc;
    border-radius: 4px; font-size: 14px; font-family: inherit;
}
textarea { resize: vertical; }
label { display: block; margin-bottom: 4px; font-weight: 600; font-size: 14px; }
.field { margin-bottom: 14px; }
.row { display: flex; gap: 16px; }
.row .field { flex: 1; }
.check-group { display: flex; gap: 20px; margin-top: 6px; }
.check-group label { font-weight: normal; display: flex; align-items: center; gap: 6px; }
button, .btn {
    padding: 8px 16px; border: none; border-radius: 4px;
    cursor: pointer; font-size: 14px; text-decoration: none; display: inline-block;
}
.btn-primary { background: #0066cc; color: #fff; }
.btn-danger  { background: #cc2200; color: #fff; }
.btn-secondary { background: #666; color: #fff; }
.btn-add     { background: #28a745; color: #fff; }
.btn-small   { padding: 4px 10px; font-size: 13px; }
.msg-ok  { background: #d4edda; color: #155724; padding: 10px 16px; border-radius: 4px; margin-bottom: 16px; }
.msg-err { background: #f8d7da; color: #721c24; padding: 10px 16px; border-radius: 4px; margin-bottom: 16px; word-break: break-all; }
.checksum { font-family: monospace; font-size: 12px; color: #555; margin-top: 4px; word-break: break-all; }
.badge { display: inline-block; padding: 2px 7px; border-radius: 10px; font-size: 12px; background: #ddd; }
.badge-yes { background: #c3e6cb; color: #155724; }

/* Installer blocks */
#installers-list { margin-bottom: 12px; }
.installer-block {
    border: 1px solid #d0d0d0; border-radius: 6px;
    margin-bottom: 12px; background: #fafafa;
}
.installer-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 10px 14px; cursor: pointer; user-select: none;
    background: #f0f0f0; border-radius: 6px 6px 0 0;
    border-bottom: 1px solid #d0d0d0;
}
.installer-header:hover { background: #e8e8e8; }
.installer-header .handle { font-weight: bold; flex: 1; }
.installer-header .toggle-icon { margin-left: 8px; font-size: 12px; color: #666; }
.installer-body { padding: 14px; display: block; }
.installer-body.collapsed { display: none; }
.installer-empty { color: #888; font-size: 14px; font-style: italic; padding: 10px 0; }
</style>
</head>
<body>

<nav>
  <a href="games.php">Jokoak</a>
  <a href="hub.php">Hubak</a>
</nav>

<h1>Jokoen kudeaketa</h1>

<?php if ($msg): ?><div class="msg-ok"><?= $msg ?></div><?php endif; ?>
<?php if ($err): ?><div class="msg-err"><?= $err ?></div><?php endif; ?>

<!-- SOURCE SELECTOR -->
<div class="card">
  <?php if ($sources): ?>
    <div class="field" style="max-width: 640px;">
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
      <p style="color:#cc2200;">Hautatutako iturria (<?= htmlspecialchars($sourceUrl) ?>) ez da fitxategi lokal baliogarria; "games.json" erakusten ari da ordez.</p>
    <?php endif; ?>
  <?php else: ?>
    <p style="color:#cc2200;">Ez da iturririk aurkitu hub-ofiziala.json fitxategian. "games.json" erakusten ari da lehenetsita.</p>
  <?php endif; ?>
</div>

<!-- ADD / EDIT FORM -->
<div class="card">
  <h2><?= $editGame ? 'Jokoa editatu (id: ' . $editGame['id'] . ')' : 'Joko berria gehitu' ?></h2>
  <form method="POST" action="games.php" id="game-form">
    <input type="hidden" name="action" value="<?= $editGame ? 'update' : 'add' ?>">
    <input type="hidden" name="source" value="<?= $sourceIndex ?>">
    <?php if ($editGame): ?>
      <input type="hidden" name="id" value="<?= $editGame['id'] ?>">
    <?php endif; ?>

    <div class="row">
      <div class="field">
        <label>Steam ID</label>
        <input type="text" name="steamId" value="<?= htmlspecialchars($formGame['steamId'] ?? '') ?>" required>
      </div>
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
      <label>Installers</label>
      <div id="installers-list"></div>
      <button type="button" class="btn btn-add btn-small" onclick="addInstaller()">+ Installer berria</button>
    </div>

    <div style="margin-top: 20px;">
      <button type="submit" class="btn btn-primary"><?= $editGame ? 'Eguneratu' : 'Gehitu' ?></button>
      <?php if ($editGame): ?>
        <a href="games.php?source=<?= $sourceIndex ?>" class="btn btn-secondary">Utzi</a>
      <?php endif; ?>
    </div>
  </form>
</div>

<!-- GAMES LIST -->
<div class="card">
  <h2>Jokoen zerrenda (<?= count($games) ?>)</h2>
  <table>
    <thead>
      <tr>
        <th>ID</th>
        <th>Steam ID</th>
        <th>Titulua</th>
        <th>Egilea</th>
        <th>Off.</th>
        <th>DLC</th>
        <th>Demo</th>
        <th>Inst.</th>
        <th>Eguneratuta</th>
        <th>Ekintzak</th>
      </tr>
    </thead>
    <tbody>
    <?php foreach ($games as $g): ?>
      <tr>
        <td><?= $g['id'] ?></td>
        <td><?= htmlspecialchars($g['steamId'] ?? '') ?></td>
        <td><?= htmlspecialchars($g['title'] ?? '') ?></td>
        <td><?= htmlspecialchars($g['author'] ?? '') ?></td>
        <td><?= !empty($g['official']) ? '<span class="badge badge-yes">bai</span>' : '<span class="badge">ez</span>' ?></td>
        <td><?= !empty($g['dlc'])      ? '<span class="badge badge-yes">bai</span>' : '<span class="badge">ez</span>' ?></td>
        <td><?= !empty($g['demo'])     ? '<span class="badge badge-yes">bai</span>' : '<span class="badge">ez</span>' ?></td>
        <td><?= count($g['installers'] ?? []) ?></td>
        <td><?= htmlspecialchars($g['lastUpdated'] ?? '') ?></td>
        <td>
          <a href="games.php?source=<?= $sourceIndex ?>&edit=<?= $g['id'] ?>" class="btn btn-secondary btn-small">Editatu</a>
          <form method="POST" action="games.php" style="display:inline" onsubmit="return confirm('Ziur zaude?')">
            <input type="hidden" name="action" value="delete">
            <input type="hidden" name="source" value="<?= $sourceIndex ?>">
            <input type="hidden" name="id" value="<?= $g['id'] ?>">
            <button type="submit" class="btn btn-danger btn-small">Ezabatu</button>
          </form>
        </td>
      </tr>
    <?php endforeach; ?>
    </tbody>
  </table>
</div>

<script>
const INITIAL_INSTALLERS = <?= $formInstallers ?>;
let installerCount = 0;

function installerLabel(inst) {
    return inst.label || inst.url || '(installer berria)';
}

function addInstaller(data) {
    const list = document.getElementById('installers-list');
    const idx = installerCount++;
    const d = data || {};

    const block = document.createElement('div');
    block.className = 'installer-block';
    block.id = 'installer-' + idx;

    block.innerHTML = `
      <div class="installer-header" onclick="toggleInstaller(${idx})">
        <span class="handle" id="installer-label-${idx}">${escHtml(installerLabel(d))}</span>
        <button type="button" class="btn btn-danger btn-small" onclick="removeInstaller(event, ${idx})">Ezabatu</button>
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
    if (lbl) lbl.textContent = value || '(installer berria)';
}

function escHtml(str) {
    return String(str)
        .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
        .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function escAttr(str) {
    return String(str).replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

// Render existing installers on page load
INITIAL_INSTALLERS.forEach(inst => addInstaller(inst));
</script>

</body>
</html>
