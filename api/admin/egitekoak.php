<?php
error_reporting(0);
header('Cache-Control: no-store, no-cache, must-revalidate');
$DATA_FILE = __DIR__ . '/../data/egitekoak.json';

// Balio onartuak → etiketa. Ordena bera erabiltzen da zerrendan.
$PRIORITIES = ['high' => 'Altua', 'medium' => 'Ertaina', 'low' => 'Baxua'];
$STATUSES   = ['doing' => 'Martxan', 'todo' => 'Egiteko', 'done' => 'Eginda'];

function load_tasks() {
    global $DATA_FILE;
    $content = @file_get_contents($DATA_FILE);
    $tasks = $content !== false ? json_decode($content, true) : null;
    return is_array($tasks) ? $tasks : [];
}

function save_tasks($tasks) {
    global $DATA_FILE;
    return file_put_contents(
        $DATA_FILE,
        json_encode(array_values($tasks), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        LOCK_EX
    );
}

function next_id($tasks) {
    $max = 0;
    foreach ($tasks as $t) if (($t['id'] ?? 0) > $max) $max = $t['id'];
    return $max + 1;
}

// Formularioko eremuak garbitu. Errorea badago, testua itzultzen du.
function task_from_post(&$task) {
    global $PRIORITIES, $STATUSES;
    $task['title'] = trim($_POST['title'] ?? '');
    $task['description'] = trim(str_replace("\r\n", "\n", $_POST['description'] ?? ''));
    $task['priority'] = $_POST['priority'] ?? '';
    $task['status'] = $_POST['status'] ?? '';
    if ($task['title'] === '') return "Izenburua beharrezkoa da.";
    if (!isset($PRIORITIES[$task['priority']])) return "Lehentasun baliogabea.";
    if (!isset($STATUSES[$task['status']])) return "Egoera baliogabea.";
    return '';
}

$tasks = load_tasks();
$error = '';
$success = '';
$formTask = null; // errorea egonez gero, idatzitakoa formularioan mantentzeko

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';
    $id = (int)($_POST['id'] ?? 0);

    if ($action === 'create') {
        $task = ['id' => next_id($tasks)];
        $error = task_from_post($task);
        if (!$error) {
            $tasks[] = $task;
            save_tasks($tasks);
            $success = "Egitekoa gehituta: " . $task['title'];
        } else {
            $formTask = $task;
        }

    } elseif ($action === 'update') {
        $error = "Ez da aurkitu egitekoa (#$id).";
        foreach ($tasks as $i => $t) {
            if (($t['id'] ?? 0) !== $id) continue;
            $task = $t;
            $error = task_from_post($task);
            if (!$error) {
                $tasks[$i] = $task;
                save_tasks($tasks);
                $success = "Egitekoa eguneratuta: " . $task['title'];
            } else {
                $formTask = $task;
            }
            break;
        }

    } elseif ($action === 'status') {
        // Egoera zuzenean zerrendatik aldatzeko
        $status = $_POST['status'] ?? '';
        $error = "Ez da aurkitu egitekoa (#$id).";
        if (!isset($STATUSES[$status])) {
            $error = "Egoera baliogabea.";
        } else {
            foreach ($tasks as $i => $t) {
                if (($t['id'] ?? 0) !== $id) continue;
                $tasks[$i]['status'] = $status;
                save_tasks($tasks);
                $error = '';
                $success = "Egoera aldatuta: " . $t['title'] . " → " . $STATUSES[$status];
                break;
            }
        }

    } elseif ($action === 'delete') {
        $before = count($tasks);
        $tasks = array_values(array_filter($tasks, function ($t) use ($id) { return ($t['id'] ?? 0) !== $id; }));
        if (count($tasks) < $before) {
            save_tasks($tasks);
            $success = "Egitekoa ezabatuta (#$id).";
        } else {
            $error = "Ez da aurkitu egitekoa (#$id).";
        }
    }

    if (!$error) {
        header('Location: egitekoak.php' . ($success ? '?msg=' . urlencode($success) : ''));
        exit;
    }
}

