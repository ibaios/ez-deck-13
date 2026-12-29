<?php
// Download statistics: how many times the plugin downloaded each game's
// installers (POST /api/stats/download in ../index.php). Counts are totals per
// game id, all installers together, with no dates: a reinstall counts again.
error_reporting(0);
header('Cache-Control: no-store, no-cache, must-revalidate');
$HUB_FILE = __DIR__ . '/../data/hub-ofiziala.json';
$STATS_FILE = __DIR__ . '/../stats/downloads.json';

// Labels (keep in step with $STORES and $ROM_SYSTEMS in jokoak.php)
$STORE_LABELS = ['steam' => 'Steam', 'gog' => 'GOG', 'epic' => 'Epic', 'itchio' => 'itch.io'];
$SYSTEM_LABELS = [
    'nes' => 'NES', 'snes' => 'SNES', 'gb' => 'Game Boy', 'gbc' => 'Game Boy Color',
    'gba' => 'Game Boy Advance', 'mastersystem' => 'Master System', 'gamegear' => 'Game Gear', 'megadrive' => 'Mega Drive', 'n64' => 'Nintendo 64', 'nds' => 'Nintendo DS',
];

function read_json($path) {
    $content = @file_get_contents($path);
    return $content !== false ? json_decode($content, true) : null;
}

// The hub's games, from its sources that are local .json files (as jokoak.php
// edits them). The same game (same id) in several sources is listed once.
function load_hub_games() {
    global $HUB_FILE;
    $hub = read_json($HUB_FILE);
    $sources = is_array($hub['sources'] ?? null) ? $hub['sources'] : [];
    $games = [];
    foreach ($sources as $i => $url) {
        $path = parse_url((string)$url, PHP_URL_PATH);
        $name = $path ? basename($path) : '';
        if (!preg_match('/^[a-zA-Z0-9\-_]+\.json$/', $name)) continue;
        $list = read_json(__DIR__ . '/../data/' . $name);
        if (!is_array($list)) continue;
        foreach ($list as $g) {
            $id = is_array($g) ? (string)($g['id'] ?? '') : '';
            if ($id !== '' && !isset($games[$id])) $games[$id] = $g + ['_source' => $i];
        }
    }
    return $games;
}

$counts = read_json($STATS_FILE);
$statsMissing = !is_array($counts);
if ($statsMissing) $counts = [];

$rows = [];
foreach (load_hub_games() as $id => $g) {
    $storeIds = is_array($g['storeIds'] ?? null) ? $g['storeIds'] : [];
    if (!isset($storeIds['steam']) && !empty($g['steamId'])) $storeIds['steam'] = (string)$g['steamId'];
    $systems = [];
    foreach ((is_array($g['roms'] ?? null) ? $g['roms'] : []) as $r) {
        if (is_array($r) && !empty($r['system'])) $systems[] = (string)$r['system'];
    }
    $rows[] = [
        'id'          => $id,
        'source'      => (int)($g['_source'] ?? 0), // for the edit link (jokoak.php?source=)
        'title'       => (string)($g['title'] ?? $id),
        'kind'        => $systems ? 'rom' : 'pc',
        'sources'     => $systems ? array_values(array_unique($systems)) : array_keys(array_filter($storeIds, fn($v) => $v !== '' && $v !== null)),
        'author'      => trim((string)($g['author'] ?? '')),
        'official'    => !empty($g['official']),
        'dlc'         => !empty($g['dlc']),
        'demo'        => !empty($g['demo']),
        'installers'  => is_array($g['installers'] ?? null) ? count($g['installers']) : 0,
        'lastUpdated' => (string)($g['lastUpdated'] ?? ''),
        'downloads'   => (int)($counts[$id] ?? 0),
    ];
}

// Counted ids that no game has now (deleted games, or ids changed after a store id was corrected)
$known = array_column($rows, 'id');
$orphans = [];
foreach ($counts as $id => $n) {
    if (!in_array((string)$id, $known, true)) $orphans[] = ['id' => (string)$id, 'downloads' => (int)$n];
}
usort($orphans, fn($a, $b) => $b['downloads'] <=> $a['downloads']);

$JSON = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP;
?>
<!DOCTYPE html>
<html lang="eu">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Estatistikak</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,600..800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap">
<link rel="stylesheet" href="admin.css?v=9">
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
      <li><a href="egitekoak.php">Egitekoak</a></li>
      <li><a href="estatistikak.php" aria-current="page">Estatistikak</a></li>
    </ul>
  </div>
</nav>

<header class="page-head">
  <div class="wrap">
    <p class="eyebrow">Administrazioa · estatistikak</p>
    <h1>Deskargen estatistikak</h1>
    <p class="stats-intro">Pluginak joko bakoitzaren instalatzaileak zenbat aldiz deskargatu dituen, instalatzaile guztiak batera. Hasieratik kontatutako guztizkoak dira, datarik gabe; berrinstalatzeak ere kontatzen dira.</p>
  </div>
