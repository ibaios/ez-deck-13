<?php
error_reporting(0);
header('Cache-Control: no-store, no-cache, must-revalidate');
$DATA_DIR = __DIR__ . '/../data';

function load_hub($filename) {
    global $DATA_DIR;
    $path = $DATA_DIR . '/' . $filename;
    $content = @file_get_contents($path);
    return $content !== false ? json_decode($content, true) : null;
}

function save_hub($filename, $hub) {
    global $DATA_DIR;
    return file_put_contents(
        $DATA_DIR . '/' . $filename,
        json_encode($hub, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
    );
}

function list_hubs() {
    global $DATA_DIR;
    $files = glob($DATA_DIR . '/hub-*.json');
    return array_map('basename', $files ?: []);
}

function safe_hub_filename($name) {
    // Accepts "hub-ofiziala" or "hub-ofiziala.json"
    $name = preg_replace('/[^a-z0-9\-]/', '', strtolower($name));
    if (!str_starts_with($name, 'hub-')) $name = 'hub-' . $name;
    return $name . '.json';
}

$error = '';
$success = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';

    if ($action === 'create') {
        $slug = trim($_POST['slug'] ?? '');
        $name = trim($_POST['name'] ?? '');
        $description = trim($_POST['description'] ?? '');
        $sourcesRaw = trim($_POST['sources'] ?? '');
        $sources = array_values(array_filter(array_map('trim', explode("\n", $sourcesRaw))));

        if ($slug === '' || $name === '') {
            $error = "Izena eta identifikatzailea beharrezkoak dira.";
        } else {
            $filename = safe_hub_filename($slug);
            if (file_exists($DATA_DIR . '/' . $filename)) {
                $error = "Hub hori dagoeneko badago: $filename";
            } else {
                save_hub($filename, ['name' => $name, 'description' => $description, 'sources' => $sources]);
                $success = "Huba sortuta: $filename";
            }
        }

    } elseif ($action === 'update') {
        $filename = basename($_POST['filename'] ?? '');
        if (!preg_match('/^hub-[a-z0-9\-]+\.json$/', $filename)) {
            $error = "Fitxategi izena baliogabea.";
        } else {
            $hub = load_hub($filename) ?? [];
            $hub['name'] = trim($_POST['name'] ?? '');
            $hub['description'] = trim($_POST['description'] ?? '');
            $sourcesRaw = trim($_POST['sources'] ?? '');
            $hub['sources'] = array_values(array_filter(array_map('trim', explode("\n", $sourcesRaw))));
            save_hub($filename, $hub);
            $success = "Huba eguneratuta: $filename";
        }

    } elseif ($action === 'delete') {
        $filename = basename($_POST['filename'] ?? '');
        if (!preg_match('/^hub-[a-z0-9\-]+\.json$/', $filename)) {
            $error = "Fitxategi izena baliogabea.";
        } else {
            $path = $DATA_DIR . '/' . $filename;
            if (file_exists($path)) {
                unlink($path);
                $success = "Huba ezabatuta: $filename";
            } else {
                $error = "Ez da aurkitu: $filename";
            }
        }
    }

    if (!$error) {
        header('Location: hub.php' . ($success ? '?msg=' . urlencode($success) : ''));
        exit;
    }
}

$hubs = list_hubs();

$editHub = null;
$editFilename = null;
if (isset($_GET['edit'])) {
    $editFilename = basename($_GET['edit']);
    if (preg_match('/^hub-[a-z0-9\-]+\.json$/', $editFilename)) {
        $editHub = load_hub($editFilename);
    }
}