if (!$formTask && isset($_GET['edit'])) {
    $editId = (int)$_GET['edit'];
    foreach ($tasks as $t) if (($t['id'] ?? 0) === $editId) $formTask = $t;
}
$editing = $formTask && isset($formTask['id']) && ($_POST['action'] ?? '') !== 'create';

// Description → HTML, like in the docs: a blank line splits paragraphs, `text` is code
function description_html($text) {
    $html = '';
    foreach (preg_split('/\n\s*\n/', trim($text)) as $paragraph) {
        $p = nl2br(htmlspecialchars(trim($paragraph)));
        $html .= '<p>' . preg_replace('/`([^`]+)`/', '<code>$1</code>', $p) . '</p>';
    }
    return $html;
}

// Zerrenda: egin gabekoak lehenengo; gero lehentasuna, egoera eta IDa
$order = function ($map, $key) { $i = array_search($key, array_keys($map), true); return $i === false ? 99 : $i; };
$sorted = $tasks;
usort($sorted, function ($a, $b) use ($order, $PRIORITIES, $STATUSES) {
    return [($a['status'] ?? '') === 'done' ? 1 : 0, $order($PRIORITIES, $a['priority'] ?? ''), $order($STATUSES, $a['status'] ?? ''), $a['id'] ?? 0]
       <=> [($b['status'] ?? '') === 'done' ? 1 : 0, $order($PRIORITIES, $b['priority'] ?? ''), $order($STATUSES, $b['status'] ?? ''), $b['id'] ?? 0];
});

$doneCount = count(array_filter($tasks, function ($t) { return ($t['status'] ?? '') === 'done'; }));

// Egoera-botoien ordena (aurrerapenarena) eta ikonoak
$STATUS_ICONS = [
    'todo'  => '<circle cx="12" cy="12" r="8"/>',
    'doing' => '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor"/>',
    'done'  => '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
];

$msg = htmlspecialchars($_GET['msg'] ?? '');
$formOpen = (bool)$formTask; // the form's dialog opens on load
$f = $formTask ?? ['title' => '', 'description' => '', 'priority' => 'medium', 'status' => 'todo'];
?>
<!DOCTYPE html>
<html lang="eu">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Egitekoak</title>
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
      <li><a href="hub.php">Hubak</a></li>
      <li><a href="instalazio-sortzailea.php">Script sortzailea</a></li>
      <li><a href="egitekoak.php" aria-current="page">Egitekoak</a></li>
      <li><a href="estatistikak.php">Estatistikak</a></li>
    </ul>
  </div>
</nav>

<header class="page-head">
  <div class="wrap">
    <p class="eyebrow">Administrazioa · egitekoak</p>
    <h1>Egitekoak</h1>
  </div>
</header>

<main class="wrap">

<?php if ($msg): ?><div class="msg-ok"><?= $msg ?></div><?php endif; ?>
<?php if ($error && !$formOpen): ?><div class="msg-err"><?= htmlspecialchars($error) ?></div><?php endif; ?>

