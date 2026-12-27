<?php
error_reporting(0);
header('Cache-Control: no-store, no-cache, must-revalidate');
$GAMES_FILE = __DIR__ . '/../data/all-games.json';
$DATA_FILE  = __DIR__ . '/../data/jarraipena.json';

// Tracking fields, keyed by game id in jarraipena.json.
// maintainer: who keeps the translation up to date. Unset until someone picks one.
$MAINTAINERS = ['translator', 'erauntsia'];
$BOOL_FIELDS = ['unityEngine', 'scriptGenerator', 'ezDeckInstaller', 'testedSteamDeck', 'testedDroidDeck'];
$TEXT_FIELDS = ['translator', 'notes'];
$JSON_FLAGS = JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES;

// Non-official games of all-games.json, sorted by title.
function load_games() {
    global $GAMES_FILE;
    $content = @file_get_contents($GAMES_FILE);
    $all = $content !== false ? json_decode($content, true) : null;
    if (!is_array($all)) return null;
    $games = array_values(array_filter($all, function ($g) {
        return is_array($g) && empty($g['official']) && ($g['id'] ?? '') !== '';
    }));
    usort($games, function ($a, $b) { return strcasecmp($a['title'] ?? '', $b['title'] ?? ''); });
    return $games;
}

function load_tracking() {
    global $DATA_FILE;
    $content = @file_get_contents($DATA_FILE);
    $data = $content !== false ? json_decode($content, true) : null;
    return is_array($data) ? $data : [];
}

// Read-modify-write under an exclusive lock, so two quick edits do not overwrite each other.
function save_field($id, $title, $field, $value) {
    global $DATA_FILE, $JSON_FLAGS;
    $fp = @fopen($DATA_FILE, 'c+');
    if (!$fp) return "Ezin da ireki datu-fitxategia.";
    if (!flock($fp, LOCK_EX)) { fclose($fp); return "Ezin da blokeatu datu-fitxategia."; }

    $raw = stream_get_contents($fp);
    $data = trim($raw) === '' ? [] : json_decode($raw, true);
    if (!is_array($data)) {
        // Never overwrite a file we could not parse.
        flock($fp, LOCK_UN);
        fclose($fp);
        return "Datu-fitxategia ez da JSON baliozkoa; ez da ezer aldatu.";
    }

    $entry = is_array($data[$id] ?? null) ? $data[$id] : [];
    $entry['title'] = $title; // only to make the file readable by hand
    if ($value === null) unset($entry[$field]);
    else $entry[$field] = $value;
    $data[$id] = $entry;
    ksort($data);

    $json = json_encode((object)$data, $JSON_FLAGS) . "\n";
    ftruncate($fp, 0);
    rewind($fp);
    $ok = fwrite($fp, $json) === strlen($json);
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    return $ok ? '' : "Ezin izan da datu-fitxategia idatzi.";
}

// Row colour: red while nobody is set to maintain it; otherwise, once the installer
// exists, green when both devices are tested, light green when one test is missing,
// yellow when none is done yet. Mirrored by rowState() in the page script.
function row_state($t) {
    global $MAINTAINERS;
    if (!in_array($t['maintainer'] ?? '', $MAINTAINERS, true)) return 'row-unassigned';
    if (empty($t['ezDeckInstaller'])) return '';
    $tested = (int)!empty($t['testedSteamDeck']) + (int)!empty($t['testedDroidDeck']);
    return ['row-untested', 'row-partial', 'row-done'][$tested];
}

