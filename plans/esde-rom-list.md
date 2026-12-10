# ES-DE support (option A): a list of translatable ROMs in the sidebar

Status: for later. Not part of the first EmuDeck version (SRM shortcuts only).

## Context
ES-DE users launch their ROMs from the ES-DE frontend, which is one Steam shortcut for every game. There is no per-game Steam page, so the shortcut flow (library page → bubble → install popup) can't work for them. Instead, the plugin finds the translatable ROMs itself and lists them in its own sidebar.

This is part of the EmuDeck integration (same `emudeck.ts`, the same setting and the same `"emudeck"` safety feature), not a separate integration.

## 1. Finding the ROMs (backend, `main.py`)
- ROM folder: `romsPath` from EmuDeck's `settings.sh`, which the shortcut flow uses too. ES-DE's own `~/ES-DE/settings/es_settings.xml` (`ROMDirectory`) is a fallback and also covers ES-DE without EmuDeck.
- `scan_roms()`: walk `roms/<system>/` only for the supported systems. The ES-DE folder names are `nes`, `snes`, `gb`, `gbc`, `gba`, `genesis` (`megadrive`), `n64` and `nds`. Keep only files with that system's ROM extensions (and `.zip`). Don't follow symlinks out of the ROM folder, and use a depth limit.
- Hash each file (CRC32 + SHA-1). Cache the hashes by path+size+mtime in the plugin's settings folder. For a `.zip`, read the CRC32 from the zip's central directory, without extracting. For a SNES ROM with a 512-byte copier header (size % 1024 == 512), also hash it without the header.
- Run the scan in the background, because the first scan of a big collection can take a while. Return `{scanning, done, total, roms: [{romPath, system, crc32, sha1}]}`.

## 2. Matching (frontend)
- Same rule as for shortcuts: an API game whose `roms[]` has this system + hash. The original hash means "available", and the patched hash or a local install record means "installed".
- A ROM can also have an SRM shortcut. List it anyway: the list covers every ROM, and the shortcut page is just a second way in.

## 3. UI: "Emulazio-jokoak" section in the sidebar
- Only shown when the EmuDeck integration is on and at least one ROM matches.
- One row per match: title, platform, dump name, state (available / installed), and an Install button that opens the same install popup, with `$(rompath)` = the ROM's path.
- A "Berriro bilatu" button rescans. The scan runs automatically when the sidebar opens if the cache is older than N minutes, not at every plugin start.
- An optional toast after a scan that found new matches: "N joko euskaratu daitezke".

## 4. Changes to shared code
- The install popup and install progress are keyed by `steamId` today. They need a generic key: the shortcut app id when there is one, otherwise `rom:<sha1>`.
- Install records and download stats use the API game id (`snes:<crc32>`), as for the other games.

## 5. Later: ES-DE event scripts (option B)
ES-DE runs user scripts on events, passing the ROM path, game name and system (`game-start`, and `game-select` in newer versions; check this). A script written by the plugin could notify it, so it can show a toast when a translated game is selected or started. This writes into ES-DE's folder, so it would need the user's consent.

## Verification
- A Deck with ES-DE and the test ROM without an SRM shortcut → the sidebar lists it → install → it starts translated from ES-DE.
- A big ROM collection: the first scan doesn't block the UI, and the second scan is instant (cache).
- EmuDeck integration switched off → no section and no scan.