<!-- GEHITU / EDITATU -->
<dialog class="modal" aria-labelledby="modal-title"<?= $formOpen ? ' data-open' : '' ?><?= $editing ? ' data-return="egitekoak.php"' : '' ?><?= $error ? ' data-unsaved' : '' ?>>
  <div class="modal-head">
    <h2 id="modal-title"><?= $editing ? 'Egitekoa editatu: #' . (int)$formTask['id'] : 'Egiteko berria gehitu' ?></h2>
    <button type="button" class="btn btn-secondary btn-icon" data-modal-close title="Itxi" aria-label="Itxi"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
  </div>
  <div class="modal-body">
  <?php if ($formOpen && $error): ?><div class="msg-err"><?= htmlspecialchars($error) ?></div><?php endif; ?>
  <form method="POST" action="egitekoak.php">
    <input type="hidden" name="action" value="<?= $editing ? 'update' : 'create' ?>">
    <?php if ($editing): ?><input type="hidden" name="id" value="<?= (int)$formTask['id'] ?>"><?php endif; ?>

    <div class="field">
      <label for="title">Izenburua</label>
      <input type="text" id="title" name="title" value="<?= htmlspecialchars($f['title'] ?? '') ?>" required autofocus>
    </div>
    <div class="field">
      <label for="description">Deskribapena</label>
      <textarea id="description" name="description" rows="7"><?= htmlspecialchars($f['description'] ?? '') ?></textarea>
      <p class="hint">Aukerakoa. Dokumentazioan izenburuan klik egitean agertzen da. Lerro huts batek paragrafoak bereizten ditu; <code>`kodea`</code> idatziz, kode gisa erakusten da.</p>
    </div>
    <div class="row">
      <div class="field">
        <label for="priority">Lehentasuna</label>
        <select id="priority" name="priority">
          <?php foreach ($PRIORITIES as $k => $label): ?>
            <option value="<?= $k ?>"<?= ($f['priority'] ?? '') === $k ? ' selected' : '' ?>><?= $label ?></option>
          <?php endforeach; ?>
        </select>
        <p class="hint">Dokumentazioan, altuak bakarrik ikusten dira hasieran; besteak GEHIAGO atalean.</p>
      </div>
      <div class="field">
        <label for="status">Egoera</label>
        <select id="status" name="status">
          <?php foreach ($STATUSES as $k => $label): ?>
            <option value="<?= $k ?>"<?= ($f['status'] ?? '') === $k ? ' selected' : '' ?>><?= $label ?></option>
          <?php endforeach; ?>
        </select>
      </div>
    </div>
    <div class="form-actions">
      <button type="submit" class="btn btn-primary"><?= $editing ? 'Eguneratu' : 'Gehitu' ?></button>
      <button type="button" class="btn btn-secondary" data-modal-close>Utzi</button>
    </div>
  </form>
  </div>
</dialog>

