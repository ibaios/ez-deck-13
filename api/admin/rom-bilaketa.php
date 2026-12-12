<?php
// ROM suggestions for jokoak.php, from the No-Intro lists in rom-dats/<system>.json
// (built by tools/update-rom-dats.py; entries [name, crc32, size(, {kind: alt crc32…})]).
//
//   rom-bilaketa.php?system=snes&q=mario world   → dumps whose name has every word
//   rom-bilaketa.php?system=nes&crc=e47960e0      → the dump with that CRC32, also
//                                                   when it is an alternative one
// Answer: {"ok": true, "results": [{"name", "crc32", "size", "alts"}, …]}
// crc32 is the one games are identified by (NES: without the iNES header);
// alts are other CRC32s of the same dump by kind (NES: "nes2", with No-Intro's
// NES 2.0 header; "ines1", with a clean iNES 1.0 header).
// A ?crc= result found through an alternative also has "matchedAlt": its kind.
error_reporting(0);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function answer($data) {
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

$system = (string)($_GET['system'] ?? '');
if (!preg_match('/^[a-z0-9]{1,20}$/', $system)) answer(['ok' => false, 'error' => 'Plataforma okerra']);
$path = __DIR__ . '/rom-dats/' . $system . '.json';
$content = is_file($path) ? file_get_contents($path) : false;
$list = $content !== false ? json_decode($content, true) : null;
if (!is_array($list)) answer(['ok' => false, 'error' => "Ez dago $system plataformako ROM zerrendarik"]);

$result = fn($e) => ['name' => $e[0], 'crc32' => $e[1], 'size' => (int)$e[2],
                      'alts' => is_array($e[3] ?? null) ? (object)$e[3] : new stdClass()];

$crc = strtolower(trim((string)($_GET['crc'] ?? '')));
if ($crc !== '') {
    if (!preg_match('/^[0-9a-f]{8}$/', $crc)) answer(['ok' => false, 'error' => 'CRC32 okerra']);
    $found = [];
    foreach ($list as $e) {
        if ($e[1] === $crc) $found[] = $result($e);
        elseif (is_array($e[3] ?? null) && ($kind = array_search($crc, $e[3], true)) !== false)
            $found[] = $result($e) + ['matchedAlt' => (string)$kind];
    }
    answer(['ok' => true, 'results' => $found]);
}

$q = mb_strtolower(trim((string)($_GET['q'] ?? '')));
$words = array_values(array_filter(preg_split('/\s+/u', $q), fn($w) => $w !== ''));
if (!$words) answer(['ok' => true, 'results' => []]);

$found = [];
foreach ($list as $e) {
    $name = mb_strtolower($e[0]);
    foreach ($words as $w) if (mb_strpos($name, $w) === false) continue 2;
    // Names that start with the query first, then in alphabetical order (so a
    // game's regions and N64 byte orders stay together)
    $found[] = [mb_strpos($name, $words[0]) === 0 ? 0 : 1, $name, $e];
}
usort($found, fn($a, $b) => [$a[0], $a[1], $a[2][0]] <=> [$b[0], $b[1], $b[2][0]]);
answer(['ok' => true, 'results' => array_map(fn($f) => $result($f[2]), array_slice($found, 0, 40))]);
