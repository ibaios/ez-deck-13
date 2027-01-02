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

// The games list's platform filter: names of the $PLATFORMS keys
const FILTER_PLATFORMS = [
    'linux-x64'   => 'GNU/Linux + Steam Deck',
    'linux-arm64' => 'Gailu mugikorrak',
    'windows-x64' => 'Windows',
];

// Platforms an installer declares. Old entries have none: the plugin treats
// them as "linux-any", i.e. both Linux architectures. Patches (console ROM
// games) have none: the plugin applies them itself.
function installer_platforms($inst) {
    global $PLATFORMS;
    if (($inst['type'] ?? '') === 'patch') return [];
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

// Consoles a ROM game can be for: key => [name, short name]. The key is the
// game id's prefix ("snes:<crc32>") and names the list in rom-dats/<key>.json
// (tools/update-rom-dats.py). Keep in step with _ROM_SYSTEMS in plugin/main.py.
$ROM_SYSTEMS = [
    'nes'       => ['Nintendo (NES)',        'NES'],
    'snes'      => ['Super Nintendo (SNES)', 'SNES'],
    'gb'        => ['Game Boy',              'GB'],
    'gbc'       => ['Game Boy Color',        'GBC'],
    'gba'       => ['Game Boy Advance',      'GBA'],
    'mastersystem' => ['Master System',      'SMS'],
    'gamegear'  => ['Game Gear',             'GG'],
    'megadrive' => ['Mega Drive',            'MD'],
    'n64'       => ['Nintendo 64',           'N64'],
    'nds'       => ['Nintendo DS',           'NDS'],
];

// N64 ROM byte orders: big-endian (z64, No-Intro's), byte-swapped (v64),
// little-endian (n64). N64 games are identified by the z64 CRC32 (the plugin
// reads the user's file in that order); an N64 patch says which order it was
// made from (installer "byteOrder"), and the plugin converts the ROM to it.
const N64_BYTE_ORDERS = ['z64', 'v64', 'n64'];

// A console ROM game lists in "roms" the dumps its translation is made for:
// [{"system": "snes", "name": "Super Mario World (USA)", "crc32": "b19ed489",
//   "size": 524288}]. The plugin recognises the ROM file by its CRC32: for NES
// and SNES, of the ROM without its header (iNES / copier header), whatever
// header the user's file has; for N64, of the ROM in z64 byte order. PC games
// have no "roms".
function game_roms($g) {
    return is_array($g['roms'] ?? null) ? array_values(array_filter($g['roms'], 'is_array')) : [];
}

function is_rom_game($g) {
    return (bool)game_roms($g);
}

// URL from the JSON → HTML: a link if it's http(s)
function url_html($url) {
    $text = htmlspecialchars($url);
    return preg_match('#^https?://#i', $url) ? "<a href=\"$text\" target=\"_blank\" rel=\"noopener\">$text</a>" : $text;
}

// Plain text from the JSON → HTML, keeping its line breaks
function text_html($text) {
    return nl2br(htmlspecialchars(trim((string)$text)));
}

// The ROM from the form, as submitted (for re-rendering it after an error).
function posted_rom() {
    $raw = is_array($_POST['rom'] ?? null) ? $_POST['rom'] : [];
    return [
        'system' => trim((string)($raw['system'] ?? '')),
        'name'   => trim((string)($raw['name'] ?? '')),
        'crc32'  => strtolower(trim((string)($raw['crc32'] ?? ''))),
        'size'   => trim((string)($raw['size'] ?? '')),
    ];
}

// The No-Intro dump (rom-dats/<system>.json entry) with this CRC32, also when it
// is one of its alternative CRC32s (NES: with an NES 2.0 or iNES 1.0 header;
// N64: in v64 byte order).
function rom_dat_entry($system, $crc) {
    $path = __DIR__ . '/rom-dats/' . $system . '.json';
    $list = is_file($path) ? json_decode((string)file_get_contents($path), true) : null;
    if (!is_array($list)) return null;
    foreach ($list as $e) {
        if (($e[1] ?? '') === $crc) return $e;
        if (is_array($e[3] ?? null) && in_array($crc, array_values($e[3]), true)) return $e;
    }
    return null;
}

// The form's ROM, checked: [rom, null] or [null, error message]. Only the
// first dump is edited in the form; others (added by hand) are kept.
function collect_rom() {
    global $ROM_SYSTEMS;
    $rom = posted_rom();
    if (!isset($ROM_SYSTEMS[$rom['system']])) return [null, 'Aukeratu ROMaren plataforma.'];
    if (!preg_match('/^[0-9a-f]{8}$/', $rom['crc32'])) return [null, 'ROMaren CRC32ak 8 karaktere hamaseitar izan behar ditu.'];
    if ($rom['size'] !== '' && !ctype_digit($rom['size'])) return [null, 'ROMaren tamainak zenbaki bat izan behar du (byteak).'];
    // An alternative CRC32 (e.g. NES with its header, N64 v64): the one games are identified by
    $dat = rom_dat_entry($rom['system'], $rom['crc32']);
    if ($dat && $dat[1] !== $rom['crc32']) {
        $rom['crc32'] = $dat[1];
        $rom['size'] = (string)$dat[2];
        if ($rom['name'] === '') $rom['name'] = $dat[0];
    }
    $out = ['system' => $rom['system'], 'name' => $rom['name'], 'crc32' => $rom['crc32']];
    if ($rom['size'] !== '') $out['size'] = (int)$rom['size'];
    return [$out, null];
}

// A ROM game's id: "<system>:<crc32>" of its first dump, e.g. "snes:b19ed489".
// Like store ids, kept on update while that dump is still listed.
function updated_rom_game_id($oldId, $roms) {
    foreach ($roms as $r) {
        if ($oldId !== null && ($r['system'] ?? '') . ':' . ($r['crc32'] ?? '') === $oldId) return $oldId;
    }
    return $roms ? $roms[0]['system'] . ':' . $roms[0]['crc32'] : null;
}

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
// Alternative URLs ("altUrl") whose file is not the same as the main URL's.
$altUrlErrors = [];

// Why the installers can't be saved, or null if they can.
function installers_error() {
    global $checksumErrors, $altUrlErrors;
    if ($checksumErrors) {
        return "Ezin izan da fitxategia deskargatu checksum-a kalkulatzeko: " . implode(', ', array_keys($checksumErrors));
    }
    if ($altUrlErrors) {
        return "Ordezko URLko fitxategia ez da URL nagusiko fitxategiaren berdina: " . implode(', ', array_keys($altUrlErrors));
    }
    return null;
}

// Checksum of an installer's file ('' if it has no URL or on failure). $altUrl, a
// mirror used by the plugin when $url fails, must have the same file. Errors go to
// $checksumErrors and $altUrlErrors. $cache: url => SHA-256 (null: failed), because
// several installers often share the same URL.
function installer_checksum($url, $altUrl, &$cache) {
    global $checksumErrors, $altUrlErrors;
    foreach ([$url, $altUrl] as $u) {
        if ($u === '') continue;
        if (!array_key_exists($u, $cache)) $cache[$u] = compute_checksum($u);
        if ($cache[$u] === null) $checksumErrors[$u] = true;
    }
    $checksum = $cache[$url] ?? '';
    $altChecksum = $cache[$altUrl] ?? '';
    if ($checksum !== '' && $altChecksum !== '' && $checksum !== $altChecksum) $altUrlErrors[$altUrl] = true;
    return $checksum;
}

// The platforms checked in the form for an installer (or the uninstaller).
function posted_platforms($inst) {
    global $PLATFORMS;
    return array_values(array_intersect(array_keys($PLATFORMS), is_array($inst['platforms'] ?? null) ? $inst['platforms'] : []));
}

// Installer types: PC games run a script ("shell") or a program ("app");
// console ROM games get a patch (IPS/BPS) the plugin applies to the ROM.
// N64 patches also say which byte order they were made from (byteOrder).
// $cache: see installer_checksum().
function collect_installers($kind, &$cache) {
    $romSystem = (string)($_POST['rom']['system'] ?? '');
    $raw = $_POST['installers'] ?? [];
    if (!is_array($raw)) return [];
    $installers = [];
    foreach ($raw as $inst) {
        if (!is_array($inst)) continue;
        $url = trim($inst['url'] ?? '');
        $altUrl = trim($inst['altUrl'] ?? '');
        if ($url === '') $url = $altUrl; // only the alternative was given: it's the main one
        if ($altUrl === $url) $altUrl = '';
        // Skip blank installers (no label and no url)
        if (trim($inst['label'] ?? '') === '' && $url === '') continue;
        $checksum = installer_checksum($url, $altUrl, $cache);
        $alt = $altUrl !== '' ? ['altUrl' => $altUrl] : []; // stored only when there is one
        if ($kind === 'rom') {
            $installers[] = [
                'type'                   => 'patch',
                'label'                  => trim($inst['label'] ?? ''),
                'description'            => trim($inst['description'] ?? ''),
                'url'                    => $url,
                'checksum'               => $checksum,
                'postInstallInstructions'=> trim($inst['postInstallInstructions'] ?? ''),
            ] + $alt;
            if ($romSystem === 'n64') {
                $order = (string)($inst['byteOrder'] ?? '');
                $installers[count($installers) - 1]['byteOrder'] = in_array($order, N64_BYTE_ORDERS, true) ? $order : 'z64';
            }
            continue;
        }
        $type = trim($inst['type'] ?? '');
        $installers[] = [
            'type'                   => $type === 'app' ? 'app' : 'shell',
            'label'                  => trim($inst['label'] ?? ''),
            'description'            => trim($inst['description'] ?? ''),
            'url'                    => $url,
            'checksum'               => $checksum,
            'command'                => trim($inst['command'] ?? ''),
            'postInstallInstructions'=> trim($inst['postInstallInstructions'] ?? ''),
            'platforms'              => posted_platforms($inst),
        ] + $alt;
    }
    return $installers;
}

// The game's uninstaller, or null if it has none (no URL). PC games only: the
// plugin itself undoes the patches of console ROM games.
function collect_uninstaller($kind, &$cache) {
    $raw = $_POST['uninstaller'] ?? null;
    if ($kind === 'rom' || !is_array($raw)) return null;
    $url = trim($raw['url'] ?? '');
    $altUrl = trim($raw['altUrl'] ?? '');
    if ($url === '') $url = $altUrl; // only the alternative was given: it's the main one
    if ($altUrl === $url) $altUrl = '';
    if ($url === '') return null;
    return [
        'type'      => trim($raw['type'] ?? '') === 'app' ? 'app' : 'shell',
        'url'       => $url,
        'checksum'  => installer_checksum($url, $altUrl, $cache),
        'command'   => trim($raw['command'] ?? ''),
        'platforms' => posted_platforms($raw),
    ] + ($altUrl !== '' ? ['altUrl' => $altUrl] : []);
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
        header('Location: jokoak.php?source=' . $sourceIndex . '&msg=' . urlencode("Jokoa ezabatuta."));
        exit;

    } elseif ($action === 'refresh') {
        // The list's update button: today's date and new checksums; the rest stays the same
        @set_time_limit(0); // downloading installers to checksum them can take a while
        $id = (string)($_POST['id'] ?? '');
        $checksums = []; // url => SHA-256
        $refreshed = game_with_id($games, $id) ?? [];
        foreach (array_merge($refreshed['installers'] ?? [], [$refreshed['uninstaller'] ?? []]) as $inst) {
            installer_checksum(trim($inst['url'] ?? ''), trim($inst['altUrl'] ?? ''), $checksums);
        }

        // Read the file again: it may have been saved while the installers were downloading
        $games = load_games() ?: [];
        $title = null;
        $changed = false;
        foreach ($games as &$g) {
            if ((string)($g['id'] ?? '') !== $id) continue;
            $title = $g['title'] ?? '';
            $g['lastUpdated'] = date('Y-m-d');
            foreach ($g['installers'] ?? [] as $i => $inst) {
                $sum = $checksums[trim($inst['url'] ?? '')] ?? null;
                if ($sum === null || $sum === ($inst['checksum'] ?? '')) continue;
                $g['installers'][$i]['checksum'] = $sum;
                $changed = true;
            }
            $sum = $checksums[trim($g['uninstaller']['url'] ?? '')] ?? null;
            if ($sum !== null && $sum !== ($g['uninstaller']['checksum'] ?? '')) {
                $g['uninstaller']['checksum'] = $sum;
                $changed = true;
            }
            break;
        }
        unset($g);

        if ($title === null) {
            $error = "Ez da eguneratu. Ez da jokoa aurkitu (id: $id).";
        } elseif (installers_error() !== null) {
            $error = "Ez da eguneratu: $title. " . installers_error();
        } elseif (save_games($games) === false) {
            $error = "Ez da eguneratu: $title. Ezin izan da fitxategia gorde.";
        } else {
            $success = "Jokoa eguneratuta: $title. "
                     . ($changed ? "Checksum berriak gorde dira." : "Checksumak ez dira aldatu.");
            header('Location: jokoak.php?source=' . $sourceIndex . '&msg=' . urlencode($success));
            exit;
        }

    } elseif ($action === 'add' || $action === 'update') {
        @set_time_limit(0); // downloading installers to checksum them can take a while
        $previousIds = [];
        $previousRoms = [];
        $updId = null;
        if ($action === 'update') {
            $updId = (string)($_POST['id'] ?? '');
            foreach ($games as $g) if ((string)($g['id'] ?? '') === $updId) { $previousIds = game_store_ids($g); $previousRoms = game_roms($g); break; }
        }
        // "pc": a PC game, identified by its store ids. "rom": a console ROM, by its hashes.
        $kind = ($_POST['kind'] ?? '') === 'rom' ? 'rom' : 'pc';
        $idError = null;
        $roms = [];
        if ($kind === 'rom') {
            $storeIds = [];
            [$rom, $idError] = collect_rom();
            if ($rom) {
                // The form edits the first dump; the others are kept
                $roms = [$rom];
                foreach (array_slice($previousRoms, 1) as $r) {
                    if (($r['system'] ?? '') . ':' . ($r['crc32'] ?? '') !== $rom['system'] . ':' . $rom['crc32']) {
                        unset($r['sha1']); // no longer used
                        $roms[] = $r;
                    }
                }
            }
            $gameId = $roms ? updated_rom_game_id($action === 'update' ? $updId : null, $roms) : null;
        } else {
            $storeIds = collect_store_ids($previousIds);
            if (!$storeIds) $idError = "Gutxienez denda bateko IDa behar da (Steam, GOG…).";
            $gameId = !$storeIds ? null : ($action === 'update' ? updated_game_id($updId, $storeIds) : game_id_for($storeIds));
        }
        $checksums = []; // url => SHA-256
        $installers = collect_installers($kind, $checksums);
        $uninstaller = collect_uninstaller($kind, $checksums);
        $game = ['storeIds' => $storeIds ?: new stdClass()];
        if ($kind === 'rom') $game['roms'] = $roms ?: [posted_rom()];
        $game += [
            'title'       => trim($_POST['title'] ?? ''),
            'official'    => isset($_POST['official']),
            'dlc'         => isset($_POST['dlc']),
            'demo'        => isset($_POST['demo']),
            'author'      => trim($_POST['author'] ?? ''),
            'instructions'=> trim($_POST['instructions'] ?? ''),
            'installers'  => $installers,
        ];
        if ($uninstaller) $game['uninstaller'] = $uninstaller; // stored only when there is one
        $game['lastUpdated'] = trim($_POST['lastUpdated'] ?? date('Y-m-d'));

        $installersError = installers_error();
        $sameId = $gameId !== null ? game_with_id($games, $gameId, $updId) : null;

        if ($idError || $installersError || $sameId) {
            // Do not save: re-render the form with the submitted data and the error.
            $error = $idError
                ? "Ez da gorde. $idError"
                : ($sameId
                    ? "Ez da gorde. Badago $gameId IDa duen beste joko bat fitxategi honetan: " . ($sameId['title'] ?? '') . "."
                    : "Ez da gorde. $installersError");
            $failedGame = $game;
            $failedKind = $kind;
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

        if (!$idError && !$installersError && !$sameId) {
            save_games($games);
            header('Location: jokoak.php?source=' . $sourceIndex . '&msg=' . urlencode($success));
            exit;
        }
    }
}

$games = load_games();
usort($games, fn($a, $b) => strnatcasecmp($a['title'] ?? '', $b['title'] ?? ''));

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
// The form's kind: "pc", "rom", or "" (new game: the user chooses first).
// A saved game keeps its kind (its id depends on it).
$formKind = isset($failedKind) ? $failedKind : ($editGame ? (is_rom_game($editGame) ? 'rom' : 'pc') : '');
$formRom = (is_array($formGame) ? game_roms($formGame) : [])[0] ?? [];

$msg = htmlspecialchars($_GET['msg'] ?? '');
$err = htmlspecialchars($error);
$formOpen = $editGame || isset($failedGame); // the form's dialog opens on load

// Installers and uninstaller for the current form, as JSON for JS
$formUninstaller = json_encode(is_array($formGame) ? ($formGame['uninstaller'] ?? null) : null, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT);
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
<link rel="stylesheet" href="admin.css?v=25">
<?php // Show the page only once the list's filter and the scroll position are restored (modal.js),
      // so reloads don't flash the unfiltered list. Browsers with rel="expect" keep the previous
      // page on screen until then; in the others, "restoring" hides the content meanwhile. ?>
<link rel="expect" href="#page-ready" blocking="render">
<script>document.documentElement.classList.add('restoring');</script>
</head>
<body>

<nav class="topnav" aria-label="Administrazioa">
  <div class="wrap">
    <a class="brand" href="jokoak.php">Ez Deck <span>13</span><small>admin</small></a>
    <ul>
      <li><a href="jokoak.php" aria-current="page">Jokoak</a></li>
      <li><a href="jarraipena.php">Jarraipena</a></li>
      <li><a href="hub.php">Hubak</a></li>
      <li><a href="instalazio-sortzailea.php">Script sortzailea</a></li>
      <li><a href="egitekoak.php">Egitekoak</a></li>
      <li><a href="estatistikak.php">Estatistikak</a></li>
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
<?php if ($err && !$formOpen): ?><div class="msg-err"><?= $err ?></div><?php endif; ?>

<!-- SOURCE SELECTOR -->
<div class="card">
  <?php if ($sources): ?>
    <div class="field" style="max-width: 640px; margin-bottom: 0;">
      <label>Iturria (hub-ofiziala.json)</label>
      <select onchange="window.location.href = 'jokoak.php?source=' + this.value">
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
<dialog class="modal modal-wide" aria-labelledby="modal-title"<?= $formOpen ? ' data-open' : '' ?><?= $editGame ? ' data-return="jokoak.php?source=' . $sourceIndex . '"' : '' ?><?= isset($failedGame) ? ' data-unsaved' : '' ?>>
  <div class="modal-head">
    <h2 id="modal-title"><?= $editGame ? 'Jokoa editatu <span class="count">' . htmlspecialchars($editGame['id']) . '</span>' : 'Joko berria gehitu' ?></h2>
    <button type="button" class="btn btn-secondary btn-icon" data-modal-close title="Itxi" aria-label="Itxi"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
  </div>
  <div class="modal-body">
  <?php if ($formOpen && $err): ?><div class="msg-err"><?= $err ?></div><?php endif; ?>
  <form method="POST" action="jokoak.php" id="game-form" data-kind="<?= $formKind ?>">
    <input type="hidden" name="action" value="<?= $editGame ? 'update' : 'add' ?>">
    <input type="hidden" name="source" value="<?= $sourceIndex ?>">
    <?php if ($editGame): ?>
      <input type="hidden" name="id" value="<?= htmlspecialchars($editGame['id']) ?>">
      <input type="hidden" name="kind" value="<?= $formKind ?>">
    <?php endif; ?>

    <div class="field kind-field">
      <label>Zer gehitu nahi duzu?</label>
      <div class="radio-group">
        <label class="radio-option">
          <input type="radio" name="kind" value="pc" required<?= $formOpen ? '' : ' autofocus' ?> <?= $formKind === 'pc' ? 'checked' : '' ?> <?= $editGame ? 'disabled' : '' ?>>
          Ordenagailurako jokoa
        </label>
        <label class="radio-option">
          <input type="radio" name="kind" value="rom" <?= $formKind === 'rom' ? 'checked' : '' ?> <?= $editGame ? 'disabled' : '' ?>>
          Kontsolarako ROMa
        </label>
      </div>
      <?php if ($editGame): ?><p class="hint">Gordetako joko baten mota ezin da aldatu.</p><?php endif; ?>
    </div>

    <div class="field rom-only needs-kind">
      <label for="rom-system">Plataforma *</label>
      <select id="rom-system" name="rom[system]">
        <option value="">— Aukeratu plataforma —</option>
        <?php foreach ($ROM_SYSTEMS as $key => [$sysName]): ?>
          <option value="<?= $key ?>" <?= ($formRom['system'] ?? '') === $key ? 'selected' : '' ?>><?= htmlspecialchars($sysName) ?></option>
        <?php endforeach; ?>
      </select>
    </div>

    <div class="field game-search needs-kind">
      <label for="game-title">Jokoaren izena</label>
      <div class="combo">
        <input type="text" id="game-title" name="title" value="<?= htmlspecialchars($formGame['title'] ?? '') ?>" required<?= $formOpen ? ' autofocus' : '' ?>
               autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false"
               aria-controls="game-suggestions" placeholder="Idatzi izena Steam-en bilatzeko…">
        <ul id="game-suggestions" class="suggestions" role="listbox" aria-label="Proposatutako jokoak" hidden></ul>
      </div>
      <p class="hint" id="game-lookup-status" aria-live="polite"></p>
    </div>

    <div class="field rom-only needs-kind">
      <label>ROMaren datuak *</label>
      <div class="row">
        <div class="field" style="flex: 3 1 260px">
          <label for="rom-name">ROMaren izena (No-Intro)</label>
          <input type="text" id="rom-name" name="rom[name]" value="<?= htmlspecialchars($formRom['name'] ?? '') ?>">
        </div>
        <div class="field">
          <label for="rom-crc32">CRC32 <span id="rom-crc-note"></span>*</label>
          <input type="text" id="rom-crc32" name="rom[crc32]" class="mono" maxlength="8" value="<?= htmlspecialchars($formRom['crc32'] ?? '') ?>">
        </div>
        <div class="field">
          <label for="rom-size">Tamaina (byteak)</label>
          <input type="text" id="rom-size" name="rom[size]" class="mono" inputmode="numeric" value="<?= htmlspecialchars((string)($formRom['size'] ?? '')) ?>">
        </div>
      </div>
      <p class="store-status" id="rom-status"></p>
      <p class="hint" id="rom-alts" hidden></p>
      <p class="hint">Itzulpena ROMaren bertsio jakin baterako egiten da (adb. USA edo Europe), eta pluginak ROM fitxategiaren CRC32arekin ezagutzen du bertsio hori. NES eta SNES jokoetan, goiburua kontuan hartu gabe: berdin dio erabiltzailearen fitxategiak zein goiburu duen. Nintendo 64 jokoetan, ROMa z64 byte-ordenan dagoenekoa: berdin dio erabiltzailearen fitxategia zein byte-ordenatan dagoen (z64, v64 edo n64). Aukeratu bertsioa izenaren proposamenetatik, edo idatzi CRC32a eta beste datuak bilatuko dira.</p>
    </div>

    <?php $formStoreIds = is_array($formGame) ? game_store_ids($formGame) : []; ?>
    <div class="field pc-only needs-kind">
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

    <div class="needs-kind">
    <div class="row">
      <div class="field">
        <label>Egilea</label>
        <input type="text" name="author" value="<?= htmlspecialchars($formGame['author'] ?? '') ?>">
      </div>
      <div class="field">
        <label>Azken eguneratzea</label>
        <?php // Adding or editing a game updates it today; after a failed save, keep what was submitted ?>
        <input type="date" id="game-last-updated" name="lastUpdated" value="<?= htmlspecialchars(isset($failedGame) ? ($formGame['lastUpdated'] ?? date('Y-m-d')) : date('Y-m-d')) ?>"<?= isset($failedGame) ? ' data-keep' : '' ?>>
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

    <!-- UNINSTALLER (one at most; console ROMs: the plugin undoes the patch itself) -->
    <div class="field pc-only">
      <label>Desinstalatzailea (aukerakoa)</label>
      <div id="uninstaller-list"></div>
      <button type="button" class="btn btn-add btn-small" id="add-uninstaller" onclick="addInstaller(null, true)">+ Gehitu desinstalatzailea</button>
      <p class="hint">Erabiltzaileak itzulpena desinstalatzea erabakitzen duenean exekutatuko da, jokoa edozein dendatakoa dela ere. Ez badago, Steam-eko jokoen fitxategiak Steam-ek egiaztatu eta leheneratuko ditu, eta beste dendetako jokoetan ez da desinstalatzeko aukerarik agertuko.</p>
    </div>

    <div class="form-actions">
      <button type="submit" class="btn btn-primary"><?= $editGame ? 'Eguneratu' : 'Gehitu' ?></button>
      <button type="button" class="btn btn-secondary" data-modal-close>Utzi</button>
    </div>
    </div>
  </form>
  </div>
</dialog>

<!-- GAMES LIST -->
<div class="card">
  <div class="card-head">
    <h2>Jokoen zerrenda <span class="count" id="games-count"><?= count($games) ?></span></h2>
    <button type="button" class="btn btn-primary" data-modal-open>+ Joko berria</button>
  </div>
  <div class="filter-bar">
    <input type="search" id="filter-text" placeholder="Bilatu izena, dendako IDa, CRC32a, egilea…" aria-label="Bilatu">
    <select id="filter-flag" aria-label="Ezaugarria">
      <option value="">Ezaugarri guztiak</option>
      <option value="official">Ofizialak</option>
      <option value="unofficial">Ez ofizialak</option>
      <option value="dlc">DLCak</option>
      <option value="demo">Demoak</option>
      <option value="noinst">Instalatzailerik gabe</option>
    </select>
    <?php // Two levels: the kind of game ("pc", "rom"), then "<kind>:<what>:<key>": a PC game's
          // store ("pc:store:steam") or installer platform ("pc:platform:linux-x64"), a ROM's console
          // ("rom:system:snes"). The line between stores and platforms is a disabled option. ?>
    <select id="filter-platform" aria-label="Plataforma">
      <option value="">Plataforma guztiak</option>
      <option value="pc">Ordenagailurako jokoak</option>
      <?php foreach ($STORES as $key => [$storeName]): ?>
        <option value="pc:store:<?= $key ?>">&nbsp;&nbsp;&nbsp;&nbsp;<?= htmlspecialchars($storeName) ?></option>
      <?php endforeach; ?>
      <option disabled>&nbsp;&nbsp;&nbsp;&nbsp;──────────────</option>
      <?php foreach (FILTER_PLATFORMS as $key => $name): ?>
        <option value="pc:platform:<?= $key ?>">&nbsp;&nbsp;&nbsp;&nbsp;<?= htmlspecialchars($name) ?></option>
      <?php endforeach; ?>
      <option value="rom">Kontsoletarako ROMak</option>
      <?php foreach ($ROM_SYSTEMS as $key => [$sysName]): ?>
        <option value="rom:system:<?= $key ?>">&nbsp;&nbsp;&nbsp;&nbsp;<?= htmlspecialchars($sysName) ?></option>
      <?php endforeach; ?>
    </select>
  </div>
  <p class="installer-empty" id="filter-empty" hidden>Ez dago iragazkiarekin bat datorren jokorik.</p>
  <!-- Icons of the Inst. column, used with <use href="#ico-…"> -->
  <svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <defs>
      <mask id="ico-linux-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <rect width="24" height="24" fill="#fff"/>
        <ellipse cx="12" cy="15.3" rx="3.4" ry="4.9" fill="#000"/>
        <circle cx="10.5" cy="6.2" r="0.95" fill="#000"/>
        <circle cx="13.5" cy="6.2" r="0.95" fill="#000"/>
      </mask>
    </defs>
    <symbol id="ico-linux" viewBox="0 0 24 24">
      <path fill="currentColor" mask="url(#ico-linux-mask)" d="M12 2c-2.4 0-4 1.9-4 4.4 0 1.3-.4 2.3-1.2 3.4C5.6 11.4 4.5 13.4 4.5 16c0 2.6 1.6 4.6 3.5 5h8c1.9-.4 3.5-2.4 3.5-5 0-2.6-1.1-4.6-2.3-6.2-.8-1.1-1.2-2.1-1.2-3.4C16 3.9 14.4 2 12 2z"/>
      <ellipse fill="currentColor" cx="8.2" cy="21.4" rx="2.9" ry="1.5"/>
      <ellipse fill="currentColor" cx="15.8" cy="21.4" rx="2.9" ry="1.5"/>
    </symbol>
    <symbol id="ico-mobile" viewBox="0 0 24 24">
      <rect x="6.5" y="2" width="11" height="20" rx="2.2" fill="none" stroke="currentColor" stroke-width="2"/>
      <path d="M10.5 18h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    </symbol>
    <symbol id="ico-windows" viewBox="0 0 24 24">
      <path fill="currentColor" d="M3 3h8.4v8.4H3zM12.6 3H21v8.4h-8.4zM3 12.6h8.4V21H3zM12.6 12.6H21V21h-8.4z"/>
    </symbol>
    <symbol id="ico-cartridge" viewBox="0 0 24 24">
      <path d="M4 3h16v14l-2 2v2H6v-2l-2-2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
      <rect x="7.5" y="6" width="9" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <path d="M9.5 19v2M12 19v2M14.5 19v2" stroke="currentColor" stroke-width="1.5"/>
    </symbol>
  </svg>
  <div class="table-wrap">
  <table class="games-table">
    <thead>
      <tr>
        <th>Titulua</th>
        <th class="col-stores">Dendak / ROM-ak</th>
        <th class="col-opt">Egilea</th>
        <th class="col-official">Ofi.</th>
        <th class="col-opt">Inst.</th>
        <th class="col-date">Noiz eguner.</th>
        <th>Ekintzak</th>
      </tr>
    </thead>
    <tbody>
    <?php foreach ($games as $gi => $g):
        $gPlatforms = [];
        foreach ($g['installers'] ?? [] as $inst) $gPlatforms = array_merge($gPlatforms, installer_platforms($inst));
        $gPlatforms = array_values(array_intersect(array_keys($PLATFORMS), $gPlatforms));
        // Inst. column: installers per platform (an installer for several counts in each);
        // ROM games: their patches.
        $instCounts = [];
        if (is_rom_game($g)) {
            $n = count($g['installers'] ?? []);
            if ($n) $instCounts[] = ['cartridge', 'Kontsolako ROMa', $n];
        } else {
            foreach (['linux-x64' => 'linux', 'linux-arm64' => 'mobile', 'windows-x64' => 'windows'] as $pl => $ico) {
                $n = 0;
                foreach ($g['installers'] ?? [] as $inst) if (in_array($pl, installer_platforms($inst), true)) $n++;
                if ($n) $instCounts[] = [$ico, $PLATFORMS[$pl], $n];
            }
        }
        $flags = array_filter([
            !empty($g['official']) ? 'official' : 'unofficial',
            !empty($g['dlc']) ? 'dlc' : '',
            !empty($g['demo']) ? 'demo' : '',
            empty($g['installers']) ? 'noinst' : '',
        ]);
        $gStoreIds = game_store_ids($g);
        // $STORES order first (Steam, GOG, Epic, itch.io), then stores the form doesn't know
        $gStoreIds = array_merge(array_intersect_key(array_flip(array_keys($STORES)), $gStoreIds), $gStoreIds);
        $gRoms = game_roms($g);
        $romWords = [];
        foreach ($gRoms as $r) $romWords = array_merge($romWords, [$r['system'] ?? '', $r['name'] ?? '', $r['crc32'] ?? '']);
        $search = implode(' ', array_merge([$g['id'] ?? '', $g['title'] ?? '', $g['author'] ?? ''], array_values($gStoreIds), array_keys($gStoreIds), $romWords));
    ?>
      <tr class="game" data-search="<?= htmlspecialchars($search) ?>"
          data-flags="<?= implode(' ', $flags) ?>"
          data-kind="<?= is_rom_game($g) ? 'rom' : 'pc' ?>"
          data-stores="<?= htmlspecialchars(implode(' ', array_keys($gStoreIds))) ?>"
          data-platforms="<?= implode(' ', $gPlatforms) ?>"
          data-systems="<?= htmlspecialchars(implode(' ', array_unique(array_map(fn($r) => (string)($r['system'] ?? ''), $gRoms)))) ?>">
        <td><button type="button" class="row-toggle" aria-expanded="false" aria-controls="game-info-<?= $gi ?>"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg><span><?= htmlspecialchars($g['title'] ?? '') ?></span></button></td>
        <td class="platforms col-stores"><?php foreach ($gStoreIds as $store => $sid): ?><span class="badge badge-platform" data-tip="<?= htmlspecialchars($sid) ?>"><?= htmlspecialchars($STORES[$store][0] ?? $store) ?></span><?php endforeach; ?><?php foreach ($gRoms as $r): ?><span class="badge badge-platform" data-tip="<?= htmlspecialchars(trim(($r['name'] ?? '') . ' · CRC32 ' . ($r['crc32'] ?? ''), ' ·')) ?>"><?= htmlspecialchars($ROM_SYSTEMS[$r['system'] ?? ''][1] ?? ($r['system'] ?? '?')) ?> ROMa</span><?php endforeach; ?></td>
        <td class="col-opt"><?= htmlspecialchars($g['author'] ?? '') ?></td>
        <td class="col-official"><?= !empty($g['official']) ? '<span class="badge badge-yes">bai</span>' : '<span class="badge">ez</span>' ?></td>
        <td class="col-opt"><?php if ($instCounts):
            // One tooltip for all the icons: a line per kind of installer
            $instSummary = htmlspecialchars(implode("\n", array_map(fn($c) => "$c[1]: " . ($c[2] === 1 ? 'instalatzaile 1' : "$c[2] instalatzaile"), $instCounts)));
        ?><span class="inst-icons" role="img" aria-label="<?= $instSummary ?>" data-tip="<?= $instSummary ?>"><?php foreach ($instCounts as [$ico]): ?><svg class="inst-icon" aria-hidden="true"><use href="#ico-<?= $ico ?>"/></svg><?php endforeach; ?></span><?php endif; ?></td>
        <td class="mono col-date"><?= htmlspecialchars($g['lastUpdated'] ?? '') ?></td>
        <td class="actions">
          <form method="POST" action="jokoak.php" class="refresh-form">
            <input type="hidden" name="action" value="refresh">
            <input type="hidden" name="source" value="<?= $sourceIndex ?>">
            <input type="hidden" name="id" value="<?= htmlspecialchars($g['id'] ?? '') ?>">
            <button type="submit" class="btn btn-secondary btn-icon" title="Eguneratu data eta checksumak" aria-label="Eguneratu data eta checksumak"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/></svg></button>
          </form>
          <a href="jokoak.php?source=<?= $sourceIndex ?>&edit=<?= urlencode($g['id'] ?? '') ?>" class="btn btn-secondary btn-icon" title="Editatu" aria-label="Editatu"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></a>
          <form method="POST" action="jokoak.php" onsubmit="return confirm('Ziur zaude?')">
            <input type="hidden" name="action" value="delete">
            <input type="hidden" name="source" value="<?= $sourceIndex ?>">
            <input type="hidden" name="id" value="<?= htmlspecialchars($g['id'] ?? '') ?>">
            <button type="submit" class="btn btn-danger btn-icon" title="Ezabatu" aria-label="Ezabatu"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg></button>
          </form>
        </td>
      </tr>
      <tr class="game-detail" id="game-info-<?= $gi ?>" hidden>
        <td colspan="7">
          <div class="game-info">
            <dl class="info-list">
              <dt>IDa</dt><dd><code><?= htmlspecialchars($g['id'] ?? '') ?></code></dd>
              <?php if ($gStoreIds): ?>
              <dt>Dendak</dt>
              <dd><?php foreach ($gStoreIds as $store => $sid): ?><span class="info-item"><?= htmlspecialchars($STORES[$store][0] ?? $store) ?> <code><?= htmlspecialchars($sid) ?></code></span> <?php endforeach; ?></dd>
              <?php endif; ?>
              <?php if ($gRoms): ?>
              <dt>ROMak</dt>
              <dd><?php foreach ($gRoms as $r): ?><div><?= htmlspecialchars($ROM_SYSTEMS[$r['system'] ?? ''][0] ?? ($r['system'] ?? '?')) ?> · <?= htmlspecialchars($r['name'] ?? '') ?> · CRC32 <code><?= htmlspecialchars($r['crc32'] ?? '') ?></code></div><?php endforeach; ?></dd>
              <?php endif; ?>
              <?php if (trim($g['author'] ?? '') !== ''): ?><dt>Egilea</dt><dd><?= htmlspecialchars($g['author']) ?></dd><?php endif; ?>
              <dt>Itzulpena</dt>
              <dd><?= !empty($g['official']) ? 'Ofiziala' : 'Ez ofiziala' ?><?= !empty($g['dlc']) ? ' · DLCa' : '' ?><?= !empty($g['demo']) ? ' · Demoa' : '' ?></dd>
              <?php if (!empty($g['lastUpdated'])): ?><dt>Eguneratua</dt><dd><?= htmlspecialchars($g['lastUpdated']) ?></dd><?php endif; ?>
              <?php if (trim($g['instructions'] ?? '') !== ''): ?><dt>Argibideak</dt><dd class="info-text"><?= text_html($g['instructions']) ?></dd><?php endif; ?>
            </dl>

            <h3>Instalatzaileak <span class="count"><?= count($g['installers'] ?? []) ?></span></h3>
            <?php if (empty($g['installers'])): ?>
            <p class="installer-empty">Ez du instalatzailerik.</p>
            <?php endif; ?>
            <?php // The uninstaller, if any, goes last, under its own heading
            $gUninstaller = is_array($g['uninstaller'] ?? null) ? $g['uninstaller'] : null;
            foreach (array_merge($g['installers'] ?? [], $gUninstaller ? [$gUninstaller] : []) as $i => $inst):
                $isUninstaller = $i === count($g['installers'] ?? []);
                $iUrl = trim($inst['url'] ?? '');
                $iOrder = $inst['byteOrder'] ?? (($gRoms[0]['system'] ?? '') === 'n64' ? 'z64' : '');
            ?>
            <?php if ($isUninstaller): ?><h3>Desinstalatzailea</h3><?php endif; ?>
            <section class="info-installer">
              <h4><?= $isUninstaller ? '' : htmlspecialchars(trim($inst['label'] ?? '') ?: '(etiketarik gabe)') ?>
                <span class="badge"><?= htmlspecialchars($inst['type'] ?? 'shell') ?></span>
                <?php foreach (installer_platforms($inst) as $pl): ?><span class="badge" data-tip="<?= htmlspecialchars($pl) ?>"><?= htmlspecialchars($PLATFORMS[$pl]) ?></span> <?php endforeach; ?>
              </h4>
              <?php if (trim($inst['description'] ?? '') !== ''): ?><p class="info-text"><?= text_html($inst['description']) ?></p><?php endif; ?>
              <dl class="info-list">
                <dt>URLa</dt>
                <dd><?= $iUrl === '' ? '—' : url_html($iUrl) ?></dd>
                <?php if (trim($inst['altUrl'] ?? '') !== ''): ?><dt>Ordezko URLa</dt><dd><?= url_html(trim($inst['altUrl'])) ?></dd><?php endif; ?>
                <?php if (trim($inst['command'] ?? '') !== ''): ?><dt>Komandoa</dt><dd><code><?= htmlspecialchars($inst['command']) ?></code></dd><?php endif; ?>
                <?php if ($iOrder !== ''): ?><dt>Byte-ordena</dt><dd><code><?= htmlspecialchars($iOrder) ?></code></dd><?php endif; ?>
                <dt>SHA-256</dt><dd><?php if (!empty($inst['checksum'])): ?><code><?= htmlspecialchars($inst['checksum']) ?></code><?php else: ?>(kalkulatu gabe)<?php endif; ?></dd>
                <?php if (trim($inst['postInstallInstructions'] ?? '') !== ''): ?><dt>Instalatu ondoren</dt><dd class="info-text"><?= text_html($inst['postInstallInstructions']) ?></dd><?php endif; ?>
              </dl>
            </section>
            <?php endforeach; ?>
          </div>
        </td>
      </tr>
    <?php endforeach; ?>
    </tbody>
  </table>
  </div>
</div>

<script>
const INITIAL_INSTALLERS = <?= $formInstallers ?>;
const INITIAL_UNINSTALLER = <?= $formUninstaller ?>;
const PLATFORMS = <?= json_encode($PLATFORMS, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;
const N64_BYTE_ORDERS = <?= json_encode(N64_BYTE_ORDERS) ?>;
// "pc" or "rom": the form's kind (see the "Zer gehitu nahi duzu?" choice)
const gameKind = () => document.getElementById('game-form').dataset.kind;
const urlPlaceholder = () => gameKind() === 'rom' ? 'https://ibaios.eus/itzulpenak/.../itzulpena.ips' : 'https://ibaios.eus/itzulpenak/.../script.sh';
let installerCount = 0;

function installerLabel(inst) {
    return inst.label || inst.url || '(instalatzaile berria)';
}

// Adds an installer's block to the form or, with `uninstaller`, the uninstaller's
// (the same without label, description and post-install instructions).
function addInstaller(data, uninstaller = false) {
    const list = document.getElementById(uninstaller ? 'uninstaller-list' : 'installers-list');
    const idx = installerCount++;
    const prefix = uninstaller ? 'uninstaller' : `installers[${idx}]`; // of the form fields' names
    const installerOnly = html => uninstaller ? '' : html;
    const d = data || {};
    // New installer: linux-x64. Saved one without platforms: both Linux (what the plugin assumes).
    let platforms = Array.isArray(d.platforms) && d.platforms.length ? d.platforms.slice()
                  : (data ? ['linux-x64', 'linux-arm64'] : ['linux-x64']);
    if (platforms.includes('linux-any')) platforms.push('linux-x64', 'linux-arm64');
    const platformChecks = Object.entries(PLATFORMS).map(([key, name]) => `
              <label><input type="checkbox" name="${prefix}[platforms][]" value="${key}"
                     ${platforms.includes(key) ? 'checked' : ''}> <code>${key}</code> ${escHtml(name)}</label>`).join('');

    const block = document.createElement('div');
    block.className = 'installer-block';
    block.id = 'installer-' + idx;

    block.innerHTML = `
      <div class="installer-header" onclick="toggleInstaller(${idx})">
        <span class="handle" id="installer-label-${idx}">${uninstaller ? 'Desinstalatzailea' : escHtml(installerLabel(d))}</span>
        <button type="button" class="btn btn-danger btn-icon" onclick="removeInstaller(event, ${idx})" title="Ezabatu" aria-label="Ezabatu"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg></button>
        <span class="toggle-icon" id="installer-icon-${idx}">▲</span>
      </div>
      <div class="installer-body" id="installer-body-${idx}">
        <div class="row">
          <div class="field">
            <label>Mota</label>
            <select name="${prefix}[type]" class="installer-type">
              <option value="shell" ${(d.type||'shell')==='shell'?'selected':''}>shell</option>
              <option value="app" ${d.type==='app'?'selected':''}>app (exekutagarria, GUI)</option>
              <option value="patch" ${d.type==='patch'?'selected':''}>patch (IPS/BPS adabakia)</option>
            </select>
          </div>
          ${installerOnly(`<div class="field" style="flex:3">
            <label>Etiketa</label>
            <input type="text" name="${prefix}[label]" value="${escAttr(d.label||'')}"
                   oninput="updateInstallerLabel(${idx}, this.value)" placeholder="Instalatu gaztelania ordezkatuta">
          </div>`)}
        </div>
        <div class="field platforms-field pc-only">
          <label>Plataformak</label>
          <div class="check-group">${platformChecks}
          </div>
          <p class="hint">${uninstaller
            ? 'Non exekuta daiteke desinstalatzailea? Markatu dagozkion guztiak; beste gailuetan, desinstalatzailerik ez balego bezala jokatuko du pluginak.'
            : 'Non exekuta daiteke instalatzailea? Markatu dagozkion guztiak; gailu horietan bakarrik agertuko da.'}<br>
            <code>linux-x64</code>: GNU/Linux banaketa arruntak (ordenagailuak) eta Steam Deck.<br>
            <code>linux-arm64</code>: gailu mugikorrak (adb. Android telefonoak, DroidDeck bidez).<br>
            <code>windows-x64</code>: Windows.<br>
            Bash script hutsa bada, bi Linux aukerak markatu. Programa exekutagarri bat deskargatzen badu (adb. ItzulTool), markatu programa horren bertsioa duten plataformak bakarrik.</p>
        </div>
        <div class="field n64-only">
          <label>Adabakiaren byte-ordena</label>
          <select name="${prefix}[byteOrder]">
            ${N64_BYTE_ORDERS.map(o => `<option value="${o}" ${(d.byteOrder || 'z64') === o ? 'selected' : ''}>${o}</option>`).join('')}
          </select>
          <p class="hint">Adabakia zein ROM fitxategitatik egin zen: <code>z64</code> (big-endian, estandarra), <code>v64</code> (byte-swapped) edo <code>n64</code> (little-endian). Pluginak erabiltzailearen ROMa byte-ordena horretara bihurtzen du adabakia aplikatu aurretik, beraz edozein byte-ordenatako fitxategirekin dabil.</p>
        </div>
        ${installerOnly(`<div class="field">
          <label>Deskribapena</label>
          <input type="text" name="${prefix}[description]" value="${escAttr(d.description||'')}"
                 placeholder="Ordezkatu gaztelaniazko bertsioa">
        </div>`)}
        <div class="field">
          <label>URLa</label>
          <input type="text" name="${prefix}[url]" value="${escAttr(d.url||'')}"
                 class="installer-url" placeholder="${urlPlaceholder()}">
          <p class="hint rom-only">IPS edo BPS adabakia, edozein izenekin. RetroArch-ek abiaraztean aplika badezake, pluginak ROMaren ondoan jartzen du, ROMaren izena emanda; bestela, ROMari aplikatzen dio (baita .zip edo .7z barruan ere), jatorrizkoa gordeta desinstalatu ahal izateko.<br><span class="patch-advice"></span></p>
          <div class="checksum">SHA-256: ${d.checksum ? escHtml(d.checksum) : '(gordetzean kalkulatuko da)'}</div>
        </div>
        <div class="field">
          <label>Ordezko URLa (aukerakoa)</label>
          <input type="text" name="${prefix}[altUrl]" value="${escAttr(d.altUrl||'')}"
                 class="installer-url" placeholder="${urlPlaceholder()}">
          <p class="hint">Goiko URLa erabilgarri ez badago, pluginak hemendik deskargatuko du. Fitxategi bera izan behar du (checksum berekoa); gordetzean egiaztatzen da.</p>
        </div>
        <div class="field pc-only">
          <label>Komandoa</label>
          <input type="text" name="${prefix}[command]" value="${escAttr(d.command||'')}"
                 placeholder="./script.sh $(store) $(gamedir)">
          <p class="hint"><code>$(gamedir)</code>: jokoaren karpeta. Pluginak jokoaren benetako karpetarekin ordezkatzen du.<br><code>$(store)</code>: jokoa zein dendatan erosi den (<code>steam</code>, <code>gog</code>, <code>itchio</code> edo <code>epic</code>). Adb.: <code>./script.sh $(store) $(gamedir)</code>.</p>
        </div>
        ${installerOnly(`<div class="field">
          <label>Instalatu ondorengo argibideak</label>
          <textarea name="${prefix}[postInstallInstructions]" rows="3">${escHtml(d.postInstallInstructions||'')}</textarea>
        </div>`)}
      </div>
    `;

    list.appendChild(block);
    syncInstallerKind(block);
    syncUninstallerButton();
}

// One uninstaller at most: the button to add it is only shown while there is none
function syncUninstallerButton() {
    document.getElementById('add-uninstaller').hidden = document.getElementById('uninstaller-list').childElementCount > 0;
}

// Console ROM games: patches only. PC games: scripts and programs only.
function syncInstallerKind(block) {
    const rom = gameKind() === 'rom';
    const select = block.querySelector('.installer-type');
    for (const opt of select.options) {
        const allowed = rom ? opt.value === 'patch' : opt.value !== 'patch';
        opt.disabled = !allowed;
        opt.hidden = !allowed;
    }
    if (rom) select.value = 'patch';
    else if (select.value === 'patch') select.value = 'shell';
    block.querySelectorAll('.installer-url').forEach(el => { el.placeholder = urlPlaceholder(); });
    // N64 patches: the byte order they were made from
    const n64 = rom && document.getElementById('rom-system').value === 'n64';
    block.querySelectorAll('.n64-only').forEach(el => {
        el.hidden = !n64;
        el.querySelectorAll('select').forEach(sel => { sel.disabled = !n64; });
    });
    block.querySelector('.patch-advice').textContent = PATCH_ADVICE[document.getElementById('rom-system').value] || PATCH_ADVICE[''];
}

// Which patch format to make, per console (headers: see the ROM's CRC32 hint)
const PATCH_ADVICE = {
    nes: 'IPS formatua gomendatzen da.',
    snes: 'IPS formatua gomendatzen da.',
    n64: 'BPS formatua gomendatzen da. Adierazi behean zein byte-ordenatako ROMetik egin zen.',
    '': 'BPS formatua gomendatzen da.',
};

function removeInstaller(event, idx) {
    event.stopPropagation();
    const block = document.getElementById('installer-' + idx);
    if (block) block.remove();
    syncUninstallerButton();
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

// Every installer (and the uninstaller) must say where it runs (patches: the plugin
// applies them), and the uninstaller needs a URL: without one it isn't saved
document.getElementById('game-form').addEventListener('submit', e => {
    if (gameKind() === 'rom') return;
    for (const block of document.querySelectorAll('#installers-list .installer-block, #uninstaller-list .installer-block')) {
        const isUninstaller = block.parentElement.id === 'uninstaller-list';
        const error = !block.querySelector('.platforms-field input:checked')
            ? (isUninstaller ? 'Desinstalatzaileak' : 'Instalatzaile bakoitzak') + ' plataforma bat behintzat izan behar du.'
            : isUninstaller && ![...block.querySelectorAll('.installer-url')].some(el => el.value.trim())
            ? 'Desinstalatzaileak URL bat behar du. Ez baduzu desinstalatzailerik nahi, ezabatu.'
            : null;
        if (error) {
            e.preventDefault();
            const body = block.querySelector('.installer-body');
            if (body.classList.contains('collapsed')) toggleInstaller(Number(block.id.replace('installer-', '')));
            block.scrollIntoView({ behavior: 'smooth', block: 'center' });
            alert(error);
            return;
        }
    }
});

// "Azken eguneratzea": today in the browser's time zone (the server's may differ)
// whenever the form is opened, until the date is changed by hand. Not after a
// failed save (data-keep): the submitted date stays.
(function () {
    const date = document.getElementById('game-last-updated');
    if (date.hasAttribute('data-keep')) return;
    let touched = false;
    date.addEventListener('input', () => { touched = true; });
    function setToday() {
        if (touched) return;
        const d = new Date();
        date.value = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
    }
    setToday();
    date.closest('dialog').addEventListener('modal-open', setToday); // from modal.js
})();

// Render existing installers on page load
INITIAL_INSTALLERS.forEach(inst => addInstaller(inst));
if (INITIAL_UNINSTALLER) addInstaller(INITIAL_UNINSTALLER, true);

// ── Kind of game: PC game (store ids) or console ROM (platform + hashes) ──
(function () {
    const form = document.getElementById('game-form');
    const title = document.getElementById('game-title');
    const status = document.getElementById('game-lookup-status');
    const HINTS = {
        pc: ['Idatzi izena Steam-en bilatzeko…',
             'Idazten duzun bitartean Steam-eko jokoak proposatuko dira; bat aukeratuz gero, denden IDak bilatu eta beteko dira.'],
        rom: ['Idatzi izena ROMa bilatzeko…',
              'Idazten duzun bitartean plataformako ROMak proposatuko dira (No-Intro zerrenda); bat aukeratuz gero, ROMaren datuak beteko dira.'],
    };
    function apply() {
        const kind = gameKind();
        const hint = HINTS[kind];
        if (hint) { title.placeholder = hint[0]; status.textContent = hint[1]; }
        // Required only for the kind in use (hidden fields can't be required)
        document.getElementById('rom-system').required = kind === 'rom';
        document.getElementById('rom-crc32').required = kind === 'rom';
        document.querySelectorAll('#installers-list .installer-block').forEach(syncInstallerKind);
    }
    form.querySelectorAll('input[name=kind]').forEach(r => r.addEventListener('change', () => {
        form.dataset.kind = r.value;
        apply();
        title.focus();
    }));
    apply();
})();

// ── Game name: Steam suggestions, then the IDs in every store ──
// (Console ROM: suggestions from the platform's No-Intro list, which fill the ROM's data.)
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
        if (gameKind() === 'rom') { renderRoms(); return; }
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

    function renderRoms() {
        if (!results.length) { note('Ez da ROMik aurkitu plataforma honetan.'); return; }
        list.innerHTML = results.map((r, i) => `
          <li id="suggestion-${i}" role="option" aria-selected="false" data-index="${i}">
            <span class="s-text">
              <span class="s-name">${escHtml(r.name)}</span>
              <span class="s-dev">${escHtml(formatSize(r.size))}</span>
            </span>
            <span class="s-id">${escHtml(r.crc32)}</span>
          </li>`).join('');
        active = -1;
        openList();
    }

    async function searchRoms(q) {
        const system = document.getElementById('rom-system').value;
        if (!system) { note('Aukeratu lehenengo plataforma.'); return; }
        note('ROMak bilatzen…');
        try {
            const res = await fetch('rom-bilaketa.php?system=' + encodeURIComponent(system) + '&q=' + encodeURIComponent(q), { signal: searchCtrl.signal });
            const data = await res.json();
            if (input.value.trim() !== q) return;
            if (!data.ok) throw new Error(data.error);
            results = data.results || [];
            render();
        } catch (e) {
            if (e.name !== 'AbortError') note('Ezin izan da ROMa bilatu' + (e.message ? ': ' + e.message : '.'));
        }
    }

    async function search(q) {
        if (searchCtrl) searchCtrl.abort();
        if (gameKind() === 'rom') { searchCtrl = new AbortController(); return searchRoms(q); }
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
        if (gameKind() === 'rom') { chooseRom(r); return; }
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

    // ── Console ROM: the chosen dump fills the ROM's data ──
    const romField = name => document.getElementById('rom-' + name);
    const romStatus = document.getElementById('rom-status');

    function setRomStatus(text, kind) {
        romStatus.textContent = text;
        romStatus.className = 'store-status' + (kind ? ' is-' + kind : '');
    }

    const romAlts = document.getElementById('rom-alts');
    // Kinds of alternative CRC32s (rom-dats: {"nes2": crc32, "ines1": crc32}, N64 {"v64": crc32})
    const ALT_LABELS = { nes2: 'NES 2.0 goiburuarekin', ines1: 'iNES 1.0 goiburuarekin', v64: 'v64 byte-ordenan' };

    // Other CRC32s of the same dump: shown, they also find it
    function showAlts(r) {
        const alts = (r && r.alts && typeof r.alts === 'object') ? Object.entries(r.alts) : [];
        romAlts.hidden = !alts.length;
        romAlts.textContent = alts.length
            ? 'Beste CRCak: ' + alts.map(([kind, crc]) => crc + (ALT_LABELS[kind] ? ' (' + ALT_LABELS[kind] + ')' : '')).join(', ')
            : '';
    }

    function fillRom(r) {
        romField('name').value = r.name;
        romField('crc32').value = r.crc32;
        romField('size').value = r.size ? String(r.size) : '';
        showAlts(r);
    }

    // NES/SNES: the CRC32 is the ROM's without its header; N64: in z64 byte order
    function updateCrcNote() {
        const s = romField('system').value;
        document.getElementById('rom-crc-note').textContent = (s === 'nes' || s === 'snes') ? '(goibururik gabe) '
            : s === 'n64' ? '(z64) ' : '';
    }
    updateCrcNote();

    function chooseRom(r) {
        input.value = romTitle(r.name);
        fillRom(r);
        setRomStatus('✓ No-Intro: ' + r.name, 'found');
    }

    // A CRC32 typed by hand: look the dump up to fill the rest
    romField('crc32').addEventListener('change', async () => {
        const crc = romField('crc32').value.trim().toLowerCase();
        const system = romField('system').value;
        if (!/^[0-9a-f]{8}$/.test(crc)) { setRomStatus(crc ? 'CRC32ak 8 karaktere hamaseitar ditu (0-9, a-f).' : '', crc ? 'conflict' : ''); return; }
        if (!system) { setRomStatus('Aukeratu plataforma CRC32a bilatzeko.', ''); return; }
        setRomStatus('Bilatzen…', 'busy');
        try {
            const res = await fetch('rom-bilaketa.php?system=' + encodeURIComponent(system) + '&crc=' + encodeURIComponent(crc));
            const data = await res.json();
            if (!data.ok) throw new Error(data.error);
            const r = (data.results || [])[0];
            if (!r) { showAlts(null); setRomStatus('Ez dago CRC32 hori duen ROMik plataforma honen No-Intro zerrendan. Egiaztatu datuak eskuz.', 'conflict'); return; }
            fillRom(r);
            if (!input.value.trim()) input.value = romTitle(r.name);
            setRomStatus('✓ No-Intro: ' + r.name + (r.matchedAlt === 'v64'
                ? ` (${crc} v64 byte-ordenako CRC32a zen; z64koa jarri da, horrekin ezagutzen baitu pluginak)`
                : r.matchedAlt ? ` (${crc} goiburudun CRC32a zen; goibururik gabekoa jarri da, horrekin ezagutzen baitu pluginak)` : ''), 'found');
        } catch (e) {
            setRomStatus('Ezin izan da bilatu' + (e.message ? ': ' + e.message : '.'), 'conflict');
        }
    });
    // Another platform: the dump chosen for the old one no longer applies
    romField('system').addEventListener('change', () => {
        setRomStatus('', ''); showAlts(null); closeList(); updateCrcNote();
        document.querySelectorAll('#installers-list .installer-block').forEach(syncInstallerKind);
    });
    // Editing a saved game: show its dump's other CRC32s
    (async () => {
        const crc = romField('crc32').value.trim().toLowerCase(), system = romField('system').value;
        if (!system || !/^[0-9a-f]{8}$/.test(crc)) return;
        try {
            const data = await (await fetch('rom-bilaketa.php?system=' + encodeURIComponent(system) + '&crc=' + encodeURIComponent(crc))).json();
            const r = data.ok && (data.results || [])[0];
            if (r && !r.matchedAlt) showAlts(r);
        } catch {}
    })();
})();

// "Super Mario World (USA)" → "Super Mario World"; "Legend of Zelda, The - A Link
// to the Past (USA)" → "The Legend of Zelda - A Link to the Past"
function romTitle(name) {
    let t = String(name);
    let prev;
    do { prev = t; t = t.replace(/\s*[\(\[][^\)\]]*[\)\]]\s*$/, ''); } while (t !== prev);
    const parts = t.split(' - ');
    const m = parts[0].match(/^(.*), (The|A|An|Die|Der|Das|Le|La|Les|L'|El|Los|Las|Il)$/);
    if (m) parts[0] = m[2] + (m[2].endsWith("'") ? '' : ' ') + m[1];
    return parts.join(' - ').trim() || String(name);
}

function formatSize(bytes) {
    if (!bytes) return '';
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(bytes % 1048576 ? 1 : 0).replace('.', ',') + ' MiB';
    return Math.round(bytes / 1024) + ' KiB';
}

// ── Games list filter (kept across reloads, e.g. after saving) ──
(function () {
    const text = document.getElementById('filter-text');
    const flag = document.getElementById('filter-flag');
    const platform = document.getElementById('filter-platform');
    const rows = Array.from(document.querySelectorAll('.games-table tr.game'));
    for (const row of rows) row.dataset.search = row.dataset.search.toLowerCase();
    const count = document.getElementById('games-count');
    const empty = document.getElementById('filter-empty');
    const KEY = 'ezdeck13-admin-filter';

    function apply() {
        const words = text.value.toLowerCase().split(/\s+/).filter(Boolean);
        let shown = 0;
        for (const row of rows) {
            // Platform filter: "pc"/"rom" (the kind of game), or "<kind>:<what>:<key>":
            // "pc:store:steam", "pc:platform:linux-x64", "rom:system:snes"
            const [kind, what, key] = platform.value.split(':');
            const list = { store: 'stores', platform: 'platforms', system: 'systems' }[what];
            const ok = words.every(w => row.dataset.search.includes(w))
                && (!flag.value || row.dataset.flags.split(' ').includes(flag.value))
                && (!kind || row.dataset.kind === kind)
                && (!list || row.dataset[list].split(' ').includes(key));
            row.hidden = !ok;
            row.nextElementSibling.hidden = !ok || !row.classList.contains('is-open'); // its details
            if (ok) shown++;
        }
        count.textContent = shown === rows.length ? rows.length : shown + ' / ' + rows.length;
        empty.hidden = shown > 0 || rows.length === 0;
        try { sessionStorage.setItem(KEY, JSON.stringify({ t: text.value, f: flag.value, p: platform.value })); } catch {}
    }

    try {
        const saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
        // An option that no longer exists (saved by an older version of the page): all
        const choose = (select, value) => { select.value = [...select.options].some(o => o.value === value && !o.disabled) ? value : ''; };
        if (saved) { text.value = saved.t || ''; choose(flag, saved.f || ''); choose(platform, saved.p || ''); }
    } catch {}
    [text, flag, platform].forEach(el => el.addEventListener('input', apply));
    apply();
})();

// Narrow windows hide columns (admin.css): the details span only the visible ones.
// A larger colspan would add empty columns, which take width from the title.
(function () {
    const table = document.querySelector('.games-table');
    let current = 0;
    function apply() {
        const visible = [...table.tHead.rows[0].cells].filter(th => getComputedStyle(th).display !== 'none').length;
        if (visible === current) return;
        current = visible;
        table.querySelectorAll('.game-detail > td').forEach(td => { td.colSpan = visible; });
    }
    window.addEventListener('resize', apply);
    apply();
})();

// Click on a game: show its details (the next row)
document.querySelector('.games-table').addEventListener('click', e => {
    const row = e.target.closest('tr.game');
    // The row's update, edit and delete buttons keep their own action
    if (!row || e.target.closest('a, form, button:not(.row-toggle)')) return;
    if (String(window.getSelection())) return; // selecting text is not a click
    const open = row.classList.toggle('is-open');
    row.querySelector('.row-toggle').setAttribute('aria-expanded', open);
    row.nextElementSibling.hidden = !open;
});

// Update button: done in the background, without reloading the page. The server
// downloads the installers, which can take a while; it answers with the whole page,
// from which the game's new date and details, and the message, are taken.
document.querySelector('.games-table').addEventListener('submit', async e => {
    const form = e.target.closest('.refresh-form');
    if (!form) return;
    e.preventDefault();
    const button = form.querySelector('button');
    const label = button.title;
    const setBusy = (busy) => {
        button.disabled = busy; // no second request meanwhile
        button.title = busy ? 'Eguneratzen…' : label;
        button.setAttribute('aria-label', button.title);
    };
    const showMessage = (text, ok) => {
        const main = document.querySelector('main');
        main.querySelectorAll(':scope > .msg-ok, :scope > .msg-err').forEach(el => el.remove());
        const box = document.createElement('div');
        box.className = ok ? 'msg-ok' : 'msg-err';
        box.setAttribute('role', 'status');
        box.textContent = text;
        main.prepend(box);
    };
    const body = new FormData(form); // before disabling the button
    setBusy(true);
    try {
        const res = await fetch('jokoak.php', { method: 'POST', body });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const page = new DOMParser().parseFromString(await res.text(), 'text/html');
        const message = page.querySelector('main > .msg-ok, main > .msg-err');
        if (!message) throw new Error('no message');
        const id = form.elements.id.value;
        const newForm = [...page.querySelectorAll('.refresh-form')].find(f => f.querySelector('[name=id]').value === id);
        if (newForm) {
            const row = form.closest('tr'), newRow = newForm.closest('tr');
            row.querySelector('.col-date').textContent = newRow.querySelector('.col-date').textContent;
            row.nextElementSibling.cells[0].innerHTML = newRow.nextElementSibling.cells[0].innerHTML; // its details
        }
        showMessage(message.textContent, message.classList.contains('msg-ok'));
    } catch (err) {
        showMessage('Ezin izan da eguneraketa egiaztatu (' + err.message + '). Kargatu orria berriz, jokoa eguneratu den ikusteko.', false);
    } finally {
        setBusy(false);
    }
});

// Help panels ("?" next to each store's ID): kept inside the dialog's width. Escape closes a panel opened with the keyboard.
document.querySelectorAll('.help').forEach(help => {
    const place = () => {
        const body = help.closest('.modal-body'), panel = help.querySelector('.help-panel');
        const x = help.getBoundingClientRect().left - body.getBoundingClientRect().left; // the icon, in the dialog
        const width = Math.min(380, body.clientWidth - 24);
        panel.style.width = width + 'px';
        panel.style.left = Math.max(12, Math.min(x - 8, body.clientWidth - 12 - width)) - x + 'px';
    };
    help.addEventListener('mouseenter', place);
    help.addEventListener('focusin', place);
    help.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); document.activeElement.blur(); } }); // the dialog stays open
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
<script src="modal.js?v=2" onerror="document.documentElement.classList.remove('restoring')"></script>
<span id="page-ready" hidden></span>

</main>

</body>
</html>