<!-- ZERRENDA -->
<div class="card">
  <div class="card-head">
    <h2>Egitekoak <span class="count"><?= count($tasks) - $doneCount ?> egiteke · <?= $doneCount ?> eginda</span></h2>
    <button type="button" class="btn btn-primary" data-modal-open>+ Egiteko berria</button>
  </div>
  <?php if (empty($tasks)): ?>
    <p>Ez dago egitekorik oraindik.</p>
  <?php else: ?>
  <div class="table-wrap">
  <table class="task-table">
    <thead>
      <tr>
        <th>ID</th>
        <th>Izenburua</th>
        <th>Lehentasuna</th>
        <th>Egoera</th>
        <th>Ekintzak</th>
      </tr>
    </thead>
    <tbody>
    <?php
    $doneHeading = false;
    foreach ($sorted as $t):
        $tid = (int)($t['id'] ?? 0);
        $p = $t['priority'] ?? '';
        $s = $t['status'] ?? '';
        $title = htmlspecialchars($t['title'] ?? '');
        $hasDesc = trim($t['description'] ?? '') !== '';
        if ($s === 'done' && !$doneHeading):
            $doneHeading = true;
    ?>
      <tr class="task-divider"><th colspan="5" scope="colgroup">Eginda · <?= $doneCount ?></th></tr>
    <?php endif; ?>
      <tr class="task<?= $s === 'done' ? ' is-done' : '' ?><?= $hasDesc ? ' has-desc' : '' ?>">
        <td class="num"><?= $tid ?></td>
        <td class="task-title">
          <?php if ($hasDesc): ?>
          <button type="button" class="row-toggle" aria-expanded="false" aria-controls="desc-<?= $tid ?>"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg><span class="task-name"><?= $title ?></span></button>
          <?php else: ?>
          <span class="task-plain"><span class="task-name"><?= $title ?></span> <span class="hint">· deskribapenik ez</span></span>
          <?php endif; ?>
        </td>
        <td><span class="badge badge-prio-<?= htmlspecialchars($p) ?>"><?= $PRIORITIES[$p] ?? htmlspecialchars($p) ?></span></td>
        <td>
          <form method="POST" action="egitekoak.php" class="status-form">
            <input type="hidden" name="action" value="status">
            <input type="hidden" name="id" value="<?= (int)($t['id'] ?? 0) ?>">
            <div class="status-switch" role="group" aria-label="Egoera">
              <?php foreach ($STATUS_ICONS as $k => $icon): ?>
              <button type="submit" name="status" value="<?= $k ?>" class="status-<?= $k ?>" title="<?= $STATUSES[$k] ?>" aria-label="<?= $STATUSES[$k] ?>" aria-pressed="<?= $s === $k ? 'true' : 'false' ?>"<?= $s === $k ? ' disabled' : '' ?>><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><?= $icon ?></svg><?php if ($s === $k): ?><span><?= $STATUSES[$k] ?></span><?php endif; ?></button>
              <?php endforeach; ?>
            </div>
          </form>
        </td>
        <td class="actions">
          <a href="egitekoak.php?edit=<?= (int)($t['id'] ?? 0) ?>" class="btn btn-secondary btn-icon" title="Editatu" aria-label="Editatu"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></a>
          <form method="POST" action="egitekoak.php" onsubmit="return confirm('Ziur zaude?')">
            <input type="hidden" name="action" value="delete">
            <input type="hidden" name="id" value="<?= (int)($t['id'] ?? 0) ?>">
            <button type="submit" class="btn btn-danger btn-icon" title="Ezabatu" aria-label="Ezabatu"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg></button>
          </form>
        </td>
      </tr>
      <?php if ($hasDesc): ?>
      <tr class="task-desc<?= $s === 'done' ? ' is-done' : '' ?>" id="desc-<?= $tid ?>" hidden>
        <td></td>
        <td colspan="4"><?= description_html($t['description']) ?></td>
      </tr>
      <?php endif; ?>
    <?php endforeach; ?>
    </tbody>
  </table>
  </div>
  <?php endif; ?>
</div>

</main>

<script>
(function () {
  var table = document.querySelector('.task-table');
  if (!table) return;
  var KEY = 'ez13-egitekoak'; // open rows, kept across a status change

  function setOpen(row, open) {
    var btn = row.querySelector('.row-toggle');
    btn.setAttribute('aria-expanded', open);
    document.getElementById(btn.getAttribute('aria-controls')).hidden = !open;
    row.classList.toggle('is-open', open);
  }

  table.addEventListener('click', function (e) {
    var row = e.target.closest('tr.has-desc');
    if (!row) return;
    // The other controls of the row keep their own action
    if (e.target.closest('a, form, button:not(.row-toggle)')) return;
    if (String(window.getSelection())) return; // selecting text is not a click
    setOpen(row, !row.classList.contains('is-open'));
  });

  table.addEventListener('submit', function (e) {
    if (!e.target.matches('.status-form')) return;
    var open = Array.from(table.querySelectorAll('.is-open .row-toggle'), function (b) {
      return b.getAttribute('aria-controls');
    });
    try { sessionStorage.setItem(KEY, JSON.stringify({ open: open })); } catch (err) {}
  });

  try {
    var saved = JSON.parse(sessionStorage.getItem(KEY));
    sessionStorage.removeItem(KEY);
    if (saved) {
      saved.open.forEach(function (id) {
        var btn = table.querySelector('[aria-controls="' + id + '"]');
        if (btn) setOpen(btn.closest('tr'), true);
      });
    }
  } catch (err) {}
})();
</script>
<script src="modal.js?v=1"></script>

</body>
</html>
