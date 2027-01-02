# Game Localizations REST API

A REST API that serves information about amateur game localizations from JSON files.

## Features

- Read game localization data from JSON files
- Get list of all available games
- Get specific game information by filename or ID
- CORS enabled for frontend integration

## API Endpoints

### Get API Info
```
GET /
```
Returns information about available endpoints.

### Get All Available Files
```
GET /api/files
```
Returns a list of all JSON files in the data directory.

**Response:**
```json
{
  "success": true,
  "files": ["all-games.json"]
}
```

### Get All Games
```
GET /api/data/games
```
Returns all games with localization information.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "steam:367520",
      "storeIds": { "steam": "367520", "gog": "1308320804" },
      "title": "Hollow Knight",
      "installerUrl": "",
      "instructions": "",
      "lastUpdated": "2026-01-30"
    },
    ...
  ]
}
```

### Find a Game by Store ID
```
GET /api/data/games?store=gog&storeId=1308320804
GET /api/data/games?steamId=367520        (same as store=steam&storeId=367520)
```
Returns a single game (an object, not a list), or 404. `?store=gog` without `storeId` returns only the games sold on that store. The same parameters work on `/api/hub/:hubname`.

### Console ROM Games of a Platform
```
GET /api/data/games?system=snes
```
Returns only the console ROM games for that platform (`nes`, `snes`, `gb`, `gbc`, `gba`, `mastersystem`, `gamegear`, `megadrive`, `n64`, `nds`). Also works on `/api/hub/:hubname`.

### Get Specific Game by ID
```
GET /api/data/games/:id
```
Returns a specific game by its ID.

**Example:**
```
GET /api/data/games/steam:367520
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "steam:367520",
    "storeIds": { "steam": "367520", "gog": "1308320804" },
    "title": "Hollow Knight",
    "installerUrl": "",
    "instructions": "",
    "lastUpdated": "2026-01-30"
  }
}
```

### Count a Download
```
POST /api/stats/download
Content-Type: application/x-www-form-urlencoded

