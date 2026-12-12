# ROM headers, byte orders and patch formats

Decided 2026-12-11/12, implemented 2026-12-12 (not yet tested on a Deck; PHP not run).

## Facts
- Soft-patching is the way: the plugin only copies the patch next to the ROM, named after it; RetroArch applies it to the file exactly as it is on disk. RetroArch only soft-patches when the core loads the ROM into memory (need_fullpath=false). Otherwise the plugin patches the ROM and keeps `<ROM>.ez13-orig`; DESINSTALATU restores it.
- IPS: absolute offsets, no checksum. Header *contents* don't matter (IPS doesn't touch them); header *presence* does (16/512-byte shift → silent corruption). Can't reach past 16 MB.
- BPS: stores the CRC32 of the exact source file, header included. Anything else is refused.
- Our ROM lists: libretro-database No-Intro DATs. NES has two rows per game: `.nes` (No-Intro's NES 2.0 header) and `.unh` (headerless); no iNES 1.0 version and no header bytes. SNES: headerless only. N64: one row per byte order (`.z64`, `.v64`).
- Example: Zelda (USA) (Rev 1) with a clean iNES 1.0 header `4e 45 53 1a 08 00 12 00 00…` is `02bb0c56`; headerless `eaf7ed72`; No-Intro NES 2.0 `e47960e0`.
- No two No-Intro dumps share a CRC32 on any of our 8 consoles: SHA-1 dropped.

## Decisions (implemented)
- **All:** games are identified by CRC32 only (no SHA-1). Old hub entries may keep an unused `sha1`; games.php drops it on save.
- **NES:** id and matching use the CRC32 without the 16-byte header. One list row per game (the `.unh` rows are gone); its other CRC32s are kept as alternatives that also find the game (games.php replaces them with the headerless one): `nes2` (No-Intro's NES 2.0 header) and `ines1` (clean iNES 1.0 header, added 2026-12-12). `ines1` is computed by tools/update-rom-dats.py without the ROM (CRC combine) from the headerless CRC32 and the header values in nes20db.xml (NES 2.0 header database, mirror: https://raw.githubusercontent.com/Kreeblah/NES20Tool/master/nes20db/nes20db.xml, version 2026-09-26). Check: the same method reproduces No-Intro's NES 2.0 CRC32 for 6,576 of 6,604 games. 6,290 of 6,650 rows get an `ines1` (the rest: mapper > 255, trainer, extra ROMs, unusual sizes, other consoles). Files with junk in header bytes 8-15 ("DiskDude!") still only match by the headerless CRC32. Patches: IPS recommended, made from a headered `.nes` (any header works). BPS allowed, but only works with the exact file it was made from.
- **SNES:** rows are headerless (No-Intro). The plugin identifies a headered file (size % 1024 == 512) by its CRC32 without those 512 bytes. IPS recommended, made from the headerless ROM: for a headered file the plugin writes a copy of the IPS with every offset +512 (ROM untouched). BPS allowed, but only works on headerless files (the plugin refuses it otherwise). An IPS record that would start at 0x454F46 ("EOF") can't be shifted: refused.
- **N64:** rows labelled `(z64)` / `(v64)`; the translator picks the row of the file the BPS was made from. BPS recommended. Other byte orders aren't recognised.
- **GB, GBC, GBA, Mega Drive, NDS:** no header problem; BPS recommended.
- **Soft-patch cores** added: mupen64plus_next, melonds, melondsds (need_fullpath=false in their source).

## Not done / open
- Drag and drop the ROM in games.php (the browser computes the CRC32 without the header): later.
- Genesis Plus GX / PicoDrive soft-patching: probably possible (content-info override), test on a Deck before adding them.
- A headerless NES file (rare: emulators need the header) with an IPS made from a headered ROM isn't handled.
