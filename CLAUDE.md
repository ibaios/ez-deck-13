# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Ez Deck 13 finds unofficial (mostly Basque) game translations for the games in a Steam Deck's library and installs them. It has three parts:

- `plugin/`: a Decky Loader plugin. The frontend is TypeScript/React in `src/`, bundled to `dist/index.js`. The backend is Python in `main.py` and runs as the normal user, not as root.
- `api/`: a PHP REST API with admin pages, served at https://ibaios.eus/ez-deck-13/api. The data is plain JSON in `api/data/`; there is no database.
- `docs/`: a static documentation site written in Basque.

User-facing text (plugin UI, admin pages, docs, script messages) and commit messages are in Basque. Code comments and identifiers are in English.

## Commands

Node and pnpm are only available after loading nvm:

```bash
source "$HOME/.nvm/nvm.sh"
cd plugin && pnpm build                          # rollup → dist/index.js
plugin/node_modules/.bin/tsc --noEmit -p plugin  # type-check (run from the repo root)
```

The type-check always reports two errors that come from dependencies (react-router, and JSX in react-icons). They are not ours.

- **Package:** `plugin/make-zip.sh` writes `plugin/out/<name>-<version>.zip`. Releases are GitHub **pre-releases** of this repo, and the plugin's self-updater (`src/updater.ts`, plus `check_plugin_update` and `download_plugin_update` in `main.py`) reads them.
- **Deploy:** run the VS Code task "Build + Deploy + Restart" (to the Steam Deck over SSH) or "Local Build + Deploy + Restart". Both run `plugin/deploy.sh deck|local` with `DECK_PWD`. The script stops `plugin_loader`, replaces the **whole** plugin folder and starts the loader again. Never copy single files to the Deck.
- `plugin/stage.sh` is the only list of the files the plugin ships, and both the ZIP and the deploy use it. When a new file becomes part of the plugin, add it there.
- The version comes only from `plugin/package.json`. It is not compiled into `dist/index.js`.
- There are no tests and no linter. PHP is not installed locally, so PHP changes can only be reviewed by reading them. When you hand over a PHP change, say that it has not been run.
- `tools/update-rom-dats.py` rebuilds `api/admin/rom-dats/<system>.json` from No-Intro DATs. Run it with `python3 -I`; its docstring explains the usage.

## Architecture

### Data flow

The plugin fetches `GET /api/hub/hub-ofiziala`. A hub (`api/data/hub-*.json`) is a list of `sources`, which are URLs of game JSON files. `load_hub()` in `api/index.php` downloads them, merges them and normalizes them. The official hub's source is `api/data/all-games.json`. In the settings the user can add one extra games JSON by its URL (`src/extraList.ts`): the plugin downloads it itself and merges its games with the hub's. A game in both is taken from the extra list, and the extra list's downloads are not reported. After an installer is downloaded, the plugin sends `POST /api/stats/download`. The download counts live only on the server, in `api/stats/` (gitignored and not served).

`api/README.md` is the reference for the game schema and the endpoints. Read it before you change either one. Key points:

- `id` is `<store>:<id>` for the first store that sells the game, in this order: steam, gog, epic, itchio. ROM games use `<system>:<crc32>` instead. The id is set when the game is added and stays the same, unless that store id (or that ROM) is corrected.
- `storeIds` replaced `steamId`. The API still adds `steamId` to its responses for old plugin versions, and `normalize_game()` (PHP) and `normalizeGame()` (TS) both accept the old form. Keep both forms working: installed plugins keep running old versions.
- `installers[].type` is one of `shell`, `app` or `patch`. `platforms` filters installers by the device's architecture; when it is missing, the installer is for both Linux platforms. `patch` is only for ROM games. It covers IPS/BPS, soft or hard patching, NES/SNES headers and N64 byte order (`byteOrder`).

### Admin (`api/admin/`)

These are PHP pages with inline JS that edit the JSON files directly:

- `jokoak.php`: the game editor. It edits one local source of the official hub, chosen with `?source=`. It starts with the first one, `all-games.json`.
- `hub.php`: hub sources.
- `instalazio-sortzailea.php`: generates installer scripts (bash and .bat).
- `dendak-bilatu.php`: looks up a game's ids in the other stores.
- `rom-bilaketa.php`: searches the `rom-dats` lists.
- `estatistikak.php`: download stats.
- `jarraipena.php`: a spreadsheet-like tracking table for the non-official games of `all-games.json` (translator, who maintains it, installer and test status, notes). Each cell is saved on change to `api/data/jarraipena.json`, keyed by game id.
- `egitekoak.php`: a to-do list.

### Plugin frontend (`plugin/src/`)

- `index.tsx` holds almost all of the frontend. Its main parts are listed below.
  - Global state lives in `localStorage` (`ezdeck13_registry`, `ezdeck13_config`) and in module-level maps, with listener sets for updates.
  - Steam UI patches:
    - `patchGameDetailsRoute` adds the badge on a game's page.
    - `patchLibrary` and `injectEuskarazTab` add the "Euskaraz" and "Erosi gabeak" library tabs.
    - The grid tiles get labels.
  - The install popup is shown with `showModal`. Steam does not move focus left or right inside it, so the `.ez13-nav` D-pad fallback (`linearNavFallback`, throttled by `NAV_REPEAT_MS`) is needed for every direction. Do not remove directions from it.
  - `startInstaller` downloads and runs installers through backend calls.
- `safety.tsx` is the safety net. Every piece of code that runs inside Steam's render tree must go through its helpers, under a `Feature`. When that code throws, the feature is switched off for the session and Steam renders its original output.
- `storeIntegration.ts` and `emudeck.ts` hold separate integrations, each with its own setting and safety feature:
  - Unifideck and Heroic (two instances of the `StoreIntegration` class): Epic, GOG and itch.io games added as non-Steam shortcuts, matched through `storeIds`. Heroic only adds installed games, and only those the user chooses. Its library also counts as owned, and the settings list the translated games missing from Steam.
  - EmuDeck / Steam ROM Manager: ROM shortcuts, matched by the ROM's CRC32.
- `steamLaunch.ts` starts GUI installers through a temporary Steam shortcut, because gamescope only shows windows of apps that Steam launched.
- `updater.ts` installs updates through Decky's own `utilities/install_plugin` route and confirms Decky's install prompt itself. It has to work this way because the backend cannot write to `~/homebrew/plugins`.

### Plugin backend (`plugin/main.py`)

The `Plugin` class has async methods that the frontend calls with `call()` from `@decky/api`. It handles:

- downloads and running commands, as jobs that the frontend polls;
- Proton prefixes;
- self-update;
- reading Steam's binary `shortcuts.vdf`, Unifideck's `games.map` and Heroic's JSON files (a half-written file must never pass for "no games": the frontend would delete install records);
- scanning ROMs: CRC32, headers, N64 byte order, reading inside .zip/.7z (it downloads 7-Zip when needed);
- applying IPS/BPS patches, keeping the original ROM as `<ROM>.ez13-orig` so the patch can be undone.

It uses only the Python standard library and `decky`. Decky's bundled Python may lack modules such as `xml.etree`, so it parses with `re` instead.

## Other files

- `plans/` holds design notes for the ROM work.
- `plugin/IDEIAK.md` is the to-do and ideas list, in Basque.