function respond($status, $body) {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

$games = load_games();

// ── Saving one cell: POST {id, field, value} as JSON ─────────────
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $req = json_decode(file_get_contents('php://input'), true);
    if (!is_array($req)) respond(400, ['ok' => false, 'error' => "Eskaera baliogabea."]);
    if ($games === null) respond(500, ['ok' => false, 'error' => "Ezin da irakurri all-games.json."]);

    $id = (string)($req['id'] ?? '');
    $field = (string)($req['field'] ?? '');
    $value = $req['value'] ?? null;

    $game = null;
    foreach ($games as $g) if ($g['id'] === $id) { $game = $g; break; }
    if (!$game) respond(404, ['ok' => false, 'error' => "Ez da aurkitu jokoa ($id)."]);

    if ($field === 'maintainer') {
        // '' clears the choice
        if ($value !== '' && !in_array($value, $MAINTAINERS, true)) respond(400, ['ok' => false, 'error' => "Mantentzaile baliogabea."]);
        if ($value === '') $value = null;
    } elseif (in_array($field, $BOOL_FIELDS, true)) {
        if (!is_bool($value)) respond(400, ['ok' => false, 'error' => "Balio baliogabea."]);
    } elseif (in_array($field, $TEXT_FIELDS, true)) {
        if (!is_string($value)) respond(400, ['ok' => false, 'error' => "Balio baliogabea."]);
        $value = trim(str_replace("\r\n", "\n", $value));
    } else {
        respond(400, ['ok' => false, 'error' => "Eremu ezezaguna."]);
    }

    $error = save_field($id, $game['title'] ?? '', $field, $value);
    if ($error) respond(500, ['ok' => false, 'error' => $error]);
    respond(200, ['ok' => true, 'value' => $value ?? '']);
}

$tracking = load_tracking();
$h = function ($s) { return htmlspecialchars((string)$s, ENT_QUOTES); };

// Checkbox cell. With a $value, it is one option of a field that holds a single value
// (maintainer): the page script unchecks the other options of the row.
function check_cell($field, $value, $checked, $label, $extraClass = '') {
    $valueAttr = $value !== '' ? ' value="' . $value . '"' : '';
    return '<td class="cell-check' . $extraClass . '"><label title="' . $label . '">'
        . '<input class="tick" type="checkbox" data-field="' . $field . '"' . $valueAttr . ($checked ? ' checked' : '') . ' aria-label="' . $label . '">'
        . '</label></td>';
}
?>
<!DOCTYPE html>
<html lang="eu">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Jarraipena</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,600..800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap">
<link rel="stylesheet" href="admin.css?v=15">
</head>
<body class="page-wide">

<nav class="topnav" aria-label="Administrazioa">
  <div class="wrap">
    <a class="brand" href="jokoak.php">Ez Deck <span>13</span><small>admin</small></a>
    <ul>
      <li><a href="jokoak.php">Jokoak</a></li>
      <li><a href="jarraipena.php" aria-current="page">Jarraipena</a></li>
      <li><a href="hub.php">Hubak</a></li>
      <li><a href="instalazio-sortzailea.php">Script sortzailea</a></li>
      <li><a href="egitekoak.php">Egitekoak</a></li>
      <li><a href="estatistikak.php">Estatistikak</a></li>
    </ul>
  </div>
</nav>

<header class="page-head">
  <div class="wrap">
    <p class="eyebrow">Administrazioa · jarraipena</p>
    <h1>Jarraipena</h1>
  </div>
</header>

<main class="wrap">

<?php if ($games === null): ?>
  <div class="msg-err">Ezin da irakurri <code>all-games.json</code>.</div>
<?php else: ?>

<!-- Overall progress: filled in by updateProgress() -->
<div class="card progress-card">
  <h2>Aurrerapena <span class="count" id="progress-total"></span></h2>
  <div class="progress-bar" id="progress-bar" role="img"></div>
  <ul class="progress-legend" id="progress-legend"></ul>
</div>