</header>

<main class="wrap">

<?php if ($statsMissing): ?>
  <div class="msg-err">Ez dago deskargen fitxategirik (stats/downloads.json) edo ezin da irakurri. Pluginak lehen deskarga jakinarazten duenean sortuko da.</div>
<?php endif; ?>

<!-- FILTERS: they apply to everything below -->
<div class="card">
  <div class="filter-bar stats-filters">
    <input type="search" id="f-text" placeholder="Bilatu izena, IDa, egilea…" aria-label="Bilatu">
    <select id="f-kind" aria-label="Mota">
      <option value="">Mota guztiak</option>
      <option value="pc">Ordenagailurako jokoak</option>
      <option value="rom">Kontsolarako ROMak</option>
    </select>
    <select id="f-source" aria-label="Denda edo plataforma">
      <option value="">Denda eta plataforma guztiak</option>
      <optgroup label="Dendak">
        <?php foreach ($STORE_LABELS as $k => $l): ?><option value="<?= $k ?>"><?= htmlspecialchars($l) ?></option><?php endforeach; ?>
      </optgroup>
      <optgroup label="Kontsolak">
        <?php foreach ($SYSTEM_LABELS as $k => $l): ?><option value="<?= $k ?>"><?= htmlspecialchars($l) ?></option><?php endforeach; ?>
      </optgroup>
    </select>
    <select id="f-flag" aria-label="Ezaugarria">
      <option value="">Ezaugarri guztiak</option>
      <option value="official">Ofizialak</option>
      <option value="unofficial">Ez ofizialak</option>
      <option value="dlc">DLCak</option>
      <option value="demo">Demoak</option>
    </select>
    <select id="f-author" aria-label="Egilea">
      <option value="">Egile guztiak</option>
    </select>
    <label class="filter-check"><input type="checkbox" id="f-zero"> Deskargarik gabekoak ere bai</label>
  </div>
  <p class="hint" id="f-summary" aria-live="polite"></p>
</div>

<!-- SUMMARY -->
<section class="stat-tiles" aria-label="Laburpena">
  <div class="stat-tile">
    <p class="stat-label">Deskargak guztira</p>
    <p class="stat-value" id="t-total">0</p>
    <p class="stat-sub" id="t-total-sub"></p>
  </div>
  <div class="stat-tile">
    <p class="stat-label">Deskargak dituzten jokoak</p>
    <p class="stat-value" id="t-games">0</p>
    <p class="stat-sub" id="t-games-sub"></p>
  </div>
  <div class="stat-tile">
    <p class="stat-label">Joko bakoitzeko batez beste</p>
    <p class="stat-value" id="t-avg">0</p>
    <p class="stat-sub" id="t-avg-sub"></p>
  </div>
  <div class="stat-tile stat-tile-top">
    <p class="stat-label">Gehien deskargatua</p>
    <p class="stat-value stat-value-title" id="t-top">—</p>
    <p class="stat-sub" id="t-top-sub"></p>
  </div>
</section>

<!-- RANKING -->
<div class="card">
  <div class="card-head">
    <h2>Jokoen sailkapena <span class="count" id="rank-count">0</span></h2>
    <label class="sort-field">Ordena
      <select id="f-sort">
        <option value="downloads">Deskargak</option>
        <option value="title">Izena</option>
        <option value="updated">Azken eguneratzea</option>
      </select>
    </label>
  </div>
  <ol class="rank-list" id="rank-list"></ol>
  <p class="installer-empty" id="rank-empty" hidden>Ez dago iragazkiekin bat datorren jokorik.</p>
  <div class="rank-more" id="rank-more" hidden>
    <button type="button" class="btn btn-secondary btn-small" id="rank-more-btn"></button>
  </div>
</div>

<!-- BREAKDOWNS -->
<div class="stats-grid">
  <div class="card">
    <h2>Egileak</h2>
    <ol class="bar-list" id="by-author"></ol>
  </div>
  <div class="card">
    <h2>Dendak eta plataformak</h2>
    <ol class="bar-list" id="by-source"></ol>
    <p class="hint">Denda batean baino gehiagotan dagoen joko baten deskargak denda bakoitzean kontatzen dira.</p>
  </div>
</div>

<?php if ($orphans): ?>
<div class="card">
  <h2>Zerrendan ez dauden IDak <span class="count"><?= count($orphans) ?></span></h2>
  <p class="hint" style="margin: -8px 0 12px">Jokorik ez duten IDen deskargak: ezabatutako jokoak, edo IDa aldatu zaienak (denda baten IDa zuzentzean). Ez dira goiko zenbakietan sartzen.</p>
  <div class="table-wrap">
    <table>
      <thead><tr><th>IDa</th><th>Deskargak</th></tr></thead>
      <tbody>
        <?php foreach ($orphans as $o): ?>
          <tr><td class="mono"><?= htmlspecialchars($o['id']) ?></td><td class="num"><?= $o['downloads'] ?></td></tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</div>