$msg = htmlspecialchars($_GET['msg'] ?? '');
?>
<!DOCTYPE html>
<html lang="eu">
<head>
<meta charset="UTF-8">
<title>Huben kudeaketa</title>
<style>
* { box-sizing: border-box; }
body { font-family: sans-serif; margin: 0; padding: 20px; background: #f5f5f5; color: #222; }
h1 { margin-top: 0; }
a { color: #0066cc; }
nav { margin-bottom: 20px; }
nav a { margin-right: 15px; font-weight: bold; }
.card { background: #fff; border-radius: 6px; padding: 20px; margin-bottom: 20px; box-shadow: 0 1px 4px rgba(0,0,0,.1); }
table { border-collapse: collapse; width: 100%; }
th, td { text-align: left; padding: 8px 12px; border-bottom: 1px solid #e0e0e0; vertical-align: top; }
th { background: #f0f0f0; font-weight: 600; }
tr:hover td { background: #fafafa; }
input[type=text], textarea { width: 100%; padding: 7px 10px; border: 1px solid #ccc; border-radius: 4px; font-size: 14px; font-family: inherit; }
textarea { resize: vertical; }
label { display: block; margin-bottom: 4px; font-weight: 600; font-size: 14px; }
.field { margin-bottom: 14px; }
.hint { font-size: 12px; color: #666; margin-top: 3px; }
button, .btn { padding: 8px 16px; border: none; border-radius: 4px; cursor: pointer; font-size: 14px; text-decoration: none; display: inline-block; }
.btn-primary { background: #0066cc; color: #fff; }
.btn-danger { background: #cc2200; color: #fff; }
.btn-secondary { background: #666; color: #fff; }
.btn-small { padding: 4px 10px; font-size: 13px; }
.msg-ok { background: #d4edda; color: #155724; padding: 10px 16px; border-radius: 4px; margin-bottom: 16px; }
.msg-err { background: #f8d7da; color: #721c24; padding: 10px 16px; border-radius: 4px; margin-bottom: 16px; }
.source-list { font-family: monospace; font-size: 13px; word-break: break-all; }
.source-list li { margin-bottom: 4px; }
</style>
</head>
<body>

<nav>
  <a href="games.php">Jokoak</a>
  <a href="hub.php">Hubak</a>
</nav>

<h1>Huben kudeaketa</h1>

<?php if ($msg): ?><div class="msg-ok"><?= $msg ?></div><?php endif; ?>
<?php if ($error): ?><div class="msg-err"><?= htmlspecialchars($error) ?></div><?php endif; ?>

<!-- CREATE / EDIT FORM -->
<div class="card">
  <h2><?= $editHub ? 'Huba editatu: ' . htmlspecialchars($editFilename) : 'Hub berria sortu' ?></h2>

  <?php if ($editHub): ?>
  <form method="POST" action="hub.php">
    <input type="hidden" name="action" value="update">
    <input type="hidden" name="filename" value="<?= htmlspecialchars($editFilename) ?>">

    <div class="field">
      <label>Izena</label>
      <input type="text" name="name" value="<?= htmlspecialchars($editHub['name'] ?? '') ?>" required>
    </div>
    <div class="field">
      <label>Deskribapena</label>
      <input type="text" name="description" value="<?= htmlspecialchars($editHub['description'] ?? '') ?>">
    </div>
    <div class="field">
      <label>Iturriak (URL bat lerro bakoitzeko)</label>
      <textarea name="sources" rows="6"><?= htmlspecialchars(implode("\n", $editHub['sources'] ?? [])) ?></textarea>
      <p class="hint">URL absolutuak, lerro bakoitzeko bat. Adib.: https://ibaios.eus/ez-deck-13/api/data/games.json</p>
    </div>
    <button type="submit" class="btn btn-primary">Eguneratu</button>
    <a href="hub.php" class="btn btn-secondary">Utzi</a>
  </form>

  <?php else: ?>
  <form method="POST" action="hub.php">
    <input type="hidden" name="action" value="create">

    <div class="field">
      <label>Identifikatzailea (slug)</label>
      <input type="text" name="slug" placeholder="adib: pribatua" required>
      <p class="hint">Gutun txikiak eta marratxoak bakarrik. "hub-" aurrizkia automatikoki gehituko da (hub-pribatua.json).</p>
    </div>
    <div class="field">
      <label>Izena</label>
      <input type="text" name="name" placeholder="adib: Hub Pribatua" required>
    </div>
    <div class="field">
      <label>Deskribapena</label>
      <input type="text" name="description" placeholder="Aukerakoa">
    </div>
    <div class="field">
      <label>Iturriak (URL bat lerro bakoitzeko)</label>
      <textarea name="sources" rows="4" placeholder="https://adibidea.com/data/games.json"></textarea>
      <p class="hint">URL absolutuak. Geroago ere gehitu daitezke.</p>
    </div>
    <button type="submit" class="btn btn-primary">Sortu</button>
  </form>
  <?php endif; ?>
</div>

<!-- HUBS LIST -->
<div class="card">
  <h2>Hubak (<?= count($hubs) ?>)</h2>
  <?php if (empty($hubs)): ?>
    <p>Ez dago hubik oraindik.</p>
  <?php else: ?>
  <table>
    <thead>
      <tr>
        <th>Fitxategia</th>
        <th>Izena</th>
        <th>Deskribapena</th>
        <th>Iturriak</th>
        <th>Ekintzak</th>
      </tr>
    </thead>
    <tbody>
    <?php foreach ($hubs as $hf):
        $h = load_hub($hf);
    ?>
      <tr>
        <td><code><?= htmlspecialchars($hf) ?></code></td>
        <td><?= htmlspecialchars($h['name'] ?? '') ?></td>
        <td><?= htmlspecialchars($h['description'] ?? '') ?></td>
        <td>
          <ul class="source-list" style="margin:0; padding-left:16px;">
            <?php foreach ($h['sources'] ?? [] as $src): ?>
              <li><?= htmlspecialchars($src) ?></li>
            <?php endforeach; ?>
          </ul>
        </td>
        <td>
          <a href="hub.php?edit=<?= urlencode($hf) ?>" class="btn btn-secondary btn-small">Editatu</a>
          <form method="POST" action="hub.php" style="display:inline" onsubmit="return confirm('Ziur zaude?')">
            <input type="hidden" name="action" value="delete">
            <input type="hidden" name="filename" value="<?= htmlspecialchars($hf) ?>">
            <button type="submit" class="btn btn-danger btn-small">Ezabatu</button>
          </form>
        </td>
      </tr>
    <?php endforeach; ?>
    </tbody>
  </table>
  <?php endif; ?>
</div>

</body>
</html>