id=steam:367520&hub=hub-ofiziala
```
The plugin calls this after downloading one of a game's installers. `hub` defaults to `hub-ofiziala`; only games in that hub are counted (404 otherwise). Counts are kept per game id in `stats/downloads.json`, which is not served (`stats/.htaccess`), and shown in the admin games list.

## Data Structure

The `data/all-games.json` file contains an array of game objects with the following structure:

- `id` (string): `<store>:<id in that store>` for the first store that sells the game, in the order steam, gog, epic, itchio (e.g. `steam:367520`, or `gog:1308320804` if it isn't on Steam). Console ROM games: `<system>:<crc32>` of their first ROM (e.g. `snes:b19ed489`). The admin page sets it when the game is added and keeps it; it is only recomputed if that store's id (or that ROM) is corrected or removed.
- `roms` (array, console ROM games only): the ROM dumps the translation is made for, as No-Intro lists them: `[{"system": "snes", "name": "Super Mario World (USA)", "crc32": "b19ed489", "size": 524288}]`. `system` is one of `nes`, `snes`, `gb`, `gbc`, `gba`, `mastersystem`, `gamegear`, `megadrive`, `n64`, `nds`; `crc32` is lowercase hex. NES and SNES: the CRC32 of the ROM **without its header** (NES 16-byte iNES header, SNES 512-byte copier header), because header bytes vary between copies of the same dump; the plugin also ignores the header of the user's file. N64: the CRC32 of the ROM in big-endian (`z64`) byte order, No-Intro's; the plugin reads the user's file in that order, whatever its byte order (`z64`, `v64` or `n64`). `size` is optional; old entries may have an unused `sha1`. The plugin finds the ROM through Steam ROM Manager's shortcuts (EmuDeck) and recognises it by its CRC32. ROM games have empty `storeIds`, and their installers are patches (see `installers`).
- `storeIds` (object): the game's identifier in each store that sells it. Keys: `steam` (App ID), `gog` (product ID), `epic` (app name, as Legendary/Heroic call it: the `appId` in the game's catalog `releaseInfo`, e.g. `Salt` for Celeste), `itchio` (game ID from the page's `itch:path` meta). Stores that don't sell the game are left out.
- `steamId` (string, deprecated): not stored; the API copies it from `storeIds.steam` for older plugin versions. Old entries with only `steamId` are served with it as `storeIds.steam`.
- `title` (string): Game title
- `installerUrl` (string): URL to the localization installer
- `installers` (array): `[{type, label, description, url, checksum, command, postInstallInstructions, platforms, byteOrder, altUrl}]`. `type`:
  - `shell`: the plugin downloads `url` and runs `command` in its folder; `$(gamedir)` is replaced by the game's install folder (for the Linux version of a GOG game, its `game` subfolder, where the game's files are; plugins up to 0.7.0 send the install folder itself), and `$(store)` by the store the game was bought in (`steam`, `gog`, `itchio` or `epic`: Steam for Steam games, the game's store for Unifideck and Heroic shortcuts; the install fails for other games). Plugins before 0.6.3 don't replace `$(store)`.
  - `app`: the downloaded file itself is run (`.exe` through Proton); `command` is ignored.
  - `patch` (console ROM games only): `url` is an IPS or BPS patch, with any file name. When RetroArch can apply it at launch (a core that loads the ROM into memory: snes9x, mesen, mgba, gambatte…), the plugin puts it next to the ROM with the ROM's name (soft patching); otherwise it patches the ROM, also inside a .zip/.7z (downloading 7-Zip when needed), and keeps the original as `<ROM>.ez13-orig` for uninstalling. No `command` or `platforms`.
    Which patch fits which file: an IPS has absolute offsets and no checksum; a BPS only applies to the exact file it was made from (its CRC32, header included).
    - NES: IPS recommended, made from a headered `.nes`: it works whatever header the user's file has. A BPS only works on files with the same header.
    - SNES: IPS recommended, made from the headerless (No-Intro) ROM: for a file with a copier header, the plugin writes the IPS with every offset moved 512 bytes (the ROM itself is untouched). A BPS only works on headerless files.
    - N64: BPS recommended. `byteOrder` (`z64`, `v64` or `n64`; missing means `z64`) is the byte order of the ROM the patch was made from. If the user's ROM is in another order, the plugin converts it to that order, patches it and converts it back (always patching the ROM, not soft-patching); plugins up to 0.6.1 ignore `byteOrder`.
    - GB, GBC, GBA, Mega Drive, NDS: BPS (an IPS can't reach past 16 MB).
    - Master System, Game Gear: IPS or BPS, made from the No-Intro ROM (no header; ROMs are at most 4 MB, well within IPS's 16 MB). Copier dumps with a 512-byte header are not recognised. A Game Gear game and its Master System version are different dumps: each needs its own ROM entry and patch.

  `altUrl` (optional, all types): a mirror of `url` with the same file, so `checksum` covers both (the admin page refuses to save if they differ). The plugin downloads it when `url` fails (HTTP or network error, or no data for 30 seconds), and saves it with `url`'s file name, which is the one `command` uses. Plugins up to 0.8.1 ignore it.

  `platforms` (shell/app): where the installer runs (`linux-x64`, `linux-arm64`, `windows-x64`); missing means both Linux. Scripts may still use `$(rompath)` (the ROM file's full path) for ROM games, but the admin page only offers patches for them.
- `uninstaller` (object, optional, at most one; not for console ROM games): `{type, url, checksum, command, platforms, altUrl}`, with the same meaning as in `installers` (`type`: `shell` or `app`; `$(gamedir)` and `$(store)` are replaced in `command`). The plugin downloads and runs it when the user uninstalls the translation, whatever store the game is from; exit code 0 means it was uninstalled. Its downloads are not counted. When there is none, or it doesn't run on the device, Steam games are uninstalled by having Steam verify their files, and other stores' games have no uninstall option. Plugins up to 0.8.1 ignore it.
- `instructions` (string): Installation instructions
- `lastUpdated` (string): Last update date (YYYY-MM-DD)

## Adding New Games

Edit the `data/all-games.json` file and add a new object with the required fields:

```json
{
  "id": "steam:123456",
  "storeIds": { "steam": "123456" },
  "title": "New Game",
  "installerUrl": "https://example.com/installer.zip",
  "instructions": "1. Download the installer\n2. Extract to game directory\n3. Run the game",
  "lastUpdated": "2026-01-30"
}
```