<div class="card">
  <h2>Joko ez-ofizialak <span class="count" id="row-count"><?= count($games) ?></span></h2>
  <div class="filter-bar">
    <input type="search" id="filter" placeholder="Bilatu izenburua, itzultzailea edo oharrak…" aria-label="Bilatu">
    <p class="save-status" id="save-status" role="status" aria-live="polite">Aldaketak berehala gordetzen dira.</p>
  </div>

  <div class="table-wrap track-wrap">
  <table class="track-table">
    <thead>
      <tr>
        <th rowspan="2">Izenburua</th>
        <th rowspan="2">Itzultzailea</th>
        <th colspan="2" class="col-group group-start">Nork mantenduko du?</th>
        <th rowspan="2" class="col-check group-start">Unity motorra<span class="tally" data-tally="unityEngine"></span></th>
        <th rowspan="2" class="col-check">Script sortzailea erabil daiteke<span class="tally" data-tally="scriptGenerator"></span></th>
        <th rowspan="2" class="col-check">Ez Deck 13rako instalatzailea sortuta<span class="tally" data-tally="ezDeckInstaller"></span></th>
        <th colspan="2" class="col-group group-start">Probatuta</th>
        <th rowspan="2" class="group-start">Oharrak</th>
      </tr>
      <tr>
        <th class="col-check group-start">Itzultzaileak<span class="tally" data-tally="maintainer:translator"></span></th>
        <th class="col-check">Game Erauntsiak<span class="tally" data-tally="maintainer:erauntsia"></span></th>
        <th class="col-check group-start">Steam Deckean<span class="tally" data-tally="testedSteamDeck"></span></th>
        <th class="col-check">DroidDeckean<span class="tally" data-tally="testedDroidDeck"></span></th>
      </tr>
    </thead>
    <tbody id="track-body">
    <?php foreach ($games as $g):
        $id = $g['id'];
        $t = is_array($tracking[$id] ?? null) ? $tracking[$id] : [];
        $translator = array_key_exists('translator', $t) ? $t['translator'] : ($g['author'] ?? '');
        $maintainer = in_array($t['maintainer'] ?? '', $MAINTAINERS, true) ? $t['maintainer'] : '';
        $notes = $t['notes'] ?? '';
        $title = $g['title'] ?? $id;
    ?>
      <tr class="<?= row_state($t) ?>" data-id="<?= $h($id) ?>" data-title="<?= $h($title) ?>">
        <td class="cell-title"><?= $h($title) ?><small><?= $h($id) ?></small></td>
        <td class="cell-text"><input type="text" class="cell-input" data-field="translator" value="<?= $h($translator) ?>" aria-label="Itzultzailea: <?= $h($title) ?>"></td>
        <?= check_cell('maintainer', 'translator', $maintainer === 'translator', 'Itzultzaileak mantenduko du', ' group-start') ?>
        <?= check_cell('maintainer', 'erauntsia', $maintainer === 'erauntsia', 'Game Erauntsiak mantenduko du') ?>
        <?= check_cell('unityEngine', '', !empty($t['unityEngine']), 'Unity motorra', ' group-start cell-erauntsia') ?>
        <?= check_cell('scriptGenerator', '', !empty($t['scriptGenerator']), 'Instalazio-script sortzailea erabil daiteke', ' cell-erauntsia') ?>
        <?= check_cell('ezDeckInstaller', '', !empty($t['ezDeckInstaller']), 'Ez Deck 13rako instalatzailea sortuta') ?>
        <?= check_cell('testedSteamDeck', '', !empty($t['testedSteamDeck']), 'Steam Deckean probatuta', ' group-start') ?>
        <?= check_cell('testedDroidDeck', '', !empty($t['testedDroidDeck']), 'DroidDeckean probatuta') ?>
        <td class="cell-text cell-notes group-start"><textarea class="cell-input" data-field="notes" rows="1" aria-label="Oharrak: <?= $h($title) ?>"><?= $h($notes) ?></textarea></td>
      </tr>
    <?php endforeach; ?>
    </tbody>
  </table>
  </div>
  <p class="hint">Gelaxka bakoitza aldatu bezain laster gordetzen da (testua, gelaxkatik ateratzean). Testu-gelaxketan: <kbd>Enter</kbd> beheko lerrora, <kbd>Esc</kbd> aldaketa desegin; oharretan <kbd>Shift</kbd>+<kbd>Enter</kbd> lerro berria.</p>
</div>

<?php endif; ?>
</main>