<?php endif; ?>

<script>
const GAMES = <?= json_encode($rows, $JSON) ?>;
const SOURCE_LABELS = <?= json_encode($STORE_LABELS + $SYSTEM_LABELS, $JSON) ?>;
const TOP_SHOWN = 25;

const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('eu-ES');
// Basque: "1" goes after the noun ("deskarga 1"), other numbers before it ("2 deskarga")
const countOf = (n, noun) => n === 1 ? noun + ' 1' : fmt(n) + ' ' + noun;
const pct = (n, total) => total ? '%' + (n / total * 100).toLocaleString('eu-ES', { maximumFractionDigits: n / total < 0.1 ? 1 : 0 }) : '%0';
const escHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Authors for the filter, most downloaded first
(function () {
    const byAuthor = new Map();
    for (const g of GAMES) if (g.author) byAuthor.set(g.author, (byAuthor.get(g.author) || 0) + g.downloads);
    const sel = $('f-author');
    [...byAuthor].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).forEach(([a]) => {
        const o = document.createElement('option');
        o.value = a; o.textContent = a;
        sel.appendChild(o);
    });
})();

let showAll = false;

function filtered() {
    const words = $('f-text').value.toLowerCase().split(/\s+/).filter(Boolean);
    const kind = $('f-kind').value, source = $('f-source').value, flag = $('f-flag').value, author = $('f-author').value;
    const withZero = $('f-zero').checked;
    return GAMES.filter(g => {
        if (!withZero && g.downloads === 0) return false;
        if (kind && g.kind !== kind) return false;
        if (source && !g.sources.includes(source)) return false;
        if (author && g.author !== author) return false;
        if (flag === 'official' && !g.official) return false;
        if (flag === 'unofficial' && g.official) return false;
        if (flag === 'dlc' && !g.dlc) return false;
        if (flag === 'demo' && !g.demo) return false;
        const hay = (g.title + ' ' + g.id + ' ' + g.author).toLowerCase();
        return words.every(w => hay.includes(w));
    });
}

function sourceBadges(g) {
    return g.sources.map(s => `<span class="badge badge-platform">${escHtml(SOURCE_LABELS[s] || s)}${g.kind === 'rom' ? ' ROMa' : ''}</span>`).join('')
        + (g.official ? '<span class="badge badge-yes badge-platform">ofiziala</span>' : '')
        + (g.dlc ? '<span class="badge badge-platform">DLC</span>' : '')
        + (g.demo ? '<span class="badge badge-platform">demoa</span>' : '');
}

function renderTiles(list) {
    const total = list.reduce((s, g) => s + g.downloads, 0);
    const counted = list.filter(g => g.downloads > 0);
    $('t-total').textContent = fmt(total);
    $('t-total-sub').textContent = counted.length === 1 ? 'joko bakarrean' : fmt(counted.length) + ' jokoren artean';
    $('t-games').textContent = fmt(counted.length);
    $('t-games-sub').textContent = 'hub-eko ' + fmt(GAMES.length) + ' jokotatik';
    $('t-avg').textContent = counted.length ? (total / counted.length).toLocaleString('eu-ES', { maximumFractionDigits: 1 }) : '0';
    $('t-avg-sub').textContent = 'deskargak dituzten jokoen artean';
    const top = counted.slice().sort((a, b) => b.downloads - a.downloads)[0];
    $('t-top').textContent = top ? top.title : '—';
    $('t-top-sub').textContent = top ? countOf(top.downloads, 'deskarga') + ' · ' + pct(top.downloads, total) : '';
}

