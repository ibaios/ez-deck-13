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

// A hub that couldn't be created: its form opens again with what was typed
$createFailed = $error && ($_POST['action'] ?? '') === 'create';
$new = $createFailed ? $_POST : [];
$formOpen = $editHub || $createFailed; // the form's dialog opens on load
?>
<!DOCTYPE html>
<html lang="eu">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Huben kudeaketa</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,600..800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap">
<link rel="stylesheet" href="admin.css?v=19">
</head>
<body>

<nav class="topnav" aria-label="Administrazioa">
  <div class="wrap">
    <a class="brand" href="jokoak.php">Ez Deck <span>13</span><small>admin</small></a>
    <ul>
      <li><a href="jokoak.php">Jokoak</a></li>
      <li><a href="jarraipena.php">Jarraipena</a></li>
      <li><a href="hub.php" aria-current="page">Hubak</a></li>
      <li><a href="instalazio-sortzailea.php">Script sortzailea</a></li>
      <li><a href="egitekoak.php">Egitekoak</a></li>
      <li><a href="estatistikak.php">Estatistikak</a></li>
    </ul>
  </div>
</nav>

<header class="page-head">
  <div class="wrap">
    <p class="eyebrow">Administrazioa · hubak</p>
    <h1>Huben kudeaketa</h1>
  </div>
</header>

<main class="wrap">

<?php if ($msg): ?><div class="msg-ok"><?= $msg ?></div><?php endif; ?>
<?php if ($error && !$formOpen): ?><div class="msg-err"><?= htmlspecialchars($error) ?></div><?php endif; ?>

<!-- CREATE / EDIT FORM -->
<dialog class="modal" aria-labelledby="modal-title"<?= $formOpen ? ' data-open' : '' ?><?= $editHub ? ' data-return="hub.php"' : '' ?>>
  <div class="modal-head">
    <h2 id="modal-title"><?= $editHub ? 'Huba editatu: ' . htmlspecialchars($editFilename) : 'Hub berria sortu' ?></h2>
    <button type="button" class="btn btn-secondary btn-icon" data-modal-close title="Itxi" aria-label="Itxi"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
  </div>
  <div class="modal-body">
  <?php if ($formOpen && $error): ?><div class="msg-err"><?= htmlspecialchars($error) ?></div><?php endif; ?>
  <?php if ($editHub): ?>
  <form method="POST" action="hub.php">
    <input type="hidden" name="action" value="update">
    <input type="hidden" name="filename" value="<?= htmlspecialchars($editFilename) ?>">

    <div class="field">
      <label>Izena</label>
      <input type="text" name="name" value="<?= htmlspecialchars($editHub['name'] ?? '') ?>" required autofocus>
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
    <div class="form-actions">
      <button type="submit" class="btn btn-primary">Eguneratu</button>
      <button type="button" class="btn btn-secondary" data-modal-close>Utzi</button>
    </div>
  </form>

  <?php else: ?>
  <form method="POST" action="hub.php">
    <input type="hidden" name="action" value="create">

    <div class="field">
      <label>Identifikatzailea (slug)</label>
      <input type="text" name="slug" value="<?= htmlspecialchars($new['slug'] ?? '') ?>" placeholder="adib: pribatua" required autofocus>
      <p class="hint">Gutun txikiak eta marratxoak bakarrik. "hub-" aurrizkia automatikoki gehituko da (hub-pribatua.json).</p>
    </div>
    <div class="field">
      <label>Izena</label>
      <input type="text" name="name" value="<?= htmlspecialchars($new['name'] ?? '') ?>" placeholder="adib: Hub Pribatua" required>
    </div>
    <div class="field">
      <label>Deskribapena</label>
      <input type="text" name="description" value="<?= htmlspecialchars($new['description'] ?? '') ?>" placeholder="Aukerakoa">
    </div>
    <div class="field">
      <label>Iturriak (URL bat lerro bakoitzeko)</label>
      <textarea name="sources" rows="4" placeholder="https://adibidea.com/data/games.json"><?= htmlspecialchars($new['sources'] ?? '') ?></textarea>
      <p class="hint">URL absolutuak. Geroago ere gehitu daitezke.</p>
    </div>
    <div class="form-actions">
      <button type="submit" class="btn btn-primary">Sortu</button>
      <button type="button" class="btn btn-secondary" data-modal-close>Utzi</button>
    </div>
  </form>
  <?php endif; ?>
  </div>
</dialog>

<!-- HUBS LIST -->
<div class="card">
  <div class="card-head">
    <h2>Hubak <span class="count"><?= count($hubs) ?></span></h2>
    <button type="button" class="btn btn-primary" data-modal-open>+ Hub berria</button>
  </div>
  <?php if (empty($hubs)): ?>
    <p>Ez dago hubik oraindik.</p>
  <?php else: ?>
  <div class="table-wrap">
  <table class="hubs-table">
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
          <ul class="source-list">
            <?php foreach ($h['sources'] ?? [] as $src): ?>
              <li><?= htmlspecialchars($src) ?></li>
            <?php endforeach; ?>
          </ul>
        </td>
        <td class="actions">
          <a href="hub.php?edit=<?= urlencode($hf) ?>" class="btn btn-secondary btn-icon" title="Editatu" aria-label="Editatu"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></a>
          <form method="POST" action="hub.php" onsubmit="return confirm('Ziur zaude?')">
            <input type="hidden" name="action" value="delete">
            <input type="hidden" name="filename" value="<?= htmlspecialchars($hf) ?>">
            <button type="submit" class="btn btn-danger btn-icon" title="Ezabatu" aria-label="Ezabatu"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg></button>
          </form>
        </td>
      </tr>
    <?php endforeach; ?>
    </tbody>
  </table>
  </div>
  <?php endif; ?>
</div>

</main>

<script src="modal.js?v=1"></script>

</body>
</html>