<script>
(() => {
    const body = document.getElementById('track-body');
    if (!body) return;
    const rows = [...body.rows];
    const statusEl = document.getElementById('save-status');
    let pending = 0;

    function setStatus(text, isError) {
        statusEl.textContent = text;
        statusEl.classList.toggle('is-error', !!isError);
    }

    // When the translator maintains the game, its Unity and script generator cells are
    // hidden (admin.css, .cell-erauntsia), so those columns do not count that row.
    const HIDDEN_BY_TRANSLATOR = ['unityEngine', 'scriptGenerator'];
    const byTranslator = tr => tr.querySelector('input[data-field="maintainer"][value="translator"]').checked;

    // Column totals in the header: checked rows / all rows where the cell is shown.
    function updateTallies() {
        document.querySelectorAll('[data-tally]').forEach(el => {
            const [field, value] = el.dataset.tally.split(':');
            const sel = value
                ? `input[data-field="${field}"][value="${value}"]:checked`
                : `input[data-field="${field}"]:checked`;
            const counted = HIDDEN_BY_TRANSLATOR.includes(field) ? rows.filter(tr => !byTranslator(tr)) : rows;
            el.textContent = counted.filter(tr => tr.querySelector(sel)).length + '/' + counted.length;
        });
    }

    // Same rule as row_state() in PHP
    function rowState(tr) {
        const on = f => tr.querySelector(`input[data-field="${f}"]`).checked;
        tr.classList.remove('row-unassigned', 'row-done', 'row-partial', 'row-untested');
        if (!tr.querySelector('input[data-field="maintainer"]:checked')) {
            tr.classList.add('row-unassigned');
            return;
        }
        if (!on('ezDeckInstaller')) return;
        const tested = on('testedSteamDeck') + on('testedDroidDeck');
        tr.classList.add(['row-untested', 'row-partial', 'row-done'][tested]);
    }

    // Progress bar states, from most to least complete. Without an installer,
    // what matters is whether somebody is set to maintain the translation.
    const PROGRESS = [
        ['done', 'Bi gailuetan probatuta'],
        ['partial', 'Gailu batean probatuta'],
        ['created', 'Instalatzailea sortuta, probatu gabe'],
        ['assigned', 'Instalatzailerik gabe, mantentzailea erabakita'],
        ['unassigned', 'Instalatzailerik gabe, mantentzailea erabaki gabe'],
    ];

    function progressState(tr) {
        const on = f => tr.querySelector(`input[data-field="${f}"]`).checked;
        if (on('ezDeckInstaller')) {
            return ['created', 'partial', 'done'][on('testedSteamDeck') + on('testedDroidDeck')];
        }
        return tr.querySelector('input[data-field="maintainer"]:checked') ? 'assigned' : 'unassigned';
    }

    const progressBar = document.getElementById('progress-bar');
    const progressParts = PROGRESS.map(([state, label]) => {
        const segment = document.createElement('span');
        segment.className = 'progress-' + state;
        progressBar.append(segment);
        const item = document.createElement('li');
        const swatch = document.createElement('i');
        swatch.className = 'progress-' + state;
        const count = document.createElement('b');
        item.append(swatch, count, ' ' + label);
        document.getElementById('progress-legend').append(item);
        return { state, label, segment, count };
    });

    // Counts every game, whatever the search filter shows.
    function updateProgress() {
        const counts = {};
        rows.forEach(tr => {
            const state = progressState(tr);
            counts[state] = (counts[state] || 0) + 1;
        });
        progressParts.forEach(({ state, label, segment, count }) => {
            const n = counts[state] || 0;
            segment.hidden = n === 0;
            segment.style.flexGrow = n;
            segment.title = label + ': ' + n;
            count.textContent = n;
        });
        progressBar.setAttribute('aria-label',
            progressParts.map(p => p.label + ': ' + (counts[p.state] || 0)).join('; '));
        const done = counts.done || 0;
        document.getElementById('progress-total').textContent =
            done + '/' + rows.length + ' osatuta (%' + (rows.length ? Math.floor(done * 100 / rows.length) : 0) + ')';
    }

    function refreshView() {
        updateTallies();
        updateProgress();
        rows.forEach(rowState);
    }

    function flash(td, cls) {
        td.classList.remove('saved', 'error');
        void td.offsetWidth; // restart the animation
        td.classList.add(cls);
    }

    async function save(input, value) {
        const tr = input.closest('tr');
        const td = input.closest('td');
        td.classList.add('saving');
        pending++;
        try {
            const res = await fetch('jarraipena.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: tr.dataset.id, field: input.dataset.field, value }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.ok) throw new Error(data.error || 'HTTP ' + res.status);
            flash(td, 'saved');
            setStatus('Gordeta: ' + tr.dataset.title, false);
            return data;
        } catch (e) {
            flash(td, 'error');
            setStatus('Ez da gorde (' + tr.dataset.title + '): ' + e.message, true);
            return null;
        } finally {
            td.classList.remove('saving');
            pending--;
        }
    }

    // Checkboxes and the maintainer pair
    body.addEventListener('change', async e => {
        const input = e.target;
        if (!input.classList.contains('tick')) return;
        refreshView();
        if (input.dataset.field === 'maintainer') {
            // One choice or none: checking one unchecks the other, unchecking clears it.
            const options = input.closest('tr').querySelectorAll('input[data-field="maintainer"]');
            if (input.checked) options.forEach(o => { if (o !== input) o.checked = false; });
            refreshView();
            const ok = await save(input, input.checked ? input.value : '');
            options.forEach(o => {
                if (ok) o.defaultChecked = o.checked;
                else o.checked = o.defaultChecked; // put back the saved choice
            });
        } else {
            const ok = await save(input, input.checked);
            if (!ok) input.checked = !input.checked;
            else input.defaultChecked = input.checked;
        }
        refreshView();
    });

    // Text cells: saved when they lose focus with a changed value
    async function saveText(input) {
        if (input.value === input.defaultValue) return;
        const data = await save(input, input.value);
        if (data) {
            input.value = data.value;
            input.defaultValue = data.value;
            if (input.tagName === 'TEXTAREA') grow(input);
        }
    }
    body.addEventListener('focusout', e => {
        if (e.target.classList.contains('cell-input')) saveText(e.target);
    });

    function grow(ta) {
        ta.style.height = 'auto';
        ta.style.height = ta.scrollHeight + 2 + 'px';
    }
    body.querySelectorAll('textarea.cell-input').forEach(grow);
    body.addEventListener('input', e => {
        if (e.target.tagName === 'TEXTAREA') grow(e.target);
    });

    // Spreadsheet keys: Enter goes down, Escape reverts.
    body.addEventListener('keydown', e => {
        const input = e.target;
        if (!input.classList.contains('cell-input') || e.isComposing) return;
        if (e.key === 'Escape') {
            input.value = input.defaultValue;
            if (input.tagName === 'TEXTAREA') grow(input);
            input.blur();
        } else if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            let tr = input.closest('tr').nextElementSibling;
            while (tr && tr.hidden) tr = tr.nextElementSibling;
            const next = tr && tr.querySelector(`[data-field="${input.dataset.field}"]`);
            if (next) next.focus(); else input.blur();
        }
    });

    // Filter
    const filter = document.getElementById('filter');
    const countEl = document.getElementById('row-count');
    const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    filter.addEventListener('input', () => {
        const q = norm(filter.value.trim());
        let shown = 0;
        rows.forEach(tr => {
            const text = norm([tr.dataset.title, tr.dataset.id,
                ...[...tr.querySelectorAll('.cell-input')].map(i => i.value)].join(' '));
            tr.hidden = q !== '' && !text.includes(q);
            if (!tr.hidden) shown++;
        });
        countEl.textContent = q ? shown + '/' + rows.length : rows.length;
    });

    window.addEventListener('beforeunload', e => {
        const active = document.activeElement;
        const unsaved = active && active.classList.contains('cell-input') && active.value !== active.defaultValue;
        if (pending > 0 || unsaved) e.preventDefault();
    });

    refreshView();
})();
</script>

</body>
</html>