function renderRanking(list) {
    const sort = $('f-sort').value;
    const total = list.reduce((s, g) => s + g.downloads, 0);
    const max = Math.max(1, ...list.map(g => g.downloads));
    // Rank by downloads (ties share a rank), whatever the shown order
    const byDl = list.slice().sort((a, b) => b.downloads - a.downloads);
    const rank = new Map();
    byDl.forEach((g, i) => rank.set(g.id, i > 0 && g.downloads === byDl[i - 1].downloads ? rank.get(byDl[i - 1].id) : i + 1));
    const shown = sort === 'title' ? list.slice().sort((a, b) => a.title.localeCompare(b.title))
        : sort === 'updated' ? list.slice().sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated) || b.downloads - a.downloads)
        : byDl;
    const visible = showAll ? shown : shown.slice(0, TOP_SHOWN);

    $('rank-count').textContent = list.length;
    $('rank-empty').hidden = list.length > 0;
    $('rank-list').innerHTML = visible.map(g => {
        const r = rank.get(g.id);
        const w = g.downloads ? Math.max(1.5, g.downloads / max * 100) : 0;
        const tip = `${g.title}: ${countOf(g.downloads, 'deskarga')} (${pct(g.downloads, total)})`;
        return `<li class="rank-row${r <= 3 && g.downloads ? ' is-podium' : ''}" data-tip="${escHtml(tip)}">
          <span class="rank-pos">${g.downloads ? r : '–'}</span>
          <span class="rank-main">
            <a class="rank-title" href="jokoak.php?source=${g.source}&edit=${encodeURIComponent(g.id)}">${escHtml(g.title)}</a>
            <span class="rank-meta">${sourceBadges(g)}${g.author ? `<span class="rank-author">${escHtml(g.author)}</span>` : ''}</span>
          </span>
          <span class="rank-bar" aria-hidden="true"><span style="width:${w}%"></span></span>
          <span class="rank-value"><b>${fmt(g.downloads)}</b><small>${pct(g.downloads, total)}</small></span>
        </li>`;
    }).join('');
    const more = $('rank-more');
    more.hidden = shown.length <= TOP_SHOWN;
    $('rank-more-btn').textContent = showAll ? `Erakutsi lehen ${TOP_SHOWN}ak bakarrik` : `Erakutsi guztiak (${shown.length})`;
}

function renderBars(el, entries, total) {
    const max = Math.max(1, ...entries.map(e => e[1]));
    el.innerHTML = entries.length ? entries.map(([label, n, games]) => `
      <li data-tip="${escHtml(label + ': ' + countOf(n, 'deskarga') + ', ' + countOf(games, 'joko'))}">
        <span class="bar-label">${escHtml(label)}</span>
        <span class="rank-bar" aria-hidden="true"><span style="width:${n ? Math.max(1.5, n / max * 100) : 0}%"></span></span>
        <span class="rank-value"><b>${fmt(n)}</b><small>${pct(n, total)}</small></span>
      </li>`).join('') : '<li class="bar-empty">Daturik ez.</li>';
}

function renderBreakdowns(list) {
    const total = list.reduce((s, g) => s + g.downloads, 0);
    const group = keyOf => {
        const m = new Map();
        for (const g of list) for (const k of keyOf(g)) {
            const e = m.get(k) || [k, 0, 0];
            e[1] += g.downloads; e[2] += 1;
            m.set(k, e);
        }
        return [...m.values()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    };
    renderBars($('by-author'), group(g => [g.author || '(egilerik gabe)']).slice(0, 12), total);
    renderBars($('by-source'), group(g => g.sources.length ? g.sources : ['(dendarik gabe)'])
        .map(([k, n, c]) => [SOURCE_LABELS[k] || k, n, c]), total);
}

const FILTER_KEY = 'ezdeck13-admin-stats-filter';
const controls = ['f-text', 'f-kind', 'f-source', 'f-flag', 'f-author', 'f-sort', 'f-zero'];

function render() {
    const list = filtered();
    const active = ['f-text', 'f-kind', 'f-source', 'f-flag', 'f-author'].some(id => $(id).value);
    $('f-summary').textContent = active ? 'Iragazkiak aplikatuta: zenbaki guztiak iragazitako jokoenak dira.' : '';
    renderTiles(list);
    renderRanking(list);
    renderBreakdowns(list);
    try {
        sessionStorage.setItem(FILTER_KEY, JSON.stringify(Object.fromEntries(controls.map(id => [id, $(id).type === 'checkbox' ? $(id).checked : $(id).value]))));
    } catch {}
}

try {
    const saved = JSON.parse(sessionStorage.getItem(FILTER_KEY) || 'null');
    if (saved) for (const id of controls) {
        if (!(id in saved)) continue;
        if ($(id).type === 'checkbox') $(id).checked = !!saved[id];
        else $(id).value = saved[id];
    }
} catch {}
controls.forEach(id => $(id).addEventListener('input', render));
$('rank-more-btn').addEventListener('click', () => { showAll = !showAll; render(); });
render();

// Tooltip for [data-tip] (fixed position, follows the hovered row)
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
        const bar = el.querySelector('.rank-bar') || el;
        const r = bar.getBoundingClientRect(), t = tip.getBoundingClientRect();
        const left = Math.min(Math.max(4, r.left + r.width / 2 - t.width / 2), window.innerWidth - t.width - 4);
        const top = r.top - t.height - 6 >= 4 ? r.top - t.height - 6 : r.bottom + 6;
        tip.style.left = left + 'px';
        tip.style.top = top + 'px';
    });
    window.addEventListener('scroll', () => { tip.hidden = true; }, true);
})();
</script>

</main>

</body>
</html>
