#!/usr/bin/env python3
"""Build the ROM lists jokoak.php suggests from (api/admin/rom-dats/<system>.json).

Source: No-Intro DATs (clrmamepro format) as libretro-database publishes them
(metadat/no-intro/). How the plugin recognises a ROM file decides what is kept:
- NES: by its CRC32 without the 16-byte iNES header (header bytes vary between
  dumps: iNES 1.0, NES 2.0...). The DAT has two rows per game, ".unh"
  (headerless) and ".nes" (No-Intro's NES 2.0 header): one entry per game, with
  the headerless CRC32. Its alternatives (to find the game from them): "nes2",
  the ".nes" row's CRC32, and "ines1", the CRC32 with a clean iNES 1.0 header
  (no junk in bytes 8-15), computed from the headerless CRC32 and the game's
  header values in the NES 2.0 header database (nes20db.xml). Only games an
  iNES 1.0 header can describe get one (mapper <= 255, no trainer...).
- SNES: No-Intro lists headerless dumps only; the plugin ignores a 512-byte
  copier header.
- N64: by the CRC32 of the ROM in big-endian (z64) byte order: the plugin
  reads the user's file in that order, whatever its byte order (z64, v64 or
  n64). One entry per game, from the ".z64" row; the ".v64" (byte-swapped)
  row's CRC32 is kept as the alternative "v64". No-Intro has no little-endian
  (n64) CRC32s. Other rows (cheat cartridges, manuals) are left out.

Usage:
  python3 -I tools/update-rom-dats.py <folder with the .dat files>
Download the DATs first, e.g.:
  https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/no-intro/Nintendo%20-%20Super%20Nintendo%20Entertainment%20System.dat
and, for the NES iNES 1.0 CRC32s, nes20db.xml in the same folder (without it
they are left out):
  https://raw.githubusercontent.com/Kreeblah/NES20Tool/master/nes20db/nes20db.xml

Output: one JSON array per system, entries [name, crc32, size] or, with
alternative CRC32s, [name, crc32, size, {"nes2": crc32, "ines1": crc32}]
(N64: {"v64": crc32}).
name is the ROM's name without extension, crc32 in lowercase hex, size in bytes.
"""
import json
import os
import re
import sys
import zlib

# Our system key -> DAT file name (keep in step with $ROM_SYSTEMS in
# api/admin/jokoak.php and _ROM_SYSTEMS in plugin/main.py)
SYSTEMS = {
    "nes": "Nintendo - Nintendo Entertainment System.dat",
    "snes": "Nintendo - Super Nintendo Entertainment System.dat",
    "gb": "Nintendo - Game Boy.dat",
    "gbc": "Nintendo - Game Boy Color.dat",
    "gba": "Nintendo - Game Boy Advance.dat",
    "mastersystem": "Sega - Master System - Mark III.dat",
    "gamegear": "Sega - Game Gear.dat",
    "megadrive": "Sega - Mega Drive - Genesis.dat",
    "n64": "Nintendo - Nintendo 64.dat",
    "nds": "Nintendo - Nintendo DS.dat",
}

ROM_LINE = re.compile(r'^\s*rom \( name "((?:[^"\\]|\\.)*)" size (\d+) crc ([0-9A-Fa-f]{8})')


def read_dat(dat_path: str) -> list:
    """(name without extension, extension, crc32, size) of every ROM row."""
    rows = []
    with open(dat_path, encoding="utf-8", errors="replace") as f:
        for line in f:
            m = ROM_LINE.match(line)
            if not m:
                continue
            name, ext = os.path.splitext(m.group(1).replace('\\"', '"'))
            rows.append((name, ext.lower(), m.group(3).lower(), int(m.group(2))))
    return rows


# --- NES: CRC32 of the ROM with a clean iNES 1.0 header, without the ROM ---
# crc32(header + body) = shift(crc32(header), len(body)) ^ crc32(body), where
# shift advances a CRC over len(body) bytes (zlib's crc32_combine).

def _gf2_times(mat, vec):
    s, i = 0, 0
    while vec:
        if vec & 1:
            s ^= mat[i]
        vec >>= 1
        i += 1
    return s


def _gf2_square(mat):
    return [_gf2_times(mat, mat[n]) for n in range(32)]


_shift_ops = {}


def _shift_op(length):
    if length not in _shift_ops:
        odd = [0xEDB88320] + [1 << (k - 1) for k in range(1, 32)]
        even = _gf2_square(odd)
        odd = _gf2_square(even)

        def advance(c):
            o, n = odd, length
            while True:
                e = _gf2_square(o)
                if n & 1:
                    c = _gf2_times(e, c)
                n >>= 1
                if not n:
                    return c
                o = _gf2_square(e)
                if n & 1:
                    c = _gf2_times(o, c)
                n >>= 1
                if not n:
                    return c

        _shift_ops[length] = [advance(1 << k) for k in range(32)]
    return _shift_ops[length]


