#!/usr/bin/env python3
"""Build the ROM lists games.php suggests from (api/admin/rom-dats/<system>.json).

Source: No-Intro DATs (clrmamepro format) as libretro-database publishes them
(metadat/no-intro/). Their hashes are of the whole file as emulators load it:
NES dumps include their 16-byte iNES header, SNES dumps have no copier header,
N64 dumps are big-endian (.z64). That is what the plugin hashes on the Deck.

Usage:
  python3 -I tools/update-rom-dats.py <folder with the .dat files>
Download the DATs first, e.g.:
  https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/no-intro/Nintendo%20-%20Super%20Nintendo%20Entertainment%20System.dat

Output: one JSON array per system, entries [name, crc32, sha1, size]:
name is the ROM file's name without extension, hashes in lowercase hex.
"""
import json
import os
import re
import sys

# Our system key -> DAT file name (keep in step with $ROM_SYSTEMS in
# api/admin/games.php and _ROM_SYSTEMS in plugin/main.py)
SYSTEMS = {
    "nes": "Nintendo - Nintendo Entertainment System.dat",
    "snes": "Nintendo - Super Nintendo Entertainment System.dat",
    "gb": "Nintendo - Game Boy.dat",
    "gbc": "Nintendo - Game Boy Color.dat",
    "gba": "Nintendo - Game Boy Advance.dat",
    "megadrive": "Sega - Mega Drive - Genesis.dat",
    "n64": "Nintendo - Nintendo 64.dat",
    "nds": "Nintendo - Nintendo DS.dat",
}

ROM_LINE = re.compile(r'^\s*rom \( name "((?:[^"\\]|\\.)*)" size (\d+) crc ([0-9A-Fa-f]{8})(?: md5 [0-9A-Fa-f]{32})? sha1 ([0-9A-Fa-f]{40})')


def convert(dat_path: str) -> list:
    entries = {}
    with open(dat_path, encoding="utf-8", errors="replace") as f:
        for line in f:
            m = ROM_LINE.match(line)
            if not m:
                continue
            name, size, crc, sha1 = m.group(1), int(m.group(2)), m.group(3).lower(), m.group(4).lower()
            name = os.path.splitext(name.replace('\\"', '"'))[0]
            key = (crc, sha1)
            if key not in entries:
                entries[key] = [name, crc, sha1, size]
    return sorted(entries.values(), key=lambda e: e[0].lower())


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    out_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "api", "admin", "rom-dats")
    os.makedirs(out_dir, exist_ok=True)
    for system, dat in SYSTEMS.items():
        path = os.path.join(src, dat)
        if not os.path.isfile(path):
            print(f"{system}: {dat} ez dago, ez da aldatu")
            continue
        entries = convert(path)
        with open(os.path.join(out_dir, f"{system}.json"), "w", encoding="utf-8") as f:
            json.dump(entries, f, ensure_ascii=False, separators=(",", ":"))
            f.write("\n")
        print(f"{system}: {len(entries)} ROM")


if __name__ == "__main__":
    main()