def crc_with_header(header: bytes, body_crc: int, body_len: int) -> int:
    return _gf2_times(_shift_op(body_len), zlib.crc32(header)) ^ body_crc


def ines1_header(game) -> bytes:
    """Clean iNES 1.0 header for a nes20db.xml <game>, or None if iNES 1.0
    can't describe it."""
    prg = int(game.find("prgrom").get("size"))
    chr_el = game.find("chrrom")
    chr_ = int(chr_el.get("size")) if chr_el is not None else 0
    pcb, console = game.find("pcb"), game.find("console")
    mapper, ctype, mirroring = int(pcb.get("mapper")), int(console.get("type")), pcb.get("mirroring")
    if mapper > 255 or ctype > 2 or mirroring not in ("H", "V", "4") \
            or any(game.find(tag) is not None for tag in ("trainer", "miscrom", "footer")) \
            or prg % 16384 or chr_ % 8192 or not 0 < prg // 16384 <= 255 or chr_ // 8192 > 255:
        return None
    flags6 = ((mapper & 0x0F) << 4) | (0x02 if pcb.get("battery") == "1" else 0) \
        | {"H": 0x00, "V": 0x01, "4": 0x08}[mirroring]
    # Byte 7: mapper's high nibble, VS System (1) / PlayChoice-10 (2)
    return bytes([0x4E, 0x45, 0x53, 0x1A, prg // 16384, chr_ // 8192, flags6, (mapper & 0xF0) | ctype]) + bytes(8)


def load_nes20db(path: str) -> dict:
    """headerless CRC32 -> (iNES 1.0 header or None, ROM size)"""
    import xml.etree.ElementTree as ET
    out = {}
    for game in ET.parse(path).getroot().findall("game"):
        rom = game.find("rom")
        out[rom.get("crc32").lower()] = (ines1_header(game), int(rom.get("size")))
    return out


def convert(system: str, dat_path: str, nes20db: dict = None) -> list:
    entries = {}
    if system == "nes":
        # One entry per game: the headerless CRC, the NES 2.0 one as an alternative
        games = {}
        for name, ext, crc, size in read_dat(dat_path):
            games.setdefault(name, {})[ext] = (crc, size)
        for name, forms in games.items():
            unh, nes = forms.get(".unh"), forms.get(".nes")
            if unh:
                alts = {}
                if nes and nes[0] != unh[0]:
                    alts["nes2"] = nes[0]
                header, size = (nes20db or {}).get(unh[0], (None, 0))
                if header and size == unh[1]:
                    ines1 = f"{crc_with_header(header, int(unh[0], 16), size):08x}"
                    if ines1 not in alts.values():
                        alts["ines1"] = ines1
                entries[(name, unh[0])] = [name, unh[0], unh[1]] + ([alts] if alts else [])
            else:
                # No headerless row: keep what there is
                for ext, (crc, size) in forms.items():
                    entries[(name, crc)] = [name, crc, size]
    elif system == "n64":
        # One entry per game: the big-endian CRC, the byte-swapped one as an alternative
        games = {}
        for name, ext, crc, size in read_dat(dat_path):
            games.setdefault(name, {})[ext] = (crc, size)
        for name, forms in games.items():
            z64, v64 = forms.get(".z64"), forms.get(".v64")
            if not z64:
                continue
            alts = {"v64": v64[0]} if v64 and v64[0] != z64[0] else {}
            entries[(name, z64[0])] = [name, z64[0], z64[1]] + ([alts] if alts else [])
    else:
        for name, ext, crc, size in read_dat(dat_path):
            entries.setdefault((name, crc), [name, crc, size])
    return sorted(entries.values(), key=lambda e: (e[0].lower(), e[1]))


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    out_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "api", "admin", "rom-dats")
    os.makedirs(out_dir, exist_ok=True)
    nes20db = None
    db_path = os.path.join(src, "nes20db.xml")
    if os.path.isfile(db_path):
        nes20db = load_nes20db(db_path)
    else:
        print("nes20db.xml ez dago: NESen iNES 1.0 CRC32ak gabe")
    for system, dat in SYSTEMS.items():
        path = os.path.join(src, dat)
        if not os.path.isfile(path):
            print(f"{system}: {dat} ez dago, ez da aldatu")
            continue
        entries = convert(system, path, nes20db if system == "nes" else None)
        with open(os.path.join(out_dir, f"{system}.json"), "w", encoding="utf-8") as f:
            json.dump(entries, f, ensure_ascii=False, separators=(",", ":"))
            f.write("\n")
        print(f"{system}: {len(entries)} ROM")


if __name__ == "__main__":
    main()
