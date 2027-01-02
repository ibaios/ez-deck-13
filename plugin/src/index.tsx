import {
  ButtonItem,
  DialogButton,
  Focusable,
  PanelSection,
  PanelSectionRow,
  ToggleField,
  Field,
  staticClasses,
  Navigation,
  afterPatch,
  findInReactTree,
  createReactTreePatcher,
  appDetailsClasses,
  appDetailsHeaderClasses,
  gamepadTabbedPageClasses,
  wrapReactType,
  replacePatch,
  ModalRoot,
  ConfirmModal,
  showModal,
  TextField,
} from "@decky/ui";
import type { GamepadEvent } from "@decky/ui";
import { call, definePlugin, routerHook, toaster } from "@decky/api";
import { useState, useEffect, useRef, Fragment } from "react";
import { ImEllo } from "react-icons/im";
import { FaEye, FaSync, FaCog, FaItchIo, FaSteam } from "react-icons/fa";
import { BiSolidOffer } from "react-icons/bi";
import { SiEpicgames, SiGogdotcom } from "react-icons/si";
import { SteamLaunch, canLaunchViaSteam, launchViaSteam, endSteamLaunch, endAllSteamLaunches } from "./steamLaunch";
import { SafeBoundary, guard, attempt, reportError, onSafetyChange, getDisabledFeatures, resetFeatures, isDisabled, FEATURE_LABELS } from "./safety";
import { UpdateState, useUpdateState, runUpdate, startUpdater, stopUpdater, wakeUpdater, announceVersion } from "./updater";
import {
  StoreFeature, StoreGame, StoreIntegration, STORE_LABELS, storeIntegrations, loadStoreIntegrations, isShortcutAppId,
} from "./storeIntegration";
import {
  EmudeckRom, SYSTEM_LABELS, configureEmudeck, onEmudeckChange, isEmudeckPresent, isEmudeckActive,
  getEmudeckRoms, areEmudeckRomsRead, loadEmudeck, emudeckSettingChanged, emudeckDataReadAt, loadRomInstalls, saveRomInstall,
  forgetRomInstall, romInstallPresent, canUninstallRom, clearRomInstalls,
} from "./emudeck";
import { fetchExtraList, parseListUrl } from "./extraList";
import { Discount, getDiscount, onDiscountsChange, clearDiscounts, loadDiscounts, takeNewDiscounts, forgetSeenDiscounts } from "./discounts";

const API_BASE = "https://ibaios.eus/ez-deck-13/api";

interface Installer {
  /** "shell" (script), "app" (program to run), "patch" (IPS/BPS patch for a
   *  console ROM game: the plugin applies it, see emudeck.ts) */
  type: string;
  label: string;
  description: string;
  url: string;
  /** Mirror with the same file, tried when `url` can't be downloaded */
  altUrl?: string;
  /** SHA-256 (hex) of the file at `url`; empty/missing on old entries */
  checksum?: string;
  /** Only used by "shell" installers; "app" installers run the downloaded file, "patch" ones apply it */
  command: string;
  postInstallInstructions: string;
  /** Where the installer runs: "linux-x64", "linux-arm64", "windows-x64"…
   *  Missing/empty on old entries, which means "linux-any" (a plain script). */
  platforms?: string[];
  /** "patch" installers of N64 games: the byte order the patch was made from
   *  ("z64", "v64", "n64"); missing means "z64". The backend converts a ROM in
   *  another order to it before patching. */
  byteOrder?: string;
}

/** Runs like an installer, but takes the translation out. At most one per game,
 *  never for console ROM games (their patches are undone by our backend). */
type Uninstaller = Omit<Installer, 'label' | 'description' | 'postInstallInstructions'>
  & Partial<Pick<Installer, 'postInstallInstructions'>>;

/** The game's identifier in each store that sells it: "steam" (App ID),
 *  "gog", "epic", "itchio"… "steam" is used for Steam games; the
 *  others to recognise games added by Unifideck or Heroic (see storeIntegration.ts). */
type StoreIds = Partial<Record<string, string>>;

/** A ROM dump a console game's translation is made for (No-Intro), e.g.
 *  {system: "snes", name: "Super Mario World (USA)", crc32: "b19ed489"}.
 *  NES/SNES: CRC32 of the ROM without its header; N64: of the ROM in z64
 *  byte order (the backend reads any order as z64). (Old entries may have an
 *  unused sha1.) */
interface RomDump {
  system: string;
  name?: string;
  crc32: string;
  size?: number;
}

interface LocalizedGame {
  /** "<store>:<id in that store>" for the game's first store (steam, gog,
   *  epic, itchio), e.g. "steam:367520"; console ROM games: "<system>:<crc32>",
   *  e.g. "snes:b19ed489". Set when the game is added. */
  id: string;
  storeIds: StoreIds;
  /** Console ROM games only: the dumps the translation is for (see emudeck.ts) */
  roms?: RomDump[];
  title: string;
  official: boolean;
  dlc: boolean;
  demo: boolean;
  author: string;
  instructions: string;
  installers: Installer[];
  /** Missing: Steam games are uninstalled by verifying their files, other
   *  stores' games can't be uninstalled */
  uninstaller?: Uninstaller;
  lastUpdated: string;
}

// Throughout this file, "steamId" is the game's app id in Steam's library:
// a Steam App ID, or (integrations) a non-Steam shortcut's id.
// Entries saved by older versions also have "id" (the game's id back then):
// it was never read, and is left as it is.
interface RegistryEntry {
  steamId: string;
  lastUpdated: string;
  lastInstalled?: string;
  state: 'discovered' | 'installed' | 'updateAvailable' | 'missing';
}

const REGISTRY_KEY = 'ezdeck13_registry';
const CONFIG_KEY = 'ezdeck13_config';

interface PluginConfig {
  showNotifications: boolean;
  badgeOnRight: boolean;
  showEuskarazSection: boolean;
  euskarazShowNotInstalled: boolean;
  euskarazShowUnowned: boolean;
  autoUpdate: boolean;
  /** Also handle games added by Unifideck (only if Unifideck is installed) */
  unifideckIntegration: boolean;
  /** Also handle games added to Steam by Heroic Games Launcher (only if Heroic is installed) */
  heroicIntegration: boolean;
  /** Also handle EmuDeck's ROMs added by Steam ROM Manager (only if EmuDeck is installed) */
  emudeckIntegration: boolean;
  /** Steam discounts of the translated games not bought: a badge in the
   *  "Erosi gabeak" tab, and a toast when a discount is new */
  showDiscounts: boolean;
  /** URL of a games JSON whose games are added to the hub's; "" for none */
  extraListUrl: string;
}

const defaultConfig: PluginConfig = { showNotifications: true, badgeOnRight: true, showEuskarazSection: true, euskarazShowNotInstalled: true, euskarazShowUnowned: false, autoUpdate: true, unifideckIntegration: true, heroicIntegration: true, emudeckIntegration: true, showDiscounts: true, extraListUrl: "" };

function loadConfig(): PluginConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return { ...defaultConfig };
    return { ...defaultConfig, ...JSON.parse(raw) };
  } catch { return { ...defaultConfig }; }
}

function saveConfig(cfg: PluginConfig): void {
  try { localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg)); } catch {}
}

let pluginConfig: PluginConfig = loadConfig();

const configListeners = new Set<() => void>();
function notifyConfigUpdate(): void { configListeners.forEach(cb => { try { cb(); } catch (e) { reportError("core", e, "configListener"); } }); }

// Parsed registry, reused while the stored text is unchanged (the library
// tabs read it on every render). Callers get copies, so they may mutate them.
let registryCache: { raw: string; entries: RegistryEntry[] } | null = null;

function loadRegistry(): Map<string, RegistryEntry> {
  try {
    const raw = localStorage.getItem(REGISTRY_KEY);
    if (!raw) return new Map();
    if (registryCache?.raw !== raw) registryCache = { raw, entries: JSON.parse(raw) };
    return new Map(registryCache.entries.map((e: RegistryEntry) => [e.steamId, { ...e }]));
  } catch { return new Map(); }
}

function saveRegistry(reg: Map<string, RegistryEntry>): void {
  try {
    localStorage.setItem(REGISTRY_KEY, JSON.stringify(Array.from(reg.values())));
  } catch {}
}

// --- Platform: which installers can run on this device ---

// "<os>-<arch>" from the backend (e.g. linux-x64, linux-arm64 on DroidDeck);
// null until known, or if the backend could not say.
let hostPlatform: string | null = null;
let hostPlatformPromise: Promise<string | null> | null = null;

function loadHostPlatform(): Promise<string | null> {
  if (!hostPlatformPromise) {
    hostPlatformPromise = call<[], string>("get_platform")
      .then(p => (hostPlatform = typeof p === 'string' && p ? p : null))
      .catch(e => { reportError("core", e, "get_platform"); hostPlatformPromise = null; return null; });
  }
  return hostPlatformPromise;
}

function installerFits(installer: Pick<Installer, 'platforms'>, host: string | null): boolean {
  if (!host) return true; // unknown device: show everything, as old versions did
  const platforms = Array.isArray(installer.platforms) && installer.platforms.length > 0
    ? installer.platforms
    : ['linux-any'];
  const os = host.split('-')[0];
  const accepted = new Set([host, `${os}-any`]);
  if (host === 'windows-arm64') accepted.add('windows-x64'); // Windows on ARM runs x64 programs
  return platforms.some(p => accepted.has(p));
}

// Map steamId -> full game data (only games with a Steam App ID)
const localizedGamesMap = new Map<string, LocalizedGame>();
// Every game of the hub, with or without a Steam App ID
let allGames: LocalizedGame[] = [];
// Where allGames comes from: the official hub, and the user's extra list
let hubGames: LocalizedGame[] = [];
let extraGames: LocalizedGame[] = [];
let initPromise: Promise<void> | null = null;

function steamIdOf(game: LocalizedGame): string {
  return game.storeIds.steam ?? "";
}

// Games from the API. Older data (and hubs not migrated yet) only have
// "steamId" instead of "storeIds": read it as storeIds.steam.
function normalizeGame(raw: LocalizedGame & { steamId?: string }): LocalizedGame {
  const storeIds: StoreIds = { ...(raw.storeIds ?? {}) };
  if (!storeIds.steam && raw.steamId) storeIds.steam = String(raw.steamId);
  return { ...raw, storeIds };
}

// Keep the hub's games: all of them in allGames, and those a Steam library
// can have (with a Steam App ID) in localizedGamesMap.
function setGamesData(data: Array<LocalizedGame & { steamId?: string }>): void {
  allGames = (Array.isArray(data) ? data : []).map(normalizeGame);
  localizedGamesMap.clear();
  for (const game of allGames) if (steamIdOf(game) !== "") localizedGamesMap.set(steamIdOf(game), game);
  rebuildAllStoreMatches();
  rebuildEmudeckMatches();
}

// What identifies a game across lists: its id, store ids and ROMs
function gameKeys(game: LocalizedGame): string[] {
  return [
    game.id,
    ...Object.entries(game.storeIds).map(([store, id]) => `${store}:${id}`),
    ...(game.roms ?? []).map(r => `${r.system}:${r.crc32.toLowerCase()}`),
  ];
}

// The hub's games plus the extra list's; a game in both is taken from the extra list
function mergeGames(): void {
  const extra = new Set(extraGames.flatMap(gameKeys));
  setGamesData([...hubGames.filter(g => !gameKeys(g).some(k => extra.has(k))), ...extraGames]);
}

interface LoadedGames {
  hub: LocalizedGame[];
  extraUrl: string;
  /** null: the extra list couldn't be read (see extraError) */
  extra: LocalizedGame[] | null;
  extraError?: string;
}

// Read the official hub (throws if it can't) and the extra list, if there is one
async function loadGames(): Promise<LoadedGames> {
  const extraUrl = pluginConfig.extraListUrl;
  let extraError: string | undefined;
  const extraRead: Promise<LocalizedGame[] | null> = !extraUrl ? Promise.resolve([]) : fetchExtraList(extraUrl).catch(e => {
    extraError = `Ezin izan da zerrenda gehigarria irakurri. ${e instanceof Error ? e.message : String(e)}`;
    return null;
  });
  const resp = await fetch(`${API_BASE}/hub/hub-ofiziala`, { cache: 'no-store' });
  if (!resp.ok) throw new Error(`APIko errorea: ${resp.status}`);
  const json = await resp.json() as { success: boolean; data: LocalizedGame[] };
  if (!json.success) throw new Error("APIak errore bat itzuli du");
  const extra = await extraRead;
  return { hub: json.data, extraUrl, extra, extraError };
}

function applyLoadedGames(loaded: LoadedGames): void {
  hubGames = (Array.isArray(loaded.hub) ? loaded.hub : []).map(normalizeGame);
  // Not if it failed (the games read before are kept), or if the user changed
  // the list meanwhile (setExtraList has already put the new one)
  if (loaded.extra && loaded.extraUrl === pluginConfig.extraListUrl) extraGames = loaded.extra.map(normalizeGame);
  mergeGames();
}

// Use another extra list, already read ("" and no games: none)
function setExtraList(url: string, games: LocalizedGame[]): void {
  pluginConfig = { ...pluginConfig, extraListUrl: url };
  saveConfig(pluginConfig);
  extraGames = games.map(normalizeGame);
  // Hub not loaded (yet): the games are merged when it is
  if (hubGames.length > 0) {
    mergeGames();
    updateRegistryFromData();
    // A check already running doesn't know the new games
    (discountCheck ?? Promise.resolve()).then(() => refreshDiscounts());
  }
  notifyConfigUpdate(); // settings, library tabs
}

// --- Unifideck and Heroic integrations: games from other stores ---
// Their shortcuts are matched with the hub's games through storeIds (GOG
// product ID, Epic/Legendary app_name, itch.io game ID). Every use goes
// through guard(integration.feature): an error switches off that one only.

interface StoreMatch { game: LocalizedGame; sg: StoreGame; integration: StoreIntegration }

interface StoreMatches {
  /** Shortcut app id -> translated game, for every shortcut (installed or not) */
  byAppId: Map<string, StoreMatch>;
  /** Hub game ids owned in another store */
  ownedIds: Set<string>;
  /** Translated games installed there but without a Steam shortcut (Heroic) */
  notInSteam: LocalizedGame[];
}

const storeMatches = new Map<StoreFeature, StoreMatches>();
const noStoreMatches = (): StoreMatches => ({ byAppId: new Map(), ownedIds: new Set(), notInSteam: [] });
const NO_STORE_MATCHES = noStoreMatches(); // shared: never changed
const storeKey = (store: string, id: string) => `${store}:${id.trim().toLowerCase()}`;

function rebuildStoreMatches(integration: StoreIntegration): void {
  const result = guard(integration.feature, "match", noStoreMatches(), () => {
    const matches = noStoreMatches();
    const library = integration.getLibrary();
    if (library.length === 0 || allGames.length === 0) return matches;
    const byStoreId = new Map<string, LocalizedGame>();
    for (const game of allGames) {
      for (const [store, id] of Object.entries(game.storeIds ?? {})) {
        if (store !== "steam" && id) byStoreId.set(storeKey(store, String(id)), game);
      }
    }
    const withShortcut = new Set<string>();
    for (const sg of integration.getGames().values()) {
      withShortcut.add(storeKey(sg.store, sg.storeGameId));
      const game = byStoreId.get(storeKey(sg.store, sg.storeGameId));
      if (game) matches.byAppId.set(sg.appId, { game, sg, integration });
    }
    for (const g of library) {
      const key = storeKey(g.store, g.storeGameId);
      const game = byStoreId.get(key);
      if (!game) continue;
      matches.ownedIds.add(game.id);
      if (g.installed && !withShortcut.has(key)) matches.notInSteam.push(game);
    }
    return matches;
  });
  storeMatches.set(integration.feature, result);
}

function rebuildAllStoreMatches(): void {
  storeIntegrations.forEach(rebuildStoreMatches);
}

/** An integration's matches (none if it isn't active). */
function matchesOf(integration: StoreIntegration): StoreMatches {
  return guard(integration.feature, "matches", NO_STORE_MATCHES, () =>
    (integration.isActive() ? storeMatches.get(integration.feature) : undefined) ?? NO_STORE_MATCHES);
}

/** The Unifideck or Heroic game behind this app id, if its integration is active. */
function storeMatchFor(appId: string): StoreMatch | undefined {
  if (!isShortcutAppId(appId)) return undefined;
  for (const integration of storeIntegrations) {
    const match = matchesOf(integration).byAppId.get(appId);
    if (match) return match;
  }
  return undefined;
}

/** Every shortcut of the active integrations that has a translation. */
function allStoreMatches(): StoreMatch[] {
  return storeIntegrations.flatMap(i => Array.from(matchesOf(i).byAppId.values()));
}

/** Hub game ids owned in other stores (empty if the integrations are off). */
function getOwnedElsewhereIds(): Set<string> {
  return new Set(storeIntegrations.flatMap(i => Array.from(matchesOf(i).ownedIds)));
}

// --- EmuDeck integration: console ROMs ---
// Steam ROM Manager's shortcuts are matched with the hub's ROM games through
// the ROM's CRC32 (roms[].crc32; NES/SNES without the header): of the
// original ROM when we patched it (kept next to it), or of the ROM itself.
// After an installer script changed a ROM, its new CRC32 is in
// loadRomInstalls(). Every use goes through guard("emudeck"): an error
// switches off the integration only.

interface EmudeckMatch { game: LocalizedGame; rom: EmudeckRom }

// Shortcut app id -> translated game, for every ROM shortcut with a translation
let emudeckMatches = new Map<string, EmudeckMatch>();

function rebuildEmudeckMatches(): void {
  const matches = new Map<string, EmudeckMatch>();
  guard("emudeck", "match", undefined, () => {
    const roms = getEmudeckRoms();
    if (roms.size === 0 || allGames.length === 0) return;
    const byCrc = new Map<string, { game: LocalizedGame; dump: RomDump }[]>();
    const byId = new Map<string, LocalizedGame>();
    for (const game of allGames) {
      byId.set(game.id, game);
      for (const dump of Array.isArray(game.roms) ? game.roms : []) {
        const crc = String(dump?.crc32 ?? "").trim().toLowerCase();
        if (!crc) continue;
        if (!byCrc.has(crc)) byCrc.set(crc, []);
        byCrc.get(crc)!.push({ game, dump });
      }
    }
    const installs = loadRomInstalls();
    for (const rom of roms.values()) {
      // The original ROM: a dump the translation is made for
      const orig = rom.original ?? rom;
      const hit = (byCrc.get(orig.crc32) ?? []).find(c => c.dump.system === rom.system);
      if (hit) { matches.set(rom.appId, { game: hit.game, rom }); continue; }
      // Translated by a script: the ROM has the CRC32 it had right after the install
      const rec = installs[rom.appId];
      const game = rec && rec.romPath === rom.romPath && rec.crc32 === rom.crc32
        ? byId.get(rec.gameId) : undefined;
      if (game) matches.set(rom.appId, { game, rom });
    }
  });
  emudeckMatches = matches;
}

/** The EmuDeck ROM behind this app id, if it has a translation and the integration is active. */
function emudeckMatchFor(appId: string): EmudeckMatch | undefined {
  if (!isShortcutAppId(appId)) return undefined;
  return guard("emudeck", "matchFor", undefined, () => isEmudeckActive() ? emudeckMatches.get(appId) : undefined);
}

/** ROM shortcuts with a translation (empty if the integration is off). */
function emudeckMatchList(): EmudeckMatch[] {
  return guard("emudeck", "matchList", [] as EmudeckMatch[], () =>
    isEmudeckActive() ? Array.from(emudeckMatches.values()) : []);
}

/** The integration (safety feature) a non-Steam shortcut belongs to. */
function shortcutFeature(appId: string): "emudeck" | StoreFeature {
  if (guard("emudeck", "owner", false, () => isEmudeckActive() && getEmudeckRoms().has(appId))) return "emudeck";
  const owner = storeIntegrations.find(i => guard(i.feature, "owner", false, () => i.getGames().has(appId)))
    // Not known (yet): the integration that can still claim it
    ?? storeIntegrations.find(i => i.isUsable());
  return owner?.feature ?? "emudeck";
}

/** The translated game for an app of Steam's library (Steam game, or an integration's shortcut). */
function localizedForApp(appId: string): LocalizedGame | undefined {
  return localizedGamesMap.get(appId) ?? storeMatchFor(appId)?.game ?? emudeckMatchFor(appId)?.game;
}

/** A translated game installed in the user's library (see updateRegistryFromData). */
interface LibraryTarget {
  appId: string;
  game: LocalizedGame;
  /** Store the game comes from, for Unifideck and Heroic games ("gog", "epic"…) */
  store?: string;
  /** Console, for EmuDeck's ROMs ("snes"…) */
  system?: string;
}

const registryUpdateListeners = new Set<() => void>();
function notifyRegistryUpdate(): void { registryUpdateListeners.forEach(cb => { try { cb(); } catch (e) { reportError("core", e, "registryListener"); } }); }

// One line of installer output, from stdout ('o') or stderr ('e')
type OutputLine = ['o' | 'e', string];

// Module-level install progress (survives popup close/reopen)
interface InstallProgress {
  phase: 'downloading' | 'checksum' | 'running' | 'done';
  result?: InstallResult;
  liveOutput?: OutputLine[];
  jobId?: string;
  checksum?: { expected: string; actual: string };
  downloaded?: { bytes: number; total: number | null };
}

// Basque number formatting: comma as decimal separator, "%" before the number
function formatDecimal(n: number, digits: number): string {
  return n.toFixed(digits).replace('.', ',');
}
function formatPercent(n: number): string {
  return `%${Math.floor(n)}`;
}

function formatDownload(d?: { bytes: number; total: number | null }): string {
  if (!d) return "Deskargatzen...";
  const mb = (n: number) => formatDecimal(n / 1048576, 1);
  if (d.total) return `Deskargatzen... ${formatPercent((d.bytes / d.total) * 100)} (${mb(d.bytes)} / ${mb(d.total)} MB)`;
  return `Deskargatzen... ${mb(d.bytes)} MB`;
}
const installProgress = new Map<string, InstallProgress>();
const installProgressListeners = new Map<string, Set<() => void>>();
// Games whose run in installProgress is (or was) their uninstaller's, by steamId
const uninstallRuns = new Set<string>();
const cancelFlags = new Map<string, boolean>();
// Installers of type "app" launched through Steam (temporary shortcut), by steamId
const steamLaunches = new Map<string, SteamLaunch>();

// Pending answer to a checksum mismatch, by steamId
type ChecksumDecision = 'retry' | 'continue' | 'cancel';
const checksumDecisions = new Map<string, (d: ChecksumDecision) => void>();

function answerChecksum(steamId: string, decision: ChecksumDecision): void {
  const resolve = checksumDecisions.get(steamId);
  checksumDecisions.delete(steamId);
  resolve?.(decision);
}

function waitForChecksumDecision(steamId: string): Promise<ChecksumDecision> {
  return new Promise(resolve => {
    answerChecksum(steamId, 'cancel'); // drop any stale prompt
    checksumDecisions.set(steamId, resolve);
  });
}

function setInstallProgress(steamId: string, progress: InstallProgress | null): void {
  if (progress === null) installProgress.delete(steamId);
  else installProgress.set(steamId, progress);
  installProgressListeners.get(steamId)?.forEach(cb => { try { cb(); } catch (e) { reportError("popup", e, "installListener"); } });
}

function subscribeInstall(steamId: string, cb: () => void): () => void {
  if (!installProgressListeners.has(steamId)) installProgressListeners.set(steamId, new Set());
  installProgressListeners.get(steamId)!.add(cb);
  return () => { installProgressListeners.get(steamId)?.delete(cb); };
}

function cancelInstall(steamId: string): void {
  const jobId = installProgress.get(steamId)?.jobId;
  if (jobId) call<[string], { ok: boolean }>("cancel_job", jobId).catch(() => {});
  const launch = steamLaunches.get(steamId);
  if (launch) { steamLaunches.delete(steamId); endSteamLaunch(launch).catch(() => {}); }
  cancelFlags.set(steamId, true);
  answerChecksum(steamId, 'cancel');
  setInstallProgress(steamId, null);
}

// Call after each await in startInstaller. If cancelled, also resets state to idle.
// A translation is being installed: a plugin update (which reloads the plugin) must wait
function isInstallBusy(): boolean {
  if (steamLaunches.size > 0) return true;
  for (const p of installProgress.values()) if (p.phase !== 'done') return true;
  return false;
}

function checkCancelled(steamId: string): boolean {
  if (!cancelFlags.get(steamId)) return false;
  cancelFlags.delete(steamId);
  setInstallProgress(steamId, null);
  return true;
}


// Steam sets `installed` as soon as a download starts. Treat a game as
// installed only once its first download is complete (not downloading,
// queued, paused or failed). Updates of an already installed game don't count.
const NOT_YET_INSTALLED_STATUSES = new Set([
  3,  // Installing
  7,  // Downloading
  9,  // ReadyToInstall
  22, // DownloadPaused
  23, // DownloadQueued
  24, // DownloadRequired
  38, // DownloadFailed
]);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function isAppFullyInstalled(app: any): boolean {
  if (!app?.installed) return false;
  const local = app.local_per_client_data;
  if (!local) return true;
  return !NOT_YET_INSTALLED_STATUSES.has(local.display_status);
}

// Sync the registry with the installed games that have a translation (Steam
// games, and other stores' installed through Unifideck or Heroic). Returns them.
function updateRegistryFromData(silent = false): LibraryTarget[] {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allApps: any[] = (window as any).appStore?.allApps ?? [];
  const installedIds = new Set<string>(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    allApps.filter(isAppFullyInstalled).map((app: any) => String(app.appid))
  );
  // Installed app id -> its translated game
  const found = new Map<string, LibraryTarget>();
  for (const game of localizedGamesMap.values()) {
    const steamId = steamIdOf(game);
    if (installedIds.has(steamId)) found.set(steamId, { appId: steamId, game });
  }
  // Other stores: shortcuts always look installed to Steam; Unifideck and
  // Heroic say which really are
  const storeKnown = new Set<string>();
  const storeInstalled = new Set<string>();
  for (const integration of storeIntegrations) {
    guard(integration.feature, "registry", undefined, () => {
      for (const sg of integration.getGames().values()) {
        storeKnown.add(sg.appId);
        if (sg.installed) storeInstalled.add(sg.appId);
      }
      for (const { game, sg } of matchesOf(integration).byAppId.values()) {
        if (sg.installed) found.set(sg.appId, { appId: sg.appId, game, store: sg.store });
      }
    });
  }
  // EmuDeck: a ROM shortcut is installed while the ROM file it launches is there
  const edActive = guard("emudeck", "registryActive", false, isEmudeckActive);
  const edRoms = new Set<string>();
  // Translations removed outside the plugin (patch file deleted, ROM restored)
  const edRemoved = new Set<string>();
  if (edActive) {
    guard("emudeck", "registry", undefined, () => {
      for (const rom of getEmudeckRoms().values()) edRoms.add(rom.appId);
      const installs = loadRomInstalls();
      const readAt = emudeckDataReadAt();
      for (const m of emudeckMatchList()) {
        found.set(m.rom.appId, { appId: m.rom.appId, game: m.game, system: m.rom.system });
        const rec = installs[m.rom.appId];
        // Only data read after the install can tell
        if (rec && readAt > (rec.at ?? 0) && !installProgress.has(m.rom.appId) && !romInstallPresent(rec, m.rom)) {
          forgetRomInstall(m.rom.appId);
          edRemoved.add(m.rom.appId);
        }
      }
    });
  }
  const reg = loadRegistry();
  const newTitles: string[] = [];
  const updatedTitles: string[] = [];
  for (const { appId: steamId, game } of found.values()) {
    const existing = reg.get(steamId);
    if (!existing) {
      reg.set(steamId, { steamId, lastUpdated: game.lastUpdated, state: 'discovered' });
      newTitles.push(game.title);
    } else if (existing.state === 'missing') {
      existing.lastUpdated = game.lastUpdated;
      if (!existing.lastInstalled) { existing.state = 'discovered'; newTitles.push(game.title); }
      else if (new Date(game.lastUpdated) > new Date(existing.lastInstalled)) { existing.state = 'updateAvailable'; updatedTitles.push(game.title); }
      else { existing.state = 'installed'; }
    } else if (existing.lastInstalled && game.lastUpdated !== existing.lastUpdated && new Date(game.lastUpdated) > new Date(existing.lastInstalled)) {
      existing.lastUpdated = game.lastUpdated;
      existing.state = 'updateAvailable';
      updatedTitles.push(game.title);
    }
  }
  for (const steamId of edRemoved) {
    const entry = reg.get(steamId);
    if (entry && entry.lastInstalled) { entry.state = 'discovered'; delete entry.lastInstalled; }
  }
  for (const [steamId, entry] of reg) {
    let installed: boolean;
    if (!isShortcutAppId(steamId)) installed = installedIds.has(steamId);
    else if (edRoms.has(steamId)) installed = true;
    else if (storeKnown.has(steamId)) installed = storeInstalled.has(steamId);
    else {
      // A shortcut no integration knows now. An integration that is off or
      // failed may still own it: keep its records as they are for next time.
      const storesSettled = storeIntegrations.every(i => i.isActive() || i.isPresent() === false);
      const edSettled = edActive || isEmudeckPresent() === false;
      if (!storesSettled || !edSettled) continue;
      installed = false;
    }
    if (!installed) { reg.delete(steamId); continue; }
    if (!found.has(steamId) && entry.state !== 'missing') entry.state = 'missing';
  }
  saveRegistry(reg);
  notifyRegistryUpdate();
  const foundGames = Array.from(found.values());
  if (silent) return foundGames;
  if (newTitles.length > 0 && toaster && pluginConfig.showNotifications) toaster.toast({ title: "Euskarazko joko berriak daude!", body: newTitles.join(', '), duration: 7000 });
  if (updatedTitles.length > 0 && toaster && pluginConfig.showNotifications) toaster.toast({ title: "Joko batzuen itzulpenak eguneratu dira", body: updatedTitles.join(', '), duration: 7000 });
  return foundGames;
}

// Forget everything the plugin knows: install records and the cached games
// list. Afterwards the plugin is as freshly installed: the list is empty until
// the user analyses the games again (or a game page triggers initPlugin).
// Settings (CONFIG_KEY) are kept.
function clearPluginData(): void {
  try { localStorage.removeItem(REGISTRY_KEY); } catch {}
  // Drop finished/failed install results; running installs keep going
  for (const [steamId, p] of Array.from(installProgress)) {
    if (p.phase === 'done') setInstallProgress(steamId, null);
  }
  localizedGamesMap.clear();
  allGames = [];
  hubGames = [];
  extraGames = [];
  clearRomInstalls();
  forgetSeenDiscounts();
  rebuildAllStoreMatches();
  rebuildEmudeckMatches();
  initPromise = null;
  notifyRegistryUpdate(); // sidebar list, badges, popup
  notifyConfigUpdate();   // library "Euskaraz" tab
}

// The translation was installed: the registry says so (badge, popup, list)
function markTranslationInstalled(steamId: string): void {
  const reg = loadRegistry();
  const entry = reg.get(steamId);
  if (!entry) return;
  entry.state = 'installed';
  entry.lastInstalled = new Date().toISOString().split('T')[0];
  saveRegistry(reg);
  notifyRegistryUpdate();
}

// Uninstall an EmuDeck game's translation: our backend deletes the patch we
// placed next to the ROM, or restores the original ROM we kept.
// Returns an error message, or null when done.
async function uninstallRomTranslation(steamId: string): Promise<string | null> {
  try {
    await loadEmudeck(0);
    const ed = emudeckMatchFor(steamId);
    if (!ed) return "ROMa ez da aurkitu.";
    const rec = loadRomInstalls()[steamId];
    const patchFile = rec?.method === 'soft' ? rec.patchFile : '';
    const res = await withTimeout(
      call<[string, string], { ok: boolean; log?: string; error?: string }>("uninstall_rom_patch", ed.rom.romPath, patchFile),
      600000, "DESINSTALAZIOA backend (main.py)");
    if (!res?.ok) return res?.error || "Errore ezezaguna";
    forgetRomInstall(steamId);
    uninstallTranslation(steamId); // registry: no longer installed
    return null;
  } catch (e) {
    return String(e);
  } finally {
    loadEmudeck(0); // its change rematches the games (onEmudeckData)
  }
}

// The translation was taken out: the registry no longer says it's installed
function markTranslationUninstalled(steamId: string): void {
  const reg = loadRegistry();
  const entry = reg.get(steamId);
  if (!entry) return;
  entry.state = 'discovered';
  delete entry.lastInstalled;
  saveRegistry(reg);
  notifyRegistryUpdate();
}

// "Uninstall" a translation that has no uninstaller: ask Steam to verify the game's files (which
// restores the original ones) and forget that the translation was installed.
// Returns false if Steam's verify API isn't available, or the game isn't a
// Steam game (Unifideck, Heroic: the user must verify or reinstall it there).
function uninstallTranslation(steamId: string): boolean {
  markTranslationUninstalled(steamId);
  if (isShortcutAppId(steamId)) return false; // Steam can't verify a non-Steam game
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const apps = (window as any).SteamClient?.Apps;
  if (typeof apps?.VerifyApp !== "function") return false;
  try {
    Promise.resolve(apps.VerifyApp(Number(steamId))).catch((e: unknown) => reportError("popup", e, "VerifyApp"));
    return true;
  } catch (e) {
    reportError("popup", e, "VerifyApp");
    return false;
  }
}

function initPlugin(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      try {
        // Not awaited: the first read hashes every ROM. Its data syncs the
        // registry when it arrives (onEmudeckData).
        loadEmudeck(0); // never rejects
        const games = await loadGames();
        await withRegistrySyncHeld(() => loadStoreIntegrations(0)); // never rejects
        applyLoadedGames(games);
        updateRegistryFromData();
        if (games.extraError && pluginConfig.showNotifications) toaster.toast({ title: "Ez Deck 13", body: games.extraError, duration: 7000 });
      } catch {}
    })();
  }
  return initPromise;
}

// While > 0, a change in the integrations' data doesn't sync the registry by itself:
// the caller (startup, "Berritu zerrenda") does it right after, with toasts.
let registrySyncHold = 0;
async function withRegistrySyncHeld<T>(fn: () => Promise<T>): Promise<T> {
  registrySyncHold++;
  try { return await fn(); } finally { registrySyncHold--; }
}

// Unifideck's or Heroic's data changed (game installed/removed there, setting
// toggled, integration failed): rematch, resync the registry quietly, redraw the library.
function onStoreData(integration: StoreIntegration): void {
  rebuildStoreMatches(integration);
  if (allGames.length > 0 && registrySyncHold === 0) updateRegistryFromData(true);
  else notifyRegistryUpdate();
  notifyConfigUpdate(); // library tabs
}

// EmuDeck's data changed (ROMs read for the first time, ROM added, removed or
// patched, setting toggled, integration failed): rematch, resync the registry,
// redraw the library. The first sync after startup shows the usual toast for
// ROM games found (the ROMs are usually read after the games list).
let emudeckSyncedOnce = false;
function onEmudeckData(): void {
  rebuildEmudeckMatches();
  if (allGames.length > 0 && registrySyncHold === 0) {
    updateRegistryFromData(emudeckSyncedOnce);
    emudeckSyncedOnce = true;
  } else notifyRegistryUpdate();
  notifyConfigUpdate(); // library tabs
}

function isGameInstalled(steamId: string): boolean {
  // EmuDeck: the shortcut's ROM file is there
  if (emudeckMatchFor(steamId)) return true;
  const storeMatch = storeMatchFor(steamId);
  if (storeMatch) return storeMatch.sg.installed;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allApps: any[] = (window as any).appStore?.allApps ?? [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return allApps.some((app: any) => String(app.appid) === steamId && isAppFullyInstalled(app));
}

// --- Install modal (opened through Steam's own modal manager) ---
// showModal gives the popup its own gamepad navigation tree: focus is trapped
// inside, the first button gets focus, and B closes it restoring focus.

let openModalHandle: { Close: () => void } | null = null;

function closeInstallPopup(): void {
  const h = openModalHandle;
  openModalHandle = null;
  try { h?.Close(); } catch {}
}

function openInstallPopup(game: LocalizedGame, steamId: string): void {
  closeInstallPopup();
  attempt("popup", "showModal", undefined, () => {
    openModalHandle = showModal(<InstallModal game={game} steamId={steamId} />);
  });
}

function InstallModal({ game, steamId, closeModal }: {
  game: LocalizedGame;
  steamId: string;
  closeModal?: () => void;
}) {
  const close = () => {
    openModalHandle = null;
    closeModal?.();
  };
  return (
    <ModalRoot closeModal={close} onCancel={close} bAllowFullSize>
      {/* A non-Steam game's popup failing only switches off that integration */}
      <SafeBoundary feature={isShortcutAppId(steamId) ? shortcutFeature(steamId) : "popup"}>
        <InstallPopup game={game} steamId={steamId} onClose={close} />
      </SafeBoundary>
    </ModalRoot>
  );
}

// Gamepad direction values (GamepadButton enum in @decky/ui)
const DIR_UP = 9, DIR_DOWN = 10, DIR_LEFT = 11, DIR_RIGHT = 12;

// Minimum time between two focus moves. A held stick (or a quick flick) sends
// direction events faster than this; without the wait, focus raced to the end.
const NAV_REPEAT_MS = 100;

// Time of the last focus change inside the popup (set by onFocusCapture)
let lastNavFocusAt = 0;
function markNavFocus(): void { lastNavFocusAt = Date.now(); }

/** Visible, enabled `.ez13-nav` items (and `.ez13-nav-input` text fields) inside the popup, in DOM order */
function navItems(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(".ez13-nav, .ez13-nav-input input"))
    .filter(el => el.offsetParent !== null && !el.hasAttribute("disabled"));
}

/** Scroll the popup body (`.ez13-scroll`) all the way up or down. */
function scrollPopupEdge(root: HTMLElement, toTop: boolean): void {
  const body = root.querySelector<HTMLElement>(".ez13-scroll");
  if (body) body.scrollTop = toTop ? 0 : body.scrollHeight;
}

/**
 * Steam only scrolls enough to make the focused button visible, so the text
 * above the first button (and the bottom of the last box) could stay hidden.
 * When the focused button is in the top row of buttons, show the top of the
 * popup; when it is in the bottom row, show the bottom.
 */
function scrollEdgeForFocus(root: HTMLElement | null): void {
  if (!root) return;
  const items = navItems(root);
  const active = root.ownerDocument.activeElement;
  const el = active ? items.find(i => i === active || i.contains(active)) : undefined;
  if (!el) return;
  const r = el.getBoundingClientRect();
  const others = items.filter(o => o !== el).map(o => o.getBoundingClientRect());
  if (!others.some(o => o.bottom <= r.top + 1)) scrollPopupEdge(root, true);
  else if (!others.some(o => o.top >= r.bottom - 1)) scrollPopupEdge(root, false);
}

/** Run scrollEdgeForFocus after Steam's own scroll-into-view (now and once more later). */
function scheduleEdgeScroll(root: HTMLElement | null): void {
  setTimeout(() => { try { scrollEdgeForFocus(root); } catch {} }, 0);
  setTimeout(() => { try { scrollEdgeForFocus(root); } catch {} }, 250);
}

/**
 * Linear fallback for D-pad navigation inside a container. Steam's own
 * navigation runs first; if focus did not move (e.g. pressing down with no
 * button below), down/right go to the next `.ez13-nav` element in DOM order,
 * and up/left to the previous one. At most one move every NAV_REPEAT_MS.
 * With no item further in that direction, the popup body scrolls to its
 * top/bottom edge instead, so the hidden text there can still be reached.
 */
function linearNavFallback(root: HTMLElement | null, evt: GamepadEvent): void {
  const btn = evt?.detail?.button;
  const forward = btn === DIR_DOWN || btn === DIR_RIGHT;
  const backward = btn === DIR_UP || btn === DIR_LEFT;
  if (!root || (!forward && !backward)) return;
  const t0 = Date.now();
  if (t0 - lastNavFocusAt < NAV_REPEAT_MS) return; // too soon after the last move
  const doc = root.ownerDocument;
  const before = doc.activeElement as HTMLElement | null;
  setTimeout(() => {
    try {
      if (doc.activeElement !== before || lastNavFocusAt >= t0) return; // Steam already moved focus
      const items = navItems(root);
      const idx = before ? items.findIndex(el => el === before || el.contains(before)) : -1;
      if (idx === -1) return;
      const next = items[idx + (forward ? 1 : -1)];
      if (next) next.focus();
      else scrollPopupEdge(root, backward);
    } catch {}
  }, 50);
}

// --- Popup ---

const accent = "rgba(255, 155, 0, 1)";
const accentFaint = "rgba(255, 155, 0, 0.15)";
const blueAccent = "rgb(0, 155, 255)";
const blueFaint = "rgba(0, 0, 55, 0.15)";
const blueBorder = "rgba(0, 255, 255, 0.45)";
const redAccent = "rgb(244, 67, 54)";
const redFaint = "rgba(55, 0, 0, 0.25)";
const redBorder = "rgba(255, 110, 100, 0.5)";

/** Install/uninstall buttons: grey with white text like Steam's unselected
 *  Play button; their colour (and black text) only when focused. */
const actionBtnStyle: React.CSSProperties = {
  background: "#3d4450",
  border: "none",
  borderRadius: "2px",
  color: "#fff",
  padding: "8px 16px",
  fontSize: "0.9em",
  fontWeight: "bold",
  width: "100%",
};

const actionBtnCss = `
  .ez13-install-btn:focus, .ez13-install-btn.gpfocus { background: ${blueAccent} !important; color: #000 !important; box-shadow: rgba(0, 155, 255, 0.55) 0px 2px 12px !important; }
  .ez13-uninstall-btn:focus, .ez13-uninstall-btn.gpfocus { background: ${redAccent} !important; color: #000 !important; box-shadow: rgba(255, 120, 120, 0.55) 0px 2px 12px !important; }
`;

/** Installer and uninstall boxes: always half the popup wide (two per row) */
const optionBoxStyle: React.CSSProperties = {
  flex: "0 0 calc(50% - 8px)",
  width: "calc(50% - 8px)",
  minWidth: 0,
  boxSizing: "border-box",
  display: "flex",
  flexDirection: "column",
  gap: "8px",
  padding: "14px 16px",
  borderRadius: "4px",
};

type InstallPhase = 'idle' | 'downloading' | 'checksum' | 'running' | 'done';

interface InstallResult {
  success: boolean;
  postInstallInstructions?: string;
  errorMsg?: string;
}

function resultTitle(success: boolean, uninstall: boolean): string {
  if (uninstall) return success ? "Desinstalazioa behar bezala burutu da!" : "Huts egin du desinstalazioak!";
  return success ? "Instalazioa behar bezala burutu da!" : "Huts egin du instalazioak!";
}

// Installer output, in arrival order: stderr lines dimmed in amber, so the
// script's own messages (stdout) stand out
const STDOUT_COLOR = "rgba(255,255,255,0.85)";
const STDERR_COLOR = "rgba(255,183,77,0.55)";
function OutputText({ lines }: { lines: OutputLine[] }) {
  // Consecutive lines from the same stream go in one span
  const groups: OutputLine[] = [];
  for (const [stream, text] of lines) {
    const last = groups[groups.length - 1];
    if (last && last[0] === stream) last[1] += text;
    else groups.push([stream, text]);
  }
  return <>{groups.map(([stream, text], i) => (
    <span key={i} style={stream === 'e' ? { color: STDERR_COLOR } : undefined}>{text}</span>
  ))}</>;
}

function LoadingBar({ label }: { label: string }) {
  return (
    <div style={{ marginBottom: "8px" }}>
      <style>{`
        @keyframes ezdeck-bar {
          0%   { left: -50%; width: 50%; }
          100% { left: 110%; width: 50%; }
        }
      `}</style>
      <p style={{ margin: "0 0 8px", color: accent, fontSize: "0.85em" }}>{label}</p>
      <div style={{
        height: "3px",
        background: "rgba(255, 155, 0, 0.2)",
        borderRadius: "2px",
        overflow: "hidden",
        position: "relative",
      }}>
        <div style={{
          position: "absolute",
          height: "100%",
          background: accent,
          borderRadius: "2px",
          animation: "ezdeck-bar 1.2s ease-in-out infinite",
        }} />
      </div>
    </div>
  );
}

/** Rejects with `[label] ...` if `p` doesn't settle within `ms`. */
function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`[${label}] Ez du erantzun ${Math.round(ms / 1000)} segundotan`)), ms);
    p.then(v => { clearTimeout(t); resolve(v); }, e => { clearTimeout(t); reject(e); });
  });
}

/** Tell the API one of the game's installers was downloaded (it counts
 *  downloads per game). Best effort: never waited for, errors ignored.
 *  Sent as a form, not JSON, so the browser needs no CORS preflight. */
function reportDownload(gameId: string): void {
  // Only the hub's games are counted, not the extra list's
  if (!gameId || extraGames.some(g => g.id === gameId)) return;
  fetch(`${API_BASE}/stats/download`, {
    method: "POST",
    body: new URLSearchParams({ hub: "hub-ofiziala", id: gameId }),
  }).catch(() => {});
}

/** "patch" installer: apply the downloaded IPS/BPS to the EmuDeck game's ROM.
 *  Our backend places it next to the ROM, named after it, when RetroArch
 *  applies it at launch (soft patching), or else patches the ROM keeping the
 *  original (also inside a .zip/.7z). */
async function installRomPatch(steamId: string, gameId: string, installer: Installer | Uninstaller, patchPath: string): Promise<void> {
  await loadEmudeck(0); // the ROM as it is now
  if (checkCancelled(steamId)) return;
  const ed = emudeckMatchFor(steamId);
  if (!ed) {
    setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[BIDEA] Ez da jokoaren ROMa aurkitu. Adabakiak EmuDeck-eko ROMetan bakarrik instala daitezke.` } });
    return;
  }
  setInstallProgress(steamId, { phase: 'running', liveOutput: [] });
  const prev = loadRomInstalls()[steamId];
  type PatchResult = { ok: boolean; method?: 'soft' | 'hard'; patchFile?: string; crc32?: string; log?: string; error?: string; undone?: boolean };
  let res: PatchResult;
  try {
    res = await withTimeout(
      call<[string, string, boolean, string, string], PatchResult>("install_rom_patch", ed.rom.romPath, patchPath, ed.rom.softpatch,
        prev?.method === 'soft' ? prev.patchFile : '', installer.byteOrder ?? ''),
      600000, "ADABAKIA backend (main.py)");
  } finally {
    loadEmudeck(0); // its change rematches the games (onEmudeckData)
  }
  // Too late to cancel: the ROM is already changed, record what happened
  if (cancelFlags.get(steamId)) cancelFlags.delete(steamId);
  const log: OutputLine[] = res?.log ? [['o', res.log]] : [];
  if (!res?.ok) {
    if (res?.undone) {
      // The previous translation was removed before the new one failed
      forgetRomInstall(steamId);
      uninstallTranslation(steamId);
    }
    setInstallProgress(steamId, { phase: 'done', liveOutput: log, result: { success: false,
      errorMsg: `[ADABAKIA] ${res?.error || 'Errore ezezaguna'}${res?.undone ? '\nAurreko itzulpena kendu da.' : ''}\nROMa: ${ed.rom.romPath}` } });
    return;
  }
  saveRomInstall(steamId, { gameId, romPath: ed.rom.romPath, method: res.method === 'hard' ? 'hard' : 'soft',
    patchFile: res.patchFile ?? '', crc32: res.crc32 ?? '', at: Date.now() });
  markTranslationInstalled(steamId);
  setInstallProgress(steamId, { phase: 'done', liveOutput: log, result: { success: true, postInstallInstructions: installer.postInstallInstructions } });
}

type DownloadResult = { ok: true; path: string; sha256: string } | { ok: false; error: string };

/** Download an installer, showing the progress. Gives up if no data arrives
 *  for `stallSeconds`. Null if the user cancelled the install. */
async function downloadInstaller(steamId: string, url: string, filename: string, stallSeconds: number): Promise<DownloadResult | null> {
  setInstallProgress(steamId, { phase: 'downloading' });
  const cacheBustedUrl = `${url}${url.includes('?') ? '&' : '?'}_t=${Date.now()}`;
  // The backend downloads straight to disk (large .exe files can't go through the frontend)
  const start = await withTimeout(
    call<[string, string], { ok: boolean; job_id?: string; error?: string }>("start_download", cacheBustedUrl, filename),
    30000, "DESKARGA backend (main.py)");
  if (checkCancelled(steamId)) { if (start.job_id) call<[string], { ok: boolean }>("cancel_job", start.job_id).catch(() => {}); return null; }
  if (!start.ok) return { ok: false, error: start.error ?? "Errore ezezaguna" };
  const jobId = start.job_id!;
  setInstallProgress(steamId, { phase: 'downloading', jobId });

  type DlStatus = { ok: boolean; done?: boolean; success?: boolean; bytes?: number; total?: number | null; path?: string; sha256?: string; error?: string };
  let lastBytes = 0, lastChange = Date.now();
  while (true) {
    await new Promise<void>(r => setTimeout(r, 500));
    if (checkCancelled(steamId)) return null; // cancelInstall already cancelled the job
    const dl = await withTimeout(call<[string], DlStatus>("get_download_status", jobId), 30000, "DESKARGA backend (main.py)");
    if (checkCancelled(steamId)) return null;
    if (!dl.ok || dl.done) {
      return dl.ok && dl.success ? { ok: true, path: dl.path!, sha256: dl.sha256 ?? '' } : { ok: false, error: dl.error ?? "Errore ezezaguna" };
    }
    const bytes = dl.bytes ?? 0;
    if (bytes !== lastBytes) { lastBytes = bytes; lastChange = Date.now(); }
    else if (Date.now() - lastChange > stallSeconds * 1000) {
      call<[string], { ok: boolean }>("cancel_job", jobId).catch(() => {});
      return { ok: false, error: `Deskarga geldituta dago ${stallSeconds} segundoz` };
    }
    setInstallProgress(steamId, { phase: 'downloading', jobId, downloaded: { bytes, total: dl.total ?? null } });
  }
}

/** Download and run one of the game's installers, or (`uninstall`) its uninstaller. */
async function startInstaller(installer: Installer | Uninstaller, steamId: string, gameId: string, uninstall = false): Promise<void> {
  const current = installProgress.get(steamId);
  if (current && current.phase !== 'done') return; // already in progress
  if (uninstall) uninstallRuns.add(steamId);
  else uninstallRuns.delete(steamId);
  // For the messages
  const program = uninstall ? "desinstalatzailea" : "instalatzailea";
  const Program = uninstall ? "Desinstalatzailea" : "Instalatzailea";

  let launch: SteamLaunch | null = null;
  let isProton = false;
  setInstallProgress(steamId, { phase: 'downloading' });
  try {
    const altUrl = installer.altUrl?.trim();
    const urls = altUrl ? [installer.url, altUrl] : [installer.url];
    // The main URL's name for the alternative too: the command uses it
    const filename = (installer.url.split("?")[0].split("/").pop() || "installer.sh");
    const expected = (installer.checksum ?? '').trim().toLowerCase();
    let localPath: string;

    // Download (again, if the user asks to retry after a checksum mismatch)
    while (true) {
      let dl: DownloadResult | null = null;
      const errors: string[] = [];
      for (const [i, url] of urls.entries()) {
        // Don't wait long for a server that doesn't answer if there is another one to try
        dl = await downloadInstaller(steamId, url, filename, i < urls.length - 1 ? 30 : 120);
        if (!dl) return; // cancelled
        if (dl.ok) break;
        errors.push(`[DESKARGA] ${dl.error}\nURL: ${url}`);
      }
      if (!dl?.ok) {
        setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: errors.join('\n\n') } });
        return;
      }
      localPath = dl.path;

      // No checksum in the API (old entry): nothing to verify
      const actual = dl.sha256.toLowerCase();
      if (!expected || actual === expected) break;

      setInstallProgress(steamId, { phase: 'checksum', checksum: { expected, actual } });
      const decision = await waitForChecksumDecision(steamId);
      if (checkCancelled(steamId)) return;
      if (decision === 'continue') break;
      if (decision === 'cancel') { setInstallProgress(steamId, null); return; }
      // 'retry': loop and download again
    }
    if (!uninstall) reportDownload(gameId);

    if (installer.type === 'patch') {
      await installRomPatch(steamId, gameId, installer, localPath);
      return;
    }

    const cwd = localPath.substring(0, localPath.lastIndexOf('/'));
    const kind = installer.type === 'app' ? 'app' : 'shell';
    let command: string;
    // EmuDeck game: the ROM file the translation patches (its new hashes are saved after the install)
    let patchedRomPath: string | null = null;

    if (kind === 'shell') {
      let gamePath: string | null = null;
      let romPath: string | null = null;
      // Store key the game was bought in, as storeIds names it (for $(store))
      let store: string | null = null;
      let gameRef = `steamId: ${steamId}`;
      if (isShortcutAppId(steamId) && shortcutFeature(steamId) === "emudeck") {
        // EmuDeck game: the ROM file its shortcut launches (read it fresh)
        await loadEmudeck(0);
        const ed = emudeckMatchFor(steamId);
        romPath = ed?.rom.romPath ?? null;
        if (ed) gameRef = `${SYSTEM_LABELS[ed.rom.system] ?? ed.rom.system} ROMa, EmuDeck`;
        if (ed?.rom.archive && installer.command.includes('$(rompath)')) {
          setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[BIDEA] ROMa ${ed.rom.archive} fitxategi baten barruan dago (${romPath}). Script-ek ezin dute aldatu: erabili adabaki motako instalatzailea.` } });
          return;
        }
      } else if (isShortcutAppId(steamId)) {
        // Unifideck or Heroic game: it knows the install folder (read it fresh)
        await loadStoreIntegrations(0);
        const match = storeMatchFor(steamId);
        gamePath = match?.sg.installPath ?? null;
        store = match?.sg.store ?? null;
        // GOG's Linux builds have the game's files in a "game" subfolder
        if (gamePath && store) gamePath = await call<[string, string], string>("get_store_game_dir", store, gamePath);
        if (match) gameRef = `${STORE_LABELS[match.sg.store] ?? match.sg.store}: ${match.sg.storeGameId}, ${match.integration.name}`;
      } else {
        gamePath = await call<[string], string | null>("get_game_install_path", steamId);
        store = 'steam';
      }
      if (checkCancelled(steamId)) return;
      if (installer.command.includes('$(gamedir)') && !gamePath) {
        setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: romPath
          ? `[BIDEA] ${Program}k $(gamedir) erabiltzen du, baina emulatutako jokoetan $(rompath) erabili behar da (ROM fitxategia).`
          : `[BIDEA] Jokoaren karpeta ez da aurkitu (${gameRef})` } });
        return;
      }
      if (installer.command.includes('$(rompath)') && !romPath) {
        setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[BIDEA] ROM fitxategia ez da aurkitu (${gameRef}). $(rompath) emulatutako jokoetan bakarrik erabil daiteke.` } });
        return;
      }
      if (installer.command.includes('$(store)') && !store) {
        setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[BIDEA] Ez da jakin zein dendatakoa den jokoa (${gameRef}). $(store) Steam-eko, Unifideck-eko eta Heroic-eko jokoetan bakarrik erabil daiteke.` } });
        return;
      }
      const shellEscape = (p: string) => p.replace(/([^a-zA-Z0-9_./-])/g, '\\$1');
      command = installer.command
        .replace(/\$\(store\)/g, shellEscape(store ?? ''))
        .replace(/\$\(gamedir\)/g, shellEscape(gamePath ?? ''))
        .replace(/\$\(rompath\)/g, shellEscape(romPath ?? ''));
      patchedRomPath = romPath;
    } else {
      // "app": the command field is ignored, the downloaded file itself is run
      command = `'${localPath.replace(/'/g, `'\\''`)}'`; // shell-quoted, for start_command
      isProton = /\.exe$/i.test(filename);
    }

    setInstallProgress(steamId, { phase: 'running', liveOutput: [] });

    // GUI installers go through Steam so gamescope shows their window in Gaming Mode
    const viaSteam = kind === 'app' && canLaunchViaSteam();
    let jobId: string;

    if (isProton && !viaSteam) {
      setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[PROTON] Windows-eko ${program}k (.exe) Steam bidez bakarrik exekuta daitezke, eta Steam-en APIa ez dago eskuragarri.` } });
      return;
    }

    if (viaSteam) {
      const prep = await call<[string, string, boolean], { ok: boolean; job_id?: string; script?: string; start_dir?: string; error?: string }>("prepare_app", localPath, cwd, isProton);
      if (checkCancelled(steamId)) { if (prep.job_id) call<[string], { ok: boolean }>("cleanup_job", prep.job_id).catch(() => {}); return; }
      if (!prep.ok) {
        setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[EXEKUZIOA] ${prep.error}\nFitxategia: ${localPath}\nKarpeta: ${cwd}` } });
        return;
      }
      jobId = prep.job_id!;
      setInstallProgress(steamId, { phase: 'running', liveOutput: [], jobId });
      try {
        launch = isProton
          // Steam runs the .exe through Proton; our wrapper wraps Steam's command line
          ? await launchViaSteam(`Ez Deck 13 ${program}`, localPath, prep.start_dir!, { proton: true, launchOptions: `"${prep.script!}" %command%` })
          : await launchViaSteam(`Ez Deck 13 ${program}`, prep.script!, prep.start_dir!);
        steamLaunches.set(steamId, launch);
        // The installer window takes over: get the popup out of its way.
        // The result is reported by toast when the installer exits.
        closeInstallPopup();
      } catch (e) {
        call<[string], { ok: boolean }>("cleanup_job", jobId).catch(() => {});
        setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[STEAM] Ezin izan da ${program} Steam bidez abiarazi: ${e}` } });
        return;
      }
      if (checkCancelled(steamId)) return; // cancelInstall already ended the launch
    } else {
      const startResult = await call<[string, string, string], { ok: boolean; job_id?: string; error?: string }>("start_command", command, cwd, kind);
      if (checkCancelled(steamId)) return;
      if (!startResult.ok) {
        setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[EXEKUZIOA] ${startResult.error}\nKomandoa: ${command}\nKarpeta: ${cwd}` } });
        return;
      }
      jobId = startResult.job_id!;
    }

    const startedAt = Date.now();
    let stoppedPolls = 0;
    // Poll until the job finishes
    while (true) {
      await new Promise<void>(r => setTimeout(r, 1000));
      if (checkCancelled(steamId)) { call<[string], { ok: boolean }>("cancel_job", jobId).catch(() => {}); break; }
      const status = await call<[string], { ok: boolean; done: boolean; started?: boolean; returncode?: number | null; output?: OutputLine[]; error?: string }>("get_job_status", jobId);
      if (checkCancelled(steamId)) { call<[string], { ok: boolean }>("cancel_job", jobId).catch(() => {}); break; }
      if (!status.ok) {
        setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[EXEKUZIOA] ${status.error}` } });
        break;
      }
      const MAX_OUTPUT_LINES = 2000;
      const output = status.output ?? [];
      const liveOutput: OutputLine[] = output.length > MAX_OUTPUT_LINES
        ? [['o', '(...)\n'], ...output.slice(-MAX_OUTPUT_LINES)]
        : output;
      if (launch && !status.done) {
        // Steam never ran the wrapper script
        // (Proton may first need to be downloaded / set up by Steam: allow longer)
        const startLimit = isProton ? 180000 : 30000;
        if (!status.started && Date.now() - startedAt > startLimit) {
          call<[string], { ok: boolean }>("cancel_job", jobId).catch(() => {});
          setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[STEAM] Steam-ek ez du ${program} abiarazi ${startLimit / 1000} segundotan.` } });
          break;
        }
        // Steam says it stopped, but no exit code was written (killed / crashed)
        if (launch.stopped && ++stoppedPolls >= 3) {
          call<[string], { ok: boolean }>("cancel_job", jobId).catch(() => {});
          setInstallProgress(steamId, { phase: 'done', liveOutput, result: { success: false, errorMsg: `[EXEKUZIOA] ${Program} itxi egin da emaitzarik eman gabe.` } });
          break;
        }
      }
      if (!status.done) {
        setInstallProgress(steamId, { phase: 'running', liveOutput, jobId });
        continue;
      }
      // Job finished
      call<[string], { ok: boolean }>("cleanup_job", jobId).catch(() => {});
      const returnCode = status.returncode ?? -1;
      if (returnCode === 0) {
        if (uninstall) markTranslationUninstalled(steamId);
        else markTranslationInstalled(steamId);
        if (patchedRomPath) {
          // The script may have changed the ROM's CRC32: remember the new
          // ones, or the game would no longer be recognised
          await loadEmudeck(0);
          const rom = getEmudeckRoms().get(steamId);
          if (rom && rom.romPath === patchedRomPath) {
            saveRomInstall(steamId, { gameId, romPath: rom.romPath, method: 'script', patchFile: '', crc32: rom.crc32, at: Date.now() });
            attempt("emudeck", "onData", undefined, onEmudeckData);
          }
        }
      }
      setInstallProgress(steamId, {
        phase: 'done',
        liveOutput,
        result: {
          success: returnCode === 0,
          postInstallInstructions: installer.postInstallInstructions,
          errorMsg: returnCode !== 0 ? `[EXEKUZIOA] Komandoak ${returnCode} itzuli du.\nKomandoa: ${command}` : undefined,
        },
      });
      break;
    }
  } catch (e) {
    setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[EZEZAGUNA] ${e}` } });
  } finally {
    if (launch) {
      // Remove the temporary shortcut (after Steam sees the app stop)
      if (steamLaunches.get(steamId) === launch) steamLaunches.delete(steamId);
      const ended = endSteamLaunch(launch).catch(() => {});
      if (isProton) {
        // Drop the Proton prefix Steam created for the temporary shortcut
        const appId = launch.appId;
        ended.then(() => call<[number], { ok: boolean }>("remove_compat_prefix", appId)).catch(() => {});
      }
      // The user was inside the installer, not looking at the popup: report by toast
      const res = installProgress.get(steamId)?.result;
      if (res) {
        try {
          toaster.toast({
            title: resultTitle(res.success, uninstall),
            body: localizedForApp(steamId)?.title ?? "",
            duration: 7000,
          });
        } catch {}
      }
      // The toast is the result: don't show a stale result in the popup next time
      setInstallProgress(steamId, null);
    }
  }
}

const smallBtnStyle: React.CSSProperties = {
  width: "auto",
  minWidth: "unset",
  background: "none",
  border: "1px solid rgba(255,255,255,0.25)",
  borderRadius: "4px",
  color: "rgba(255,255,255,0.6)",
  padding: "3px 12px",
  fontSize: "0.85em",
  lineHeight: "1.6",
};

function InstallPopup({ game, steamId, onClose }: {
  game: LocalizedGame;
  steamId: string;
  onClose: () => void;
}) {
  const getPhase = (): InstallPhase => installProgress.get(steamId)?.phase ?? 'idle';
  const [phase, setPhase] = useState<InstallPhase>(getPhase);
  const [result, setResult] = useState<InstallResult | null>(() => installProgress.get(steamId)?.result ?? null);
  const [liveOutput, setLiveOutput] = useState<OutputLine[]>(() => installProgress.get(steamId)?.liveOutput ?? []);
  const [showSlowMsg, setShowSlowMsg] = useState<boolean>(() => {
    const p = installProgress.get(steamId)?.phase;
    return p === 'downloading' || p === 'running';
  });
  const [showDetails, setShowDetails] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [checksumInfo, setChecksumInfo] = useState<{ expected: string; actual: string } | null>(() => installProgress.get(steamId)?.checksum ?? null);
  const [downloaded, setDownloaded] = useState<{ bytes: number; total: number | null } | undefined>(() => installProgress.get(steamId)?.downloaded);
  const outputRef = useRef<HTMLPreElement>(null);
  const navRootRef = useRef<HTMLDivElement>(null);
  const [registryEntry, setRegistryEntry] = useState<RegistryEntry | undefined>(() => loadRegistry().get(steamId));
  const installed = isGameInstalled(steamId);
  // What is running (or has just finished) is the uninstaller
  const uninstalling = uninstallRuns.has(steamId);
  // Uninstalling: EmuDeck game, our backend undoes its patch; game with an
  // uninstaller, it is run; else Steam game, Steam restores its files. Unifideck
  // or Heroic game without an uninstaller: no uninstall option.
  const nonSteam = isShortcutAppId(steamId);
  const edMatch = nonSteam ? emudeckMatchFor(steamId) : undefined;
  const [platform, setPlatform] = useState<string | null>(hostPlatform);
  useEffect(() => { loadHostPlatform().then(setPlatform); }, []);
  // Patches are for EmuDeck games only (and their platforms don't matter)
  const installers = game.installers.filter(i => i.type === 'patch'
    ? !!edMatch
    : installerFits(i, platform) && !(edMatch && i.type === 'app'));
  // One that can't run on this device is as good as none
  const uninstaller = !edMatch && game.uninstaller?.url && game.uninstaller.type !== 'patch' && installerFits(game.uninstaller, platform)
    ? game.uninstaller : undefined;
  const canUninstall = edMatch
    ? guard("emudeck", "canUninstall", false, () => canUninstallRom(loadRomInstalls()[steamId], edMatch.rom))
    : (!nonSteam || !!uninstaller) && (registryEntry?.state === 'installed' || registryEntry?.state === 'updateAvailable');

  // Sync with module-level install progress
  useEffect(() => {
    return subscribeInstall(steamId, () => {
      const progress = installProgress.get(steamId);
      setPhase(progress?.phase ?? 'idle');
      setResult(progress?.result ?? null);
      setLiveOutput(progress?.liveOutput ?? []);
      setChecksumInfo(progress?.checksum ?? null);
      setDownloaded(progress?.downloaded);
      if (!progress) setCancelling(false);
    });
  }, [steamId]);

  // Clear done state on unmount so next open starts fresh
  useEffect(() => {
    return () => {
      if (installProgress.get(steamId)?.phase === 'done') {
        setInstallProgress(steamId, null);
      }
    };
  }, [steamId]);

  // Sync registry changes (e.g. install success updates state)
  useEffect(() => {
    const refresh = () => setRegistryEntry(loadRegistry().get(steamId));
    registryUpdateListeners.add(refresh);
    return () => { registryUpdateListeners.delete(refresh); };
  }, [steamId]);

  useEffect(() => {
    if (phase === 'downloading' || phase === 'running') {
      const t = setTimeout(() => setShowSlowMsg(true), 5000);
      return () => clearTimeout(t);
    } else {
      setShowSlowMsg(false);
      return;
    }
  }, [phase]);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [liveOutput]);

  // On a checksum mismatch, focus "try again" so the gamepad lands on the prompt
  const retryBtnRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (phase !== 'checksum') return;
    const r = requestAnimationFrame(() => { try { retryBtnRef.current?.focus(); } catch {} });
    return () => cancelAnimationFrame(r);
  }, [phase]);

  // Uninstall: inline confirmation, focused when shown
  const [confirmUninstall, setConfirmUninstall] = useState(false);
  const uninstallConfirmRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!confirmUninstall) return;
    const r = requestAnimationFrame(() => { try { uninstallConfirmRef.current?.focus(); } catch {} });
    return () => cancelAnimationFrame(r);
  }, [confirmUninstall]);

  // When the install finishes (success or failure), focus the close button
  const closeBtnRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (phase !== 'done') return;
    const r = requestAnimationFrame(() => { try { closeBtnRef.current?.focus(); } catch {} });
    return () => cancelAnimationFrame(r);
  }, [phase]);

  return (
    <Focusable
      ref={navRootRef}
      onGamepadDirection={(evt: GamepadEvent) => linearNavFallback(navRootRef.current, evt)}
      onFocusCapture={() => { markNavFocus(); scheduleEdgeScroll(navRootRef.current); }}
      style={{
        display: "flex",
        flexDirection: "column",
        maxHeight: "65vh",
        color: "rgba(255, 255, 255, 0.9)",
        fontSize: "0.9em",
        lineHeight: "1.6",
      }}
    >
        <style>{`.ez13-small-btn:focus { background: rgba(255,255,255,0.15) !important; color: #fff !important; border-color: rgba(255,255,255,0.6) !important; }`}</style>
        {/* Header (B / the modal's close icon close it) */}
        <div style={{ padding: "0 0 14px", flexShrink: 0, display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "16px" }}>
          <h3 style={{ color: accent, margin: 0, fontSize: "1.2em" }}>
            {game.title}
          </h3>
          {game.author && (
            <span style={{ flexShrink: 0, fontSize: "0.85em", opacity: 0.7, textAlign: "right" }}>
              Itzulpena: <strong>{game.author}</strong>
            </span>
          )}
        </div>

        {/* Scrollable body */}
        <div className="ez13-scroll" style={{ overflowY: "auto", padding: "0 0 4px" }}>

          {/* Case 1: not installed */}
          {!installed && (
            <p style={{ margin: 0 }}>
              Jokoa euskaraz jartzeko, <strong>lehenengo instalatu</strong> egin beharko duzu. Instala ezazu, eta sakatu berriro botoia.
            </p>
          )}

          {/* Case 2: official */}
          {installed && game.official && (
            <p style={{ margin: 0 }}>
              Jokoaren euskarazko <strong>itzulpena ofizialki gehituta</strong> dago, ez daukazu beste ezer instalatu beharrik euskaraz erabiltzeko! Hizkuntza aldatzeko aukera izango duzu jokoaren ezarpenetan.
            </p>
          )}

          {/* Case 3: no installers, not official */}
          {installed && !game.official && game.installers.length === 0 && (
            <>
              <p style={{ margin: "0 0 12px" }}>
                Joko honek ez dauka automatikoki instalatzeko aukerarik. Hauek dira itzultzaileak emandako <strong>argibideak</strong>, zeure kabuz instala dezazun:
              </p>
              <p style={{ margin: 0, opacity: 0.8 }}>{game.instructions}</p>
            </>
          )}

          {/* Case 3b: installers exist, but none runs on this device */}
          {installed && !game.official && game.installers.length > 0 && installers.length === 0 && (
            <>
              <p style={{ margin: "0 0 12px" }}>
                Itzulpen honen instalatzaileak ez dira gailu honetan ({platform}) ibiltzen.
                {game.instructions && <> Hauek dira itzultzaileak emandako <strong>argibideak</strong>, zeure kabuz instala dezazun:</>}
              </p>
              {game.instructions && <p style={{ margin: 0, opacity: 0.8 }}>{game.instructions}</p>}
            </>
          )}

          {/* Case 4: has installers */}
          {installed && !game.official && installers.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column" }}>

              {/* Already installed notice */}
              {registryEntry?.state === 'installed' && phase === 'idle' && (
                <div style={{
                  marginBottom: "16px",
                  padding: "0",
                }}>
                  <p style={{ margin: "0 0 8px", fontWeight: "bold" }}>
                    Dagoeneko instalatu duzu itzulpena
                  </p>
                  <p style={{ margin: "0 0 8px", opacity: 0.85, fontSize: "0.9em" }}>
                    {nonSteam && !uninstaller ? (
                      <>Jokoa edo itzulpena ez badabiltza behar bezala, <strong>itzulpena berrinstala dezakezu</strong> behean dituzun aukerekin. Halere arazoa konpontzen ez bada, jarri gurekin harremanetan lagun zaitzagun.</>
                    ) : (
                      <>Jokoa edo itzulpena ez badabiltza behar bezala, <strong>itzulpena desinstala dezakezu</strong> hasierako egoerara itzultzeko. Edo bestela, <strong>itzulpena berrinstala dezakezu</strong> behean dituzun aukerekin. Halere arazoa konpontzen ez bada, jarri gurekin harremanetan lagun zaitzagun.</>
                    )}
                  </p>
                </div>
              )}

              {/* Update available notice */}
              {registryEntry?.state === 'updateAvailable' && phase === 'idle' && (
                <div style={{
                  marginBottom: "16px",
                  padding: "0",
                }}>
                  <p style={{ margin: "0 0 8px", fontWeight: "bold" }}>
                    Itzulpenaren eguneratze bat eskuragarri dago.
                  </p>
                  <p style={{ margin: "0 0 8px", opacity: 0.85, fontSize: "0.9em" }}>
                    Eguneratze hau instalatzea gomendatzen dizugu. Baliteke jokoaren bertsio bat argitaratu delako beharrezkoa izatea, edo itzulpenak zituen akatsak zuzentzea.
                  </p>
                </div>
              )}

              {/* Installing: loading bars */}
              {(phase === 'downloading' || phase === 'running') && (
                <>
                  <LoadingBar label={phase === 'downloading' ? formatDownload(downloaded) : uninstalling ? "Desinstalatzen..." : "Instalatzen..."} />
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginTop: "8px", gap: "12px" }}>
                    <div style={{ flex: 1 }}>
                      {showSlowMsg && (
                        <>
                          <p style={{ margin: "0 0 2px", fontSize: "0.8em", opacity: 0.6 }}>
                            Honek bere denbora beharko du...
                          </p>
                          {phase === 'running' && (
                            <DialogButton
                              className="ez13-nav ez13-small-btn"
                              onClick={() => setShowDetails(d => !d)}
                              style={{ ...smallBtnStyle, color: accent, fontSize: "0.8em", padding: "0 8px" }}
                            >
                              {showDetails ? "Ezkutatu xehetasunak" : "Erakutsi xehetasunak"}
                            </DialogButton>
                          )}
                        </>
                      )}
                    </div>
                    <DialogButton
                      className="ez13-nav ez13-small-btn"
                      preferredFocus
                      onClick={() => { setCancelling(true); cancelInstall(steamId); }}
                      disabled={cancelling}
                      style={{
                        ...smallBtnStyle,
                        flexShrink: 0,
                        color: cancelling ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.6)",
                      }}
                    >
                      {cancelling ? "Uzten..." : "Utzi"}
                    </DialogButton>
                  </div>
                  {showDetails && phase === 'running' && (
                    <pre ref={outputRef} style={{
                      margin: "6px 0 0",
                      padding: "8px 10px",
                      background: "rgba(255,255,255,0.05)",
                      borderRadius: "4px",
                      fontSize: "0.72em",
                      color: STDOUT_COLOR,
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-all",
                      maxHeight: "180px",
                      overflowY: "auto",
                    }}>
                      {liveOutput.length ? <OutputText lines={liveOutput} /> : "Ez dago irteerarik oraindik..."}
                    </pre>
                  )}
                </>
              )}

              {/* Checksum mismatch: ask the user */}
              {phase === 'checksum' && (
                <>
                  <p style={{ margin: "0 0 10px", fontSize: "1em", fontWeight: "bold", color: "#ff9800" }}>
                    Deskargatutako fitxategia ez dator bat espero zenarekin
                  </p>
                  <p style={{ margin: "0 0 10px", opacity: 0.85, fontSize: "0.9em" }}>
                    Baliteke deskarga hondatuta egotea, edo fitxategia zerbitzarian aldatu izana. Berriro saia zaitezke, edo {uninstalling ? "desinstalazioarekin" : "instalazioarekin"} jarraitu hala ere (zure ardurapean).
                  </p>
                  {checksumInfo && (
                    <pre style={{
                      margin: "0 0 12px",
                      padding: "8px 10px",
                      background: "rgba(255,255,255,0.05)",
                      borderRadius: "4px",
                      fontSize: "0.72em",
                      color: "rgba(255,255,255,0.7)",
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-all",
                    }}>
                      {`Espero zena: ${checksumInfo.expected}\nJasotakoa:   ${checksumInfo.actual}`}
                    </pre>
                  )}
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", flexWrap: "wrap" }}>
                    {([
                      { label: "Saiatu berriro", onClick: () => answerChecksum(steamId, 'retry'), ref: retryBtnRef },
                      { label: "Jarraitu hala ere", onClick: () => answerChecksum(steamId, 'continue') },
                      { label: "Utzi", onClick: () => { setCancelling(true); cancelInstall(steamId); } },
                    ] as { label: string; onClick: () => void; ref?: React.RefObject<HTMLDivElement> }[]).map(b => (
                      <DialogButton
                        key={b.label}
                        ref={b.ref}
                        className="ez13-nav ez13-small-btn"
                        preferredFocus={!!b.ref}
                        onClick={b.onClick}
                        style={{ ...smallBtnStyle, color: "rgba(255,255,255,0.75)" }}
                      >
                        {b.label}
                      </DialogButton>
                    ))}
                  </div>
                </>
              )}

              {/* Done: result */}
              {phase === 'done' && result && (
                <>
                  <p style={{
                    margin: "0 0 10px",
                    fontSize: "1em",
                    fontWeight: "bold",
                    color: result.success ? "#4caf50" : "#f44336",
                  }}>
                    {resultTitle(result.success, uninstalling)}
                  </p>
                  <p style={{ margin: 0, opacity: 0.8, fontSize: "0.9em" }}>
                    {result.success
                      ? (result.postInstallInstructions || (uninstalling
                          ? "Itzulpena kendu da, eta jokoa ez dago jada euskaraz."
                          : "Orain jokoa euskaraz erabili ahalko duzu."))
                      : "Saiatu berriro, edo jarri gurekin harremanetan, arazoa konpontzen lagundu ahal izateko."}
                  </p>
                  {result.errorMsg && (
                    <pre style={{
                      margin: "12px 0 0",
                      padding: "8px 10px",
                      background: "rgba(255,255,255,0.05)",
                      borderRadius: "4px",
                      fontSize: "0.75em",
                      color: "#f44336",
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-all",
                    }}>
                      {result.errorMsg}
                    </pre>
                  )}
                  {!result.success && liveOutput.length > 0 && (
                    <pre style={{
                      margin: "8px 0 0",
                      padding: "8px 10px",
                      background: "rgba(255,255,255,0.05)",
                      borderRadius: "4px",
                      fontSize: "0.72em",
                      color: STDOUT_COLOR,
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-all",
                    }}>
                      <OutputText lines={liveOutput} />
                    </pre>
                  )}
                  <div style={{ marginTop: "12px", display: "flex", justifyContent: "flex-end" }}>
                    <DialogButton
                      ref={closeBtnRef}
                      className="ez13-nav ez13-small-btn"
                      preferredFocus
                      onClick={onClose}
                      style={smallBtnStyle}
                    >
                      Itxi
                    </DialogButton>
                  </div>
                </>
              )}

              {/* Idle: installer buttons */}
              {phase === 'idle' && (
                <>
                  {registryEntry?.state !== 'installed' && registryEntry?.state !== 'updateAvailable' && (
                    <>
                      <p style={{ margin: "0 0 10px" }}>
                        Instalatu itzulpena jokoa euskaraz erabili ahal izateko.
                      </p>
                      <p style={{ margin: "0 0 16px", opacity: 0.8, fontSize: "0.9em" }}>
                        Itzulpena automatikoki instala dezakezu ondorengo instalazio aukeren bitartez.
                      </p>
                    </>
                  )}

                  <style>{actionBtnCss}</style>

                  {/* Uninstall (translation already installed): own row, same width as an installer box.
                      Unifideck and Heroic games: only with an uninstaller, Steam can't verify their files. */}
                  {canUninstall && (
                    <div style={{ display: "flex", justifyContent: "center", marginBottom: "16px" }}>
                      <div style={{
                        ...optionBoxStyle,
                        borderTop: `1px solid ${redBorder}`,
                        boxShadow: "0 2px 12px rgba(244, 67, 54, 0.12)",
                        background: redFaint,
                      }}>
                        <p style={{ margin: 0, color: redAccent, fontWeight: "bold", fontSize: "0.95em" }}>
                          Desinstalatu euskarazko itzulpena
                        </p>
                        {!confirmUninstall ? (
                          <>
                            <p style={{ margin: 0, opacity: 0.8, fontSize: "0.85em" }}>
                              Jokoaren fitxategiak leheneratuko dira, eta ezingo da euskaraz erabili.
                            </p>
                            <DialogButton
                              className="ez13-nav ez13-uninstall-btn"
                              onClick={() => setConfirmUninstall(true)}
                              style={{ ...actionBtnStyle, marginTop: "auto" }}
                            >
                              DESINSTALATU
                            </DialogButton>
                          </>
                        ) : (
                          <>
                            <p style={{ margin: 0, opacity: 0.8, fontSize: "0.85em" }}>
                              {edMatch
                                ? "Itzulpena kendu eta jatorrizko ROMa berreskuratuko da. Jarraitu nahi duzu?"
                                : uninstaller
                                ? "Itzulpenaren desinstalatzailea deskargatu eta exekutatuko da. Jarraitu nahi duzu?"
                                : "Steam-ek jokoaren fitxategiak egiaztatu eta jatorrizkoak berreskuratuko ditu. Baliteke zerbait deskargatu behar izatea. Jarraitu nahi duzu?"}
                            </p>
                            <Focusable flow-children="row" style={{ display: "flex", gap: "10px", marginTop: "auto" }}>
                              <DialogButton
                                ref={uninstallConfirmRef}
                                className="ez13-nav ez13-uninstall-btn"
                                onClick={() => {
                                  setConfirmUninstall(false);
                                  if (edMatch) {
                                    onClose();
                                    uninstallRomTranslation(steamId).then(error => {
                                      try {
                                        toaster.toast(error
                                          ? { title: "Ezin izan da itzulpena desinstalatu", body: `${game.title}: ${error}`, duration: 10000 }
                                          : { title: "Itzulpena desinstalatuta", body: `${game.title}: jatorrizko ROMa berreskuratu da`, duration: 7000 });
                                      } catch {}
                                    });
                                    return;
                                  }
                                  if (uninstaller) {
                                    // The popup stays open and shows its progress
                                    startInstaller(uninstaller, steamId, game.id, true);
                                    return;
                                  }
                                  const verifying = uninstallTranslation(steamId);
                                  onClose();
                                  try {
                                    toaster.toast({
                                      title: verifying ? "Itzulpena desinstalatzen" : "Itzulpena ahaztuta",
                                      body: verifying
                                        ? `${game.title}: Steam jokoaren fitxategiak egiaztatzen ari da`
                                        : `${game.title}: egiaztatu jokoaren fitxategiak eskuz (Propietateak > Instalatutako fitxategiak)`,
                                      duration: 7000,
                                    });
                                  } catch {}
                                }}
                                style={{ ...actionBtnStyle, flex: 1, minWidth: 0 }}
                              >
                                BAI, DESINSTALATU
                              </DialogButton>
                              <DialogButton
                                className="ez13-nav ez13-small-btn"
                                onClick={() => setConfirmUninstall(false)}
                                style={{ ...smallBtnStyle, flexShrink: 0 }}
                              >
                                Utzi
                              </DialogButton>
                            </Focusable>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                {/* Installer boxes: fixed half width, two per row, a lone one centred */}
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "16px" }}>
                  {installers.map((installer, idx) => (
                    <div
                      key={idx}
                      style={{
                        ...optionBoxStyle,
                        borderTop: `1px solid ${blueBorder}`,
                        boxShadow: `0 2px 12px rgba(0, 155, 255, 0.12)`,
                        background: blueFaint,
                      }}
                    >
                      <p style={{ margin: 0, color: blueAccent, fontWeight: "bold", fontSize: "0.95em" }}>
                        {installer.label}
                      </p>
                      {installer.description && (
                        <p style={{ margin: 0, opacity: 0.8, fontSize: "0.85em" }}>
                          {installer.description}
                        </p>
                      )}
                      <DialogButton
                        className="ez13-nav ez13-install-btn"
                        preferredFocus={idx === 0}
                        onClick={() => startInstaller(installer, steamId, game.id)}
                        style={{ ...actionBtnStyle, marginTop: "auto", cursor: "pointer" }}
                      >
                        INSTALATU
                      </DialogButton>
                    </div>
                  ))}
                </div>
                </>
              )}

            </div>
          )}

        </div>
    </Focusable>
  );
}

// --- Badge (injected into game header via route patch) ---

function InlineGameBadge({ steamId }: { steamId: string }) {
  const [ready, setReady] = useState(false);
  const [regEntry, setRegEntry] = useState<RegistryEntry | undefined>(undefined);
  const [badgeOnRight, setBadgeOnRight] = useState(() => pluginConfig.badgeOnRight);
  // Non-Steam shortcut: a Unifideck, Heroic or EmuDeck game, its data comes from there
  const nonSteam = isShortcutAppId(steamId);
  const [, setDataVersion] = useState(0);

  useEffect(() => {
    Promise.all([
      initPlugin(),
      nonSteam ? loadStoreIntegrations(5000) : undefined,
      nonSteam ? loadEmudeck(60000) : undefined,
    ]).then(() => {
      setRegEntry(loadRegistry().get(steamId));
      setReady(true);
    }).catch(e => reportError(nonSteam ? shortcutFeature(steamId) : "badge", e, "init"));
  }, [steamId]);

  useEffect(() => {
    if (!nonSteam) return;
    const refresh = () => setDataVersion(v => v + 1);
    const offs = [...storeIntegrations.map(i => i.onChange(refresh)), onEmudeckChange(refresh)];
    return () => offs.forEach(off => off());
  }, [steamId]);

  useEffect(() => {
    const refresh = () => setRegEntry(loadRegistry().get(steamId));
    registryUpdateListeners.add(refresh);
    return () => { registryUpdateListeners.delete(refresh); };
  }, [steamId]);

  // The registry only holds installed games and is otherwise rebuilt only at
  // startup or when the list is refreshed. While this game page is open, watch
  // Steam's install state and resync when it no longer matches the registry
  // (game finished installing, or was uninstalled), so the button follows.
  useEffect(() => {
    if (!ready) return;
    const check = () => attempt(nonSteam ? shortcutFeature(steamId) : "badge", "installWatch", undefined, () => {
      // No translation for this game: nothing to follow (its install state
      // never matches the registry, which would resync on every tick)
      if (!localizedForApp(steamId)) return;
      // Installed/uninstalled in Unifideck or Heroic, ROM removed: their data must
      // be read again (a change resyncs the registry through onStoreData /
      // onEmudeckData). Not while a translation patches a ROM.
      if (nonSteam) {
        loadStoreIntegrations(5000);
        if (!isInstallBusy()) loadEmudeck(30000);
      }
      const installed = isGameInstalled(steamId);
      const known = loadRegistry().has(steamId);
      if (installed === known || allGames.length === 0) return;
      updateRegistryFromData(true);
    });
    check();
    const id = setInterval(check, 1500);
    return () => clearInterval(id);
  }, [steamId, ready]);

  useEffect(() => {
    const refresh = () => setBadgeOnRight(pluginConfig.badgeOnRight);
    configListeners.add(refresh);
    return () => { configListeners.delete(refresh); };
  }, []);

  if (!ready || regEntry?.state === 'missing') return null;

  const game = localizedForApp(steamId);
  if (!game) return null;

  const badgeLabel =
    regEntry?.state === 'installed' ? "Itzulpena instalatuta dago!" :
    regEntry?.state === 'updateAvailable' ? "Eguneratzea eskuragarri dago!" :
    "Joko hau euskaraz jar daiteke";

  const buttonLabel =
    (regEntry?.state === 'installed' || regEntry?.state === 'updateAvailable')
      ? "Kudeatu"
      : "Jarri euskaraz";

  const badgeSide = badgeOnRight ? { right: "24px" } : { left: "24px" };

  if (game.official) {
    return (
      <div style={{
        position: "absolute",
        top: "46px",
        ...badgeSide,
        zIndex: 7999,
        background: "rgba(10, 10, 10, 0.9)",
        border: "1px solid rgba(255, 255, 255, 0.2)",
        borderRadius: "8px",
        padding: "10px 14px",
        display: "flex",
        alignItems: "center",
        minWidth: "180px",
      }}>
        <span style={{ fontSize: "0.85em", color: "rgba(255,255,255,0.9)", fontWeight: 500 }}>
          Joko hau <strong style={{ color: accent }}>ofizialki euskaraz</strong> dago!
        </span>
      </div>
    );
  }

  return (
    <>
      <div style={{
        position: "absolute",
        top: "46px",
        ...badgeSide,
        zIndex: 7999,
        background: "rgba(10, 10, 10, 0.9)",
        borderTop: `1px solid ${blueBorder}`,
        borderRadius: "8px",
        boxShadow: `${blueBorder} 0 2px 12px`,
        padding: "10px 14px",
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
        gap: "8px",
        minWidth: "180px",
      }}>
        <style>{`.ez13-badge-btn:focus, .ez13-badge-btn.gpfocus { background: ${accent} !important; color: #000 !important; outline: none !important; border-color: transparent !important; }`}</style>
        <span style={{ fontSize: "0.85em", color: "rgba(255,255,255,0.9)", fontWeight: 500 }}>
          {badgeLabel}
        </span>
        {regEntry && (
          <Focusable flow-children="row">
            <DialogButton
              className="ez13-badge-btn"
              onClick={() => openInstallPopup(game, steamId)}
              style={{
                background: accentFaint,
                borderTop: `1px solid rgba(255, 155, 0, 0.45)`,
                boxShadow: "rgba(255, 155, 0, 0.45) 0 2px 12px",
                color: accent,
                fontSize: "1em",
                fontWeight: "bold",
                textTransform: "uppercase",
              }}
            >
              <ImEllo style={{ position: "relative", top: "2px" }} />&nbsp;&nbsp;&nbsp;{buttonLabel}
            </DialogButton>
          </Focusable>
        )}
      </div>
    </>
  );
}

// --- Route patch: inject InlineGameBadge into game header ---

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function patchGameDetailsRoute(): any {
  // Every callback below runs inside Steam's render: any error is caught, the
  // "badge" feature is disabled, and Steam gets its original tree back.
  return routerHook.addPatch("/library/app/:appid", (routerTree: any) => guard("badge", "routePatch", routerTree, () => {
    const routeProps = findInReactTree(routerTree, (x: any) => x?.renderFunc);
    if (!routeProps || (routeProps.renderFunc as any).__ezdeck13Patched) return routerTree;

    const patchHandler = createReactTreePatcher(
      [
        (tree: any) => guard("badge", "treeFinder", undefined, () =>
          findInReactTree(tree, (x: any) => x?.props?.children?.props?.overview)?.props?.children),
      ],
      (_args: any[], ret: any) => guard("badge", "renderPatch", ret, () => {
        const overview = findInReactTree(
          ret,
          (x: any) => x?.props?.children?.props?.overview,
        )?.props?.children?.props?.overview;
        const steamIdStr = overview?.appid?.toString();
        if (!steamIdStr) return ret;

        const innerContainer = findInReactTree(ret, (x: any) =>
          Array.isArray(x?.props?.children) &&
          x?.props?.className?.includes?.(appDetailsClasses?.InnerContainer)
        );
        const headerContainer = findInReactTree(ret, (x: any) =>
          Array.isArray(x?.props?.children) &&
          (x?.props?.className?.includes?.(appDetailsClasses?.Header) ||
            x?.props?.className?.includes?.(appDetailsHeaderClasses?.TopCapsule))
        );

        const container = innerContainer || headerContainer;
        if (!container) return ret;

        if (!Array.isArray(container.props.children)) {
          container.props.children = [container.props.children];
        }

        // Non-Steam game: only the integrations' are ours, and only with one on
        const nonSteam = isShortcutAppId(steamIdStr);
        const storesUsable = storeIntegrations.some(i => i.isUsable());
        const edUsable = pluginConfig.emudeckIntegration && isEmudeckPresent() !== false && !isDisabled("emudeck");
        if (nonSteam && !storesUsable && !edUsable) return ret;

        const key = `ezdeck13-badge-${steamIdStr}`;
        const alreadyHas = container.props.children.some((c: any) => c?.key === key);
        if (!alreadyHas) {
          container.props.children.splice(0, 0,
            <SafeBoundary key={key} feature={nonSteam ? shortcutFeature(steamIdStr) : "badge"}>
              <InlineGameBadge steamId={steamIdStr} />
            </SafeBoundary>
          );
        }

        return ret;
      }),
    );
    afterPatch(routeProps, "renderFunc", patchHandler);

    (routeProps.renderFunc as any).__ezdeck13Patched = true;
    return routerTree;
  }));
}

// --- Sidebar panel ---

function updateStatusText(u: UpdateState): string {
  switch (u.phase) {
    case "checking": return "Eguneratzeak bilatzen...";
    case "upToDate": return `Azken bertsioa duzu (${u.current}).`;
    case "available": return `${u.version} bertsioa eskuragarri dago.` +
      (u.busy ? " Itzulpen bat instalatzen ari denez, gero eguneratuko da." : "");
    case "downloading": return `${u.version} bertsioa deskargatzen eta egiaztatzen...`;
    case "installing": return `${u.version} bertsioa instalatzen... Plugina berrabiaraziko da.`;
    case "awaitingConfirm": return `Onartu ${u.version} bertsioaren instalazioa Decky Loaderren leihoan.`;
    case "error": return `Ezin izan da eguneratu: ${u.error}`;
    default: return u.current ? `Bertsioa: ${u.current}` : "";
  }
}

function UpdateSection({ cfg, updateCfg }: { cfg: PluginConfig; updateCfg: (p: Partial<PluginConfig>) => void }) {
  const u = useUpdateState();
  const working = u.phase === "checking" || u.phase === "downloading" || u.phase === "installing";
  const canInstall = u.phase === "available" && !u.busy;
  return (
    <PanelSection title="Eguneratzeak">
      <PanelSectionRow>
        <ToggleField
          label="Eguneratu plugina automatikoki"
          description={u.current ? `Bertsioa: ${u.current}` : undefined}
          checked={cfg.autoUpdate}
          onChange={(v: boolean) => { updateCfg({ autoUpdate: v }); if (v) wakeUpdater(); }}
        />
      </PanelSectionRow>
      <PanelSectionRow>
        <ButtonItem
          layout="below"
          disabled={working}
          description={updateStatusText(u) || undefined}
          onClick={() => { runUpdate({ install: canInstall, isBusy: isInstallBusy }); }}
        >
          {canInstall ? `Instalatu ${u.version} bertsioa` : "Bilatu eguneratzeak"}
        </ButtonItem>
      </PanelSectionRow>
    </PanelSection>
  );
}

// "12 joko aurkitu dira, eta horietatik 5k dute euskarazko bertsioa". In Basque
// "1" goes after the noun, with a singular verb.
function foundWithBasque(total: number, translated: number, noun: string): string {
  if (total === 1) {
    return `${noun} 1 aurkitu da, ${translated ? "eta euskarazko bertsioa du" : "baina ez du euskarazko bertsiorik"}`;
  }
  const having = translated === 1 ? "horietatik batek du" : `horietatik ${translated}k dute`;
  return `${total} ${noun} aurkitu dira, eta ${having} euskarazko bertsioa`;
}

const STORE_INTEGRATION_SETTINGS = {
  unifideck: "unifideckIntegration",
  heroic: "heroicIntegration",
} as const satisfies Record<StoreFeature, keyof PluginConfig>;

// What the integration found, under its setting
function storeIntegrationDescription(integration: StoreIntegration): string | undefined {
  if (integration.isPresent() === false) return `${integration.name} ez dago instalatuta.`;
  if (isDisabled(integration.feature)) return "Errore bat gertatu da eta desgaituta dago (ikus 'Erroreak' atala).";
  if (!integration.isActive()) return undefined;
  const { byAppId, notInSteam } = matchesOf(integration);
  const found = foundWithBasque(integration.getShortcutCount(), byAppId.size, "joko");
  if (integration.feature === "unifideck") return `Unifideck-en ${found} (Epic Games, GOG eta itch.io).`;

  // Heroic only adds to Steam the games the user chooses
  const stores = integration.getStores().includes("itchio") ? "Epic Games, GOG eta itch.io" : "Epic Games eta GOG";
  const titles = Array.from(new Set(notInSteam.map(g => g.title))).sort((a, b) => a.localeCompare(b));
  const shown = titles.length > 5 ? `${titles.slice(0, 5).join(", ")}...` : titles.join(", ");
  const missing = titles.length === 0 ? ""
    : ` Heroic-en instalatutako euskarazko ${titles.length === 1 ? "joko 1 ez dago" : `${titles.length} joko ez daude`} Steam-en: ${shown}.`
      + " Hemen erabiltzeko, sakatu 'Gehitu Steam-era' jokoaren menuan, Heroic-en.";
  return `Heroic-etik Steam-era gehitutako ${found} (${stores}).${missing}`;
}

function StoreIntegrationToggle({ integration, cfg, updateCfg }: {
  integration: StoreIntegration;
  cfg: PluginConfig;
  updateCfg: (p: Partial<PluginConfig>) => void;
}) {
  const [, setVersion] = useState(0);
  useEffect(() => {
    let alive = true;
    const refresh = () => { if (alive) setVersion(v => v + 1); };
    const offData = integration.onChange(refresh);
    const offSafety = onSafetyChange(refresh);
    integration.load(5000).then(refresh); // is the program (still) installed?
    return () => { alive = false; offData(); offSafety(); };
  }, [integration]);

  const setting = STORE_INTEGRATION_SETTINGS[integration.feature];
  return (
    <PanelSectionRow>
      <ToggleField
        label={FEATURE_LABELS[integration.feature]}
        description={storeIntegrationDescription(integration)}
        checked={cfg[setting] && integration.isPresent() !== false}
        disabled={integration.isPresent() !== true}
        onChange={(v: boolean) => {
          updateCfg({ [setting]: v });
          attempt(integration.feature, "settingChanged", undefined, () => integration.settingChanged());
        }}
      />
    </PanelSectionRow>
  );
}

function IntegrationsSection({ cfg, updateCfg }: { cfg: PluginConfig; updateCfg: (p: Partial<PluginConfig>) => void }) {
  const [edPresent, setEdPresent] = useState(isEmudeckPresent);
  const [edFailed, setEdFailed] = useState(() => isDisabled("emudeck"));
  const [edLoading, setEdLoading] = useState(false);
  const [, setVersion] = useState(0);
  useEffect(() => {
    let alive = true;
    const refresh = () => {
      if (!alive) return;
      setEdPresent(isEmudeckPresent()); setEdFailed(isDisabled("emudeck"));
      setVersion(v => v + 1);
    };
    const offEdData = onEmudeckChange(refresh);
    const offSafety = onSafetyChange(refresh);
    // Is EmuDeck (still) installed? The first read of its ROMs can be slow
    setEdLoading(true);
    loadEmudeck(60000).then(() => { if (alive) setEdLoading(false); refresh(); });
    return () => { alive = false; offEdData(); offSafety(); };
  }, []);

  let edDescription: string | undefined;
  if (edPresent === false) edDescription = "EmuDeck ez dago instalatuta.";
  else if (edFailed) edDescription = "Errore bat gertatu da eta desgaituta dago (ikus 'Erroreak' atala).";
  else if (cfg.emudeckIntegration && (edPresent === null || edLoading)) edDescription = "ROMak aztertzen...";
  else if (edPresent && cfg.emudeckIntegration) {
    const total = getEmudeckRoms().size;
    const translated = emudeckMatches.size;
    edDescription = `Steam ROM Manager-ek gehitutako ${foundWithBasque(total, translated, "ROM-lasterbide")}.`;
  }

  return (
    <PanelSection title="Integrazioak">
      {storeIntegrations.map(i => <StoreIntegrationToggle key={i.feature} integration={i} cfg={cfg} updateCfg={updateCfg} />)}
      <PanelSectionRow>
        <ToggleField
          label="EmuDeck-eko jokoekin integrazioa"
          description={edDescription}
          checked={cfg.emudeckIntegration && edPresent !== false}
          disabled={edPresent !== true}
          onChange={(v: boolean) => {
            updateCfg({ emudeckIntegration: v });
            attempt("emudeck", "settingChanged", undefined, emudeckSettingChanged);
            if (v) { setEdLoading(true); loadEmudeck(0).then(() => setEdLoading(false)); }
          }}
        />
      </PanelSectionRow>
    </PanelSection>
  );
}

// --- Extra games list window (opened from the settings) ---

function ExtraListModal({ closeModal }: { closeModal?: () => void }) {
  const close = () => closeModal?.();
  return (
    <ModalRoot closeModal={close} onCancel={close}>
      <SafeBoundary feature="panel">
        <ExtraListForm onClose={close} />
      </SafeBoundary>
    </ModalRoot>
  );
}

function ExtraListForm({ onClose }: { onClose: () => void }) {
  const [url, setUrl] = useState(() => pluginConfig.extraListUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // Closed while the list was being read: nothing is changed
  const closedRef = useRef(false);
  useEffect(() => {
    closedRef.current = false;
    return () => { closedRef.current = true; };
  }, []);

  const accept = async () => {
    const listUrl = parseListUrl(url);
    if (!listUrl) { setError("Idatzi baliozko helbide bat (https://...)."); return; }
    setLoading(true);
    setError(null);
    try {
      const games = await fetchExtraList(listUrl);
      if (closedRef.current) return;
      setExtraList(listUrl, games);
      toaster.toast({ title: "Ez Deck 13", body: `Zerrenda gehitu da. Joko kopurua: ${games.length}`, duration: 4000 });
      onClose();
    } catch (e) {
      if (closedRef.current) return;
      setError(`Ezin izan da zerrenda gehitu. ${e instanceof Error ? e.message : String(e)}`);
      setLoading(false);
    }
  };

  return (
    <Focusable
      ref={rootRef}
      onGamepadDirection={(evt: GamepadEvent) => linearNavFallback(rootRef.current, evt)}
      onFocusCapture={markNavFocus}
      style={{ display: "flex", flexDirection: "column", gap: "10px" }}
    >
      <h3 style={{ margin: 0 }}>Zerrenda gehigarria</h3>
      <div className="ez13-nav-input">
        <TextField
          label="Joko-zerrendaren URLa (JSON)"
          value={url}
          disabled={loading}
          description="Kontuz: zerrendako instalatzaileek programak exekutatzen dituzte zure gailuan. Gehitu fidagarriak diren zerrendak bakarrik."
          onChange={e => { setUrl(e.target.value); setError(null); }}
        />
      </div>
      {error && <div style={{ color: "#ff6b6b", fontSize: "0.9em", overflowWrap: "anywhere" }}>{error}</div>}
      <Focusable flow-children="row" style={{ display: "flex", gap: "10px", marginTop: "6px" }}>
        <DialogButton className="ez13-nav" disabled={loading} onClick={accept} style={{ flex: 1 }}>
          {loading ? "Kargatzen..." : "Onartu"}
        </DialogButton>
        <DialogButton className="ez13-nav" onClick={onClose} style={{ flex: 1 }}>Utzi</DialogButton>
      </Focusable>
    </Focusable>
  );
}

function ConfigView({ onClose }: { onClose: () => void }) {
  const [cfg, setCfg] = useState<PluginConfig>(loadConfig);

  const updateCfg = (partial: Partial<PluginConfig>) => {
    const next = { ...pluginConfig, ...partial };
    setCfg(next);
    pluginConfig = next;
    saveConfig(next);
    notifyConfigUpdate();
  };

  // The extra list is changed from its own window
  useEffect(() => {
    const refresh = () => setCfg(pluginConfig);
    refresh();
    configListeners.add(refresh);
    return () => { configListeners.delete(refresh); };
  }, []);

  return (
    <>
      <PanelSection title="Ezarpenak">
        <PanelSectionRow>
          <Field label="Burbuilaren posizioa" childrenLayout="below">
            <Focusable flow-children="row" style={{ display: "flex", gap: "6px" }}>
              <style>{`.ez13-badge-position-btn:focus { background: #fff !important; color: #23262e !important; }`}</style>
              <DialogButton
                className="ez13-badge-position-btn"
                onClick={() => updateCfg({ badgeOnRight: false })}
                style={{
                  flex: 1, fontSize: "0.75em", padding: "6px 4px", minWidth: 0,
                  background: !cfg.badgeOnRight ? "#1a9fff" : "rgba(255,255,255,0.05)",
                  borderTop: !cfg.badgeOnRight ? `1px solid rgba(255,255,255,0.45)` : "1px solid rgba(255,255,255,0.1)",
                  color: !cfg.badgeOnRight ? "#23262e" : "#fff",
                }}
              >
                Ezkerrean
              </DialogButton>
              <DialogButton
                className="ez13-badge-position-btn"
                onClick={() => updateCfg({ badgeOnRight: true })}
                style={{
                  flex: 1, fontSize: "0.75em", padding: "6px 4px", minWidth: 0,
                  background: cfg.badgeOnRight ? "#1a9fff" : "rgba(255,255,255,0.05)",
                  borderTop: cfg.badgeOnRight ? `1px solid rgba(255,255,255,0.45)` : "1px solid rgba(255,255,255,0.1)",
                  color: cfg.badgeOnRight ? "#23262e" : "#fff",
                }}
              >
                Eskuinean
              </DialogButton>
            </Focusable>
          </Field>
        </PanelSectionRow>
        <PanelSectionRow>
          <ToggleField
            label="Erakutsi jakinarazpenak"
            checked={cfg.showNotifications}
            onChange={(v: boolean) => updateCfg({ showNotifications: v })}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <ToggleField
            label="Erakutsi beherapenak"
            description="Steam dendakoak soilik"
            checked={cfg.showDiscounts}
            onChange={(v: boolean) => {
              updateCfg({ showDiscounts: v });
              if (v) refreshDiscounts(); else clearDiscounts();
            }}
          />
        </PanelSectionRow>
      </PanelSection>
      <PanelSection title="Liburutegia">
        <PanelSectionRow>
          <ToggleField
            label="Erakutsi 'Euskaraz' atala"
            checked={cfg.showEuskarazSection}
            onChange={(v: boolean) => updateCfg({ showEuskarazSection: v })}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <ToggleField
            label='Erakutsi instalatu gabeak'
            checked={cfg.euskarazShowNotInstalled}
            disabled={!cfg.showEuskarazSection}
            onChange={(v: boolean) => updateCfg({ euskarazShowNotInstalled: v })}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <ToggleField
            label='Erakutsi erosi gabeak'
            checked={cfg.euskarazShowUnowned}
            disabled={!cfg.showEuskarazSection}
            onChange={(v: boolean) => updateCfg({ euskarazShowUnowned: v })}
          />
        </PanelSectionRow>
      </PanelSection>
      <IntegrationsSection cfg={cfg} updateCfg={updateCfg} />
      <PanelSection title="Zerrenda gehigarria">
        <PanelSectionRow>
          <ButtonItem
            layout="below"
            label={<span style={{ overflowWrap: "anywhere" }}>{cfg.extraListUrl || "Bat ere ez"}</span>}
            description="Beste joko-zerrenda bat (JSON), ofizialari gehitzeko."
            onClick={() => showModal(<ExtraListModal />)}
          >
            {cfg.extraListUrl ? "Aldatu" : "Gehitu"}
          </ButtonItem>
        </PanelSectionRow>
        {cfg.extraListUrl && (
          <PanelSectionRow>
            <ButtonItem
              layout="below"
              onClick={() => showModal(
                <ConfirmModal
                  strTitle="Kendu zerrenda gehigarria"
                  strDescription="Zerrenda horretako jokoak ez dira gehiago agertuko. Instalatutako itzulpenak ez dira ukituko."
                  strOKButtonText="Kendu"
                  strCancelButtonText="Utzi"
                  onOK={() => attempt("core", "removeExtraList", undefined, () => setExtraList("", []))}
                />
              )}
            >
              Kendu
            </ButtonItem>
          </PanelSectionRow>
        )}
      </PanelSection>
      <UpdateSection cfg={cfg} updateCfg={updateCfg} />
      <PanelSection title="Garbitu datuak">
        <PanelSectionRow>
          <ButtonItem
            layout="below"
            description="Jokoen zerrenda eta itzulpenen instalazioei buruzko datu guztiak ezabatzen ditu. Ezarpenak ez dira aldatzen."
            onClick={() => showModal(
              <ConfirmModal
                strTitle="Garbitu datuak"
                strDescription="Ez Deck 13-k gordetako datu guztiak ezabatuko dira, eta joko guztiak itzulpena instalatu gabe balego bezala agertuko dira. Ziur zaude?"
                strOKButtonText="Garbitu"
                strCancelButtonText="Utzi"
                bDestructiveWarning
                onOK={() => {
                  attempt("core", "clearPluginData", undefined, clearPluginData);
                  toaster.toast({ title: "Ez Deck 13", body: "Datuak garbitu dira", duration: 4000 });
                }}
              />
            )}
          >
            Garbitu datuak
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>
      <PanelSection>
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={onClose}>
            ← Itzuli
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>
    </>
  );
}

// --- Sidebar: the translated games, by category ---
// Under "Berritu zerrenda" there is a block per category; opening one lists
// its games, each with Steam's small landscape image (as Steam's search
// results show them), or the portrait cover and names for ROMs. Store categories list the games in the library
// (installed or not: they open the install popup) and then the unbought ones;
// the ROMs category, those in the library and then the missing ones.

type PanelCategoryId = "discounts" | "steam" | "itchio" | "gog" | "epic" | "roms";

interface PanelGame {
  key: string;
  game: LocalizedGame;
  /** App id in Steam's library (owned games): opens the install popup */
  appId?: string;
  installed: boolean;
  /** Console, for ROM games */
  system?: string;
  /** The ROM's file name, without its extension; No-Intro's name if not in the library */
  romName?: string;
}

interface PanelCategory {
  id: PanelCategoryId;
  title: string;
  owned: PanelGame[];
  unowned: PanelGame[];
  /** Under the block's title, e.g. "X liburutegian, Y erosi gabe" */
  subtitle: string;
}

const storeSubtitle = (owned: PanelGame[], unowned: PanelGame[]) =>
  `${owned.length} liburutegian, ${unowned.length} erosi gabe`;

const STORE_CATEGORIES: [PanelCategoryId, string][] = [
  ["itchio", "Itch.io-ko jokoak"],
  ["gog", "GOG-eko jokoak"],
  ["epic", "EPIC-eko jokoak"],
];

// A console cartridge: grip lines on top, the label, and the contacts below
// (react-icons has none). The label and the gaps are holes in the shape.
function CartridgeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" fillRule="evenodd">
      <path d="M4 1H20A2 2 0 0 1 22 3V18A1 1 0 0 1 21 19H19V23H5V19H3A1 1 0 0 1 2 18V3A2 2 0 0 1 4 1Z
        M7 3V4.5H17V3Z M5.5 7V15.5H18.5V7Z M7.5 19.5V23H9V19.5Z M11.25 19.5V23H12.75V19.5Z M15 19.5V23H16.5V19.5Z" />
    </svg>
  );
}

const CATEGORY_ICONS: Record<PanelCategoryId, React.ReactNode> = {
  // Bigger: this icon has an empty margin, the logos do not
  discounts: <BiSolidOffer style={{ fontSize: "1.15em", flexShrink: 0 }} />,
  steam: <FaSteam />,
  itchio: <FaItchIo />,
  gog: <SiGogdotcom />,
  epic: <SiEpicgames />,
  roms: <CartridgeIcon />,
};

function buildPanelCategories(): PanelCategory[] {
  const byTitle = (a: PanelGame, b: PanelGame) => a.game.title.localeCompare(b.game.title);
  const unownedEntry = (g: LocalizedGame, key: string): PanelGame => ({ key, game: g, installed: false });
  const ownedSteam = getOwnedSteamIds();
  const installedIds = getInstalledIds();
  const unownedSteam = findUnownedGames().map(g => unownedEntry(g, steamIdOf(g))).sort(byTitle);
  const categories: PanelCategory[] = [];

  if (pluginConfig.showDiscounts) {
    const discounted = unownedSteam.filter(pg => getDiscount(steamIdOf(pg.game)));
    // No block when nothing is discounted
    if (discounted.length > 0) categories.push({
      id: "discounts", title: "Beherapendun jokoak", owned: [], unowned: discounted,
      subtitle: discounted.length === 1 ? "Joko 1 beherapenarekin" : `${discounted.length} joko beherapenekin`,
    });
  }

  const steamGames = Array.from(localizedGamesMap.values())
    .filter(g => ownedSteam.has(steamIdOf(g)))
    .map(g => ({ key: steamIdOf(g), game: g, appId: steamIdOf(g), installed: installedIds.has(steamIdOf(g)) }))
    .sort(byTitle);
  categories.push({ id: "steam", title: "Steam-eko jokoak", owned: steamGames, unowned: unownedSteam, subtitle: storeSubtitle(steamGames, unownedSteam) });

  const stores = new Set(storeIntegrations.flatMap(i => guard(i.feature, "panelStores", [] as string[], () => i.getStores())));
  if (stores.size > 0) {
    const matches = allStoreMatches();
    const ownedElsewhere = getOwnedElsewhereIds();
    for (const [store, title] of STORE_CATEGORIES) {
      if (!stores.has(store)) continue;
      const owned = matches
        .filter(m => m.sg.store === store)
        .map(m => ({ key: m.sg.appId, game: m.game, appId: m.sg.appId, installed: m.sg.installed }))
        .sort(byTitle);
      // Not owned in any store. Unknown until Steam's library has loaded.
      const unowned = ownedSteam.size === 0 ? [] : allGames
        .filter(g => g.storeIds[store] && !ownedSteam.has(steamIdOf(g)) && !ownedElsewhere.has(g.id))
        .map(g => unownedEntry(g, `${store}:${g.storeIds[store]}`))
        .sort(byTitle);
      categories.push({ id: store, title, owned, unowned, subtitle: storeSubtitle(owned, unowned) });
    }
  }

  if (guard("emudeck", "panelActive", false, isEmudeckActive)) {
    const roms = emudeckMatchList()
      .map(m => ({ key: m.rom.appId, game: m.game, appId: m.rom.appId, installed: true, system: m.rom.system, romName: romNameOf(m.rom) }))
      .sort(byTitle);
    // Not among Steam ROM Manager's shortcuts (or another dump is). Unknown
    // until the ROMs have been read.
    const found = new Set(roms.map(pg => pg.game.id));
    const missing = !areEmudeckRomsRead() ? [] : allGames
      .filter(g => Array.isArray(g.roms) && g.roms.length > 0 && !found.has(g.id))
      .map(g => ({ ...unownedEntry(g, `rom:${g.id}`), system: g.roms?.[0]?.system, romName: g.roms?.map(d => d.name).filter(Boolean).join(" / ") }))
      .sort(byTitle);
    categories.push({
      id: "roms", title: "Kontsoletarako ROMak", owned: roms, unowned: missing,
      subtitle: `${roms.length} liburutegian` + (missing.length > 0 ? `, ${missing.length} faltan` : ""),
    });
  }
  return categories;
}

// The ROM's file name (the one inside a .zip/.7z), without folder and extension
function romNameOf(rom: EmudeckRom): string {
  const file = (rom.inner || rom.romPath || "").split("/").pop() ?? "";
  return file.replace(/\.[a-z0-9]{1,5}$/i, "");
}

// Steam's portrait covers for a ROM shortcut, best first: the custom one (set
// by Steam ROM Manager; Steam gives a URL per possible file type), then its own
function romCoverUrls(appId: string): string[] {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const store = (window as any).appStore;
    const overview = store?.GetAppOverviewByAppID?.(Number(appId));
    if (!overview) return [];
    const urls = [
      ...(store.GetCustomVerticalCapsuleURLs?.(overview) ?? []),
      store.GetVerticalCapsuleURLForApp?.(overview),
    ].filter((u): u is string => typeof u === "string" && u !== "");
    return Array.from(new Set(urls));
  } catch { return []; }
}

// Steam's landscape image of a library app (its custom one for a shortcut),
// else the store's header image (same shape) of a game with a Steam App ID.
function panelImageUrl(pg: PanelGame): string | null {
  if (pg.appId) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const store = (window as any).appStore;
      const overview = store?.GetAppOverviewByAppID?.(Number(pg.appId));
      const url = overview ? store.GetLandscapeImageURLForApp?.(overview) : null;
      if (typeof url === "string" && url) return url;
    } catch {}
  }
  const steamId = steamIdOf(pg.game);
  return steamId ? `https://cdn.cloudflare.steamstatic.com/steam/apps/${steamId}/header.jpg` : null;
}

// A game as its landscape image filling the whole button, with the library's
// labels on it (top left) and the discount badge (bottom right); its title
// only when there is no image.
function PanelGameRow({ pg, category }: { pg: PanelGame; category: PanelCategoryId }) {
  const steamId = steamIdOf(pg.game);
  const discount = useDiscount(steamId);
  const img = panelImageUrl(pg);
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => setImgFailed(false), [img]);

  const storePage = !pg.appId && (category === "steam" || category === "discounts") && steamId !== "";
  const onClick = pg.appId
    ? () => openGamePage(pg.appId as string)
    : storePage
      ? () => attempt("panel", "openStore", undefined, () => { Navigation.CloseSideMenus(); openStorePage(steamId); })
      : undefined;
  const labels = pg.appId ? tileLabelsFor(pg.appId, getInstalledIds()) : [];

  return (
    <PanelSectionRow>
      <div className="ez13-panel-game" data-ez13-key={`game:${pg.key}`}>
        <ButtonItem layout="below" onClick={onClick}>
          <div style={{
            position: "relative", width: "100%", aspectRatio: "460 / 215",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            {img && !imgFailed ? (
              <img
                className="ez13-panel-img"
                src={img}
                loading="lazy"
                decoding="async"
                onError={() => setImgFailed(true)}
              />
            ) : (
              <span style={{ padding: "8px", textAlign: "center", fontSize: "0.9em" }}>{pg.game.title}</span>
            )}
            {labels.length > 0 && (
              <div style={tileLabelBoxStyle}>
                {labels.map(l => <span key={l.text} style={{ ...tileLabelStyle, color: l.color }}>{l.text}</span>)}
              </div>
            )}
            {storePage && discount && <DiscountBadge discount={discount} />}
          </div>
        </ButtonItem>
      </div>
    </PanelSectionRow>
  );
}

// ButtonItem takes no className: these style the button inside a wrapper.
// A game's image is the button's whole background; when focused it shrinks
// a little, so Steam's focus colour shows around it. The discounts block is
// green until focused (then Steam's own focus look). The blocks' icons are
// white, but take the text's dark colour on Steam's light focus background.
// A function: the colours are declared further down the file.
const panelCss = () => `
  .ez13-panel-game .DialogButton { padding: 0 !important; overflow: hidden; }
  .ez13-panel-rom .DialogButton { padding: 4px 8px 4px 4px !important; }
  .ez13-panel-img {
    position: absolute; top: 0; left: 0; width: 100%; height: 100%;
    object-fit: cover; display: block; transition: all 0.1s ease-out;
  }
  .ez13-panel-game .DialogButton.gpfocus .ez13-panel-img, .ez13-panel-game .DialogButton:focus .ez13-panel-img {
    top: 3px; left: 3px; width: calc(100% - 6px); height: calc(100% - 6px);
  }
  .ez13-panel-discounts .DialogButton:not(.gpfocus):not(:focus) { background: ${DISCOUNT_BLOCK_BG} !important; color: #fff !important; }
  .ez13-panel-icon { display: flex; flex-shrink: 0; justify-content: center; width: 28px; font-size: 26px; }
  .DialogButton:not(.gpfocus):not(:focus) .ez13-panel-icon { color: #fff; }
`;

// A library game's page in Steam (its badge opens the install popup there)
function openGamePage(appId: string): void {
  attempt("panel", "openGamePage", undefined, () => {
    Navigation.CloseSideMenus();
    Navigation.Navigate(`/library/app/${appId}`);
  });
}

// "EROSI GABEAK", "NINTENDO 64"…: a heading between the games of a category
// `section`: above other headings (the consoles), so bigger and with a line
function PanelHeading({ text, first, section = false }: { text: string; first: boolean; section?: boolean }) {
  return (
    <PanelSectionRow>
      <div style={{
        fontSize: "0.85em", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.04em",
        opacity: 0.85, marginTop: first ? "4px" : "16px", marginBottom: "4px",
        ...(section ? { fontSize: "1em", opacity: 1, paddingBottom: "4px", borderBottom: "1px solid rgba(255,255,255,0.25)" } : {}),
      }}>{text}</div>
    </PanelSectionRow>
  );
}

// ROM games grouped by console, in SYSTEM_LABELS' order (unknown ones last)
function romsBySystem(roms: PanelGame[]): [string, PanelGame[]][] {
  const groups = new Map<string, PanelGame[]>();
  for (const pg of roms) {
    const system = pg.system ?? "";
    groups.set(system, [...(groups.get(system) ?? []), pg]);
  }
  const order = Object.keys(SYSTEM_LABELS);
  const rank = (system: string) => { const i = order.indexOf(system); return i < 0 ? order.length : i; };
  return Array.from(groups.entries()).sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b));
}

const twoLines = {
  display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2, overflow: "hidden", overflowWrap: "anywhere",
} as const;

// A ROM game: Steam has no landscape image for these shortcuts, so its portrait
// cover, small, on the left, and the title, ROM name and labels on the right.
// Not in the library: a cartridge instead of the cover, and nothing to open.
function PanelRomRow({ pg }: { pg: PanelGame }) {
  const labels = pg.appId ? tileLabelsFor(pg.appId, getInstalledIds()) : [];
  const covers = pg.appId ? romCoverUrls(pg.appId) : [];
  // Covers that failed to load: the next one is tried
  const [failed, setFailed] = useState<string[]>([]);
  const cover = covers.find(u => !failed.includes(u));
  return (
    <PanelSectionRow>
      <div className="ez13-panel-rom" data-ez13-key={`game:${pg.key}`}>
        <ButtonItem layout="below" onClick={() => { if (pg.appId) openGamePage(pg.appId); }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", textAlign: "left" }}>
            <div style={{
              width: "48px", height: "72px", flexShrink: 0, background: "rgba(0,0,0,0.25)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              {!pg.appId && <span style={{ display: "flex", fontSize: "26px", opacity: 0.6 }}><CartridgeIcon /></span>}
              {cover && (
                <img
                  src={cover}
                  loading="lazy"
                  decoding="async"
                  onError={() => setFailed(f => [...f, cover])}
                  style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                />
              )}
            </div>
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "3px", lineHeight: 1.25 }}>
              <span style={{ ...twoLines, fontSize: "0.9em" }}>{pg.game.title}</span>
              {pg.romName && <span style={{ ...twoLines, fontSize: "0.7em", opacity: 0.7 }}>{pg.romName}</span>}
              {labels.map(l => <span key={l.text} style={{ ...tileLabelStyle, color: l.color }}>{l.text}</span>)}
            </div>
          </div>
        </ButtonItem>
      </div>
    </PanelSectionRow>
  );
}

// ROM games under a heading per console
function PanelRomGroups({ roms }: { roms: PanelGame[] }) {
  return (
    <>
      {romsBySystem(roms).map(([system, games], i) => (
        <Fragment key={system}>
          <PanelHeading text={SYSTEM_LABELS[system] ?? system} first={i === 0} />
          {games.map(pg => <PanelRomRow key={pg.key} pg={pg} />)}
        </Fragment>
      ))}
    </>
  );
}

function PanelCategoryView({ category, onBack }: { category: PanelCategory; onBack: () => void }) {
  const empty = category.owned.length === 0 && category.unowned.length === 0;
  const rootRef = useRef<HTMLDivElement>(null);
  // Steam keeps the focus at the same position as in the blocks list (the
  // 4th block → the 3rd game): start on the first game (or "Itzuli" if none)
  useEffect(() => {
    const r = requestAnimationFrame(() => {
      try {
        const buttons = rootRef.current?.querySelectorAll<HTMLElement>(".DialogButton");
        (buttons?.[1] ?? buttons?.[0])?.focus();
      } catch {}
    });
    return () => cancelAnimationFrame(r);
  }, [category.id]);
  return (
    <PanelSection title={category.title}>
      <div ref={rootRef}>
        <style>{panelCss()}</style>
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={onBack}>← Itzuli</ButtonItem>
        </PanelSectionRow>
        {empty && (
          <PanelSectionRow>
            <div style={{ opacity: 0.7, fontSize: "0.85em" }}>
              Ez dago jokorik.
            </div>
          </PanelSectionRow>
        )}
        {category.id === "roms"
          ? <PanelRomGroups roms={category.owned} />
          : category.owned.map(pg => <PanelGameRow key={pg.key} pg={pg} category={category.id} />)}
        {category.id !== "discounts" && category.unowned.length > 0 && (
          <PanelHeading text={category.id === "roms" ? "Liburutegian ez dituzunak" : "Erosi gabeak"} first={category.owned.length === 0} section={category.id === "roms"} />
        )}
        {category.id === "roms"
          ? <PanelRomGroups roms={category.unowned} />
          : category.unowned.map(pg => <PanelGameRow key={pg.key} pg={pg} category={category.id} />)}
      </div>
    </PanelSection>
  );
}

// --- Where the panel was when the sidebar closed ---
// Closing the sidebar unmounts the panel. The open screen and the focused item
// are kept here, so reopening it continues in the same place (until the plugin
// reloads).

const panelPlace: { showConfig: boolean; openCategory: PanelCategoryId | null; focusKey: string | null } =
  { showConfig: false, openCategory: null, focusKey: null };

// Goes back to the initial screen; null when already there
let panelBack: (() => void) | null = null;
// One press must not go back twice (our screen, then Decky's plugin list)
const PANEL_BACK_GUARD_MS = 300;

const PANEL_FOCUSABLE = "button, [tabindex]";
// Steam may set its own focus while the sidebar opens: check again after it
const PANEL_RESTORE_RECHECK_MS = 250;

// An item's data-ez13-key, or its position ("#2") for the fixed buttons
function panelFocusKeyOf(root: HTMLElement, target: Element): string | null {
  const key = target.closest("[data-ez13-key]")?.getAttribute("data-ez13-key");
  if (key) return key;
  const i = Array.from(root.querySelectorAll(PANEL_FOCUSABLE)).indexOf(target);
  return i < 0 ? null : `#${i}`;
}

function findPanelItem(root: HTMLElement, key: string): HTMLElement | null {
  if (key.startsWith("#")) {
    return root.querySelectorAll<HTMLElement>(PANEL_FOCUSABLE)[Number(key.slice(1))] ?? null;
  }
  const item = Array.from(root.querySelectorAll("[data-ez13-key]")).find(e => e.getAttribute("data-ez13-key") === key);
  return item?.querySelector<HTMLElement>(".DialogButton") ?? null;
}

/**
 * Remembers the panel's focused item, and focuses it again on mount. Also makes
 * B go back to the initial screen before leaving the plugin.
 */
function PanelPlaceKeeper({ children }: { children: React.ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  // Until the old focus is back, Steam's own initial focus must not replace it
  const restoring = useRef(panelPlace.focusKey !== null);

  useEffect(() => {
    const key = panelPlace.focusKey;
    if (key === null) return;
    const restore = () => {
      try {
        const root = rootRef.current;
        if (!root) return;
        // Item gone: a category has already focused its first game by itself
        const target = findPanelItem(root, key)
          ?? (panelPlace.openCategory ? null : root.querySelector<HTMLElement>(PANEL_FOCUSABLE));
        // The sidebar is another window: ask its own document
        if (target && target.ownerDocument.activeElement !== target) target.focus();
      } catch {}
    };
    const r = requestAnimationFrame(restore);
    const t = setTimeout(() => {
      // Not if the user has already gone to another screen
      if (restoring.current && panelPlace.focusKey === key) restore();
      restoring.current = false;
    }, PANEL_RESTORE_RECHECK_MS);
    return () => { cancelAnimationFrame(r); clearTimeout(t); };
  }, []);

  // Steam sends B to the node it thinks is focused, which may be outside our
  // content (Decky's title bar), so a handler on our own screens can miss it.
  // Listen on Decky's whole plugin view (view > padding div > our root), in the
  // capture phase: before Decky's handler there, which closes the plugin.
  useEffect(() => {
    const root = rootRef.current;
    const view = root?.parentElement?.parentElement ?? root;
    if (!view) return;
    let lastBackAt = -Infinity;
    const onCancel = (evt: Event) => attempt("panel", "back", undefined, () => {
      const back = panelBack;
      if (!back && performance.now() - lastBackAt > PANEL_BACK_GUARD_MS) return; // Decky's turn
      evt.stopPropagation();
      evt.preventDefault(); // else Steam takes B as unhandled
      if (!back) return;
      lastBackAt = performance.now();
      back();
    });
    view.addEventListener("vgp_oncancel", onCancel, true);
    return () => view.removeEventListener("vgp_oncancel", onCancel, true);
  }, []);

  return (
    <div
      ref={rootRef}
      onFocusCapture={e => {
        try {
          // A screen change clears the key: from then on the new focus counts
          if (restoring.current && panelPlace.focusKey !== null) return;
          restoring.current = false;
          if (rootRef.current) panelPlace.focusKey = panelFocusKeyOf(rootRef.current, e.target as Element);
        } catch {}
      }}
    >
      {children}
    </div>
  );
}

function Content() {
  return <PanelPlaceKeeper><PanelScreens /></PanelPlaceKeeper>;
}

function PanelScreens() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConfig, setShowConfigState] = useState(panelPlace.showConfig);
  const [openCategory, setOpenCategoryState] = useState(panelPlace.openCategory);
  const setShowConfig = (show: boolean) => {
    panelPlace.showConfig = show;
    panelPlace.focusKey = null;
    setShowConfigState(show);
  };
  const setOpenCategory = (id: PanelCategoryId | null) => {
    panelPlace.openCategory = id;
    panelPlace.focusKey = null;
    setOpenCategoryState(id);
  };
  const [, setTick] = useState(0);
  const blocksRef = useRef<HTMLDivElement>(null);
  const lastCategory = useRef<PanelCategoryId | null>(null);

  // Back from a category ("Itzuli"): focus its block again, not whatever
  // sits at the position the focus had in the games list
  useEffect(() => {
    if (openCategory !== null) { lastCategory.current = openCategory; return; }
    const id = lastCategory.current;
    if (!id) return;
    const r = requestAnimationFrame(() => {
      try {
        const blocks = blocksRef.current;
        // The block may be gone (no discounts left): then the first one
        (blocks?.querySelector<HTMLElement>(`[data-ez13-cat="${id}"] .DialogButton`)
          ?? blocks?.querySelector<HTMLElement>(".DialogButton"))?.focus();
      } catch {}
    });
    return () => cancelAnimationFrame(r);
  }, [openCategory]);

  // Redraw when the games, the integrations' data, the settings or the
  // discounts change (e.g. emptied by "Garbitu datuak")
  useEffect(() => {
    const refresh = () => setTick(t => t + 1);
    registryUpdateListeners.add(refresh);
    configListeners.add(refresh);
    const offDiscounts = onDiscountsChange(refresh);
    return () => {
      registryUpdateListeners.delete(refresh);
      configListeners.delete(refresh);
      offDiscounts();
    };
  }, []);

  const loaded = allGames.length > 0;
  const categories = loaded ? guard("panel", "categories", [] as PanelCategory[], buildPanelCategories) : [];

  const category = categories.find(c => c.id === openCategory);

  // The open category is gone (e.g. no discounts left): the initial screen is
  // shown, so forget it instead of jumping back in if it returns later
  const categoryGone = openCategory !== null && !category;
  useEffect(() => {
    if (!categoryGone) return;
    panelPlace.openCategory = null;
    setOpenCategoryState(null);
  }, [categoryGone]);

  // What B does here (see PanelPlaceKeeper); nothing on the initial screen
  useEffect(() => {
    panelBack = showConfig ? () => setShowConfig(false) : category ? () => setOpenCategory(null) : null;
    return () => { panelBack = null; };
  });

  const analyzeGames = async () => {
    setLoading(true);
    setError(null);

    try {
      const games = await loadGames();

      // Never reject. EmuDeck's first read can be slow (every ROM is hashed once).
      await withRegistrySyncHeld(() => Promise.all([loadStoreIntegrations(0), loadEmudeck(0)]));
      applyLoadedGames(games);
      if (games.extraError) setError(games.extraError); // the hub's games are shown anyway
      // Force re-run on next startup so fresh data is used next time
      initPromise = null;
      updateRegistryFromData(); // redraws through registryUpdateListeners
      refreshDiscounts();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Errore ezezaguna");
    } finally {
      setLoading(false);
    }
  };

  if (showConfig) {
    return <ConfigView onClose={() => setShowConfig(false)} />;
  }

  if (category) {
    return <PanelCategoryView category={category} onBack={() => setOpenCategory(null)} />;
  }

  return (
    <PanelSection title="Euskarazko jokoak">
      <PanelSectionRow>
        <div style={{ opacity: 0.7, fontSize: "0.85em" }}>
          Baliteke liburutegian instalatuta dituzun jokoek euskarazko itzulpena izatea.
        </div>
        <Focusable style={{ display: "flex", gap: "6px", alignItems: "stretch", marginTop: "8px", marginBottom: "12px" }} flow-children="horizontal">
          <div style={{ flex: 1, minWidth: 0 }}>
            <DialogButton
              onClick={analyzeGames}
              disabled={loading}
              style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "7px" }}
            >
              {loading ? (
                <span>Aztertzen...</span>
              ) : (
                <>
                  {loaded ? <FaSync /> : <FaEye />}
                  <span>{loaded ? "Berritu zerrenda" : "Aztertu jokoak"}</span>
                </>
              )}
            </DialogButton>
          </div>
          <div style={{ flexShrink: 0, display: "flex" }}>
            <DialogButton
              onClick={() => setShowConfig(true)}
              style={{ minWidth: "unset", padding: "8px 12px", height: "100%" }}
            >
              <FaCog />
            </DialogButton>
          </div>
        </Focusable>
      </PanelSectionRow>

      {error && (
        <PanelSectionRow>
          <div style={{ color: "#ff6b6b", fontSize: "0.85em" }}>{error}</div>
        </PanelSectionRow>
      )}

      {categories.length > 0 && <style>{panelCss()}</style>}
      <div ref={blocksRef}>
        {categories.map(c => (
          <PanelSectionRow key={c.id}>
            <div data-ez13-cat={c.id} data-ez13-key={`cat:${c.id}`} className={c.id === "discounts" ? "ez13-panel-discounts" : undefined}>
              <ButtonItem layout="below" onClick={() => setOpenCategory(c.id)}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", textAlign: "left" }}>
                  <div className="ez13-panel-icon">{CATEGORY_ICONS[c.id]}</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 }}>
                    <span style={{ fontSize: "0.9em" }}>{c.title}</span>
                    <span style={{ fontSize: "0.75em", opacity: c.id === "discounts" ? 0.85 : 0.6 }}>{c.subtitle}</span>
                  </div>
                </div>
              </ButtonItem>
            </div>
          </PanelSectionRow>
        ))}
      </div>
    </PanelSection>
  );
}

// --- Library section: "Euskaraz" tab ---

let cachedTabAppGrid: any = undefined;

function sameItems<T>(a: T[], b: T[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let euskarazCollectionCache: any = null;

// Steam's overviews of the integration's shortcuts that have a translation
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function storeLibraryApps(integration: StoreIntegration): any[] {
  const { byAppId } = matchesOf(integration);
  if (byAppId.size === 0) return [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allApps: any[] = (window as any).appStore?.allApps ?? [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return allApps.filter((app: any) => byAppId.has(String(app?.appid)));
}

// Steam's overviews of EmuDeck's ROM shortcuts that have a translation
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function emudeckLibraryApps(): any[] {
  if (!isEmudeckActive() || emudeckMatches.size === 0) return [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allApps: any[] = (window as any).appStore?.allApps ?? [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return allApps.filter((app: any) => emudeckMatches.has(String(app?.appid)));
}

function buildEuskarazCollection() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cs = (window as any).collectionStore;
  // Prefer the raw map: avoids MobX getters that can throw on a half-hydrated store
  const allGamesCollection = cs?.appTypeCollectionMap?.get("type-games") ?? cs?.GetCollection?.("type-games");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allApps: any[] = allGamesCollection?.allApps ?? [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let filteredApps = allApps.filter((app: any) => localizedGamesMap.has(String(app.appid)));
  // Unifideck's and Heroic's games (non-Steam shortcuts) go in the same grid: Steam draws them like any other
  for (const integration of storeIntegrations) {
    filteredApps = filteredApps.concat(guard(integration.feature, "collection", [], () => storeLibraryApps(integration)));
  }
  // EmuDeck's ROMs too (also non-Steam shortcuts)
  filteredApps = filteredApps.concat(guard("emudeck", "collection", [], emudeckLibraryApps));
  const ownedCount = filteredApps.length; // before hiding games without the translation installed
  if (!pluginConfig.euskarazShowNotInstalled) {
    const reg = loadRegistry();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    filteredApps = filteredApps.filter((app: any) => {
      const game = localizedForApp(String(app.appid));
      if (game?.official) return true;
      const entry = reg.get(String(app.appid));
      return entry && (entry.state === 'installed' || entry.state === 'updateAvailable');
    });
  }

  // Same games as last time: hand Steam's grid the same collection object, so
  // it can reuse its render instead of re-sorting and redrawing everything.
  if (euskarazCollectionCache && euskarazCollectionCache.ownedCount === ownedCount &&
    sameItems(euskarazCollectionCache.allApps, filteredApps)) {
    return euskarazCollectionCache;
  }

  const collection = {
    AsDeletableCollection: () => null,
    AsDragDropCollection: () => null,
    AsEditableCollection: () => null,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    // Steam calls this on every tab-strip render; a throw here takes down the
    // whole library, so never trust the filter's shape.
    GetAppCountWithToolsFilter: (appFilter: any) => {
      if (typeof appFilter?.Matches !== "function") return filteredApps.length;
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return filteredApps.filter((app: any) => appFilter.Matches(app)).length;
      } catch { return filteredApps.length; }
    },
    bAllowsDragAndDrop: false,
    bIsDeletable: false,
    bIsDynamic: false,
    bIsEditable: false,
    ownedCount,
    displayName: "Euskaraz",
    id: "ezdeck13-euskaraz",
    allApps: filteredApps,
    visibleApps: [...filteredApps],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    apps: new Map(filteredApps.map((app: any) => [app.appid, app])),
  };
  euskarazCollectionCache = collection;
  return collection;
}

// --- Library section: "Erosi gabeak" tab (translated games not owned) ---
// Steam's grid only renders apps from the user's library, so unbought games
// get their own tab (right after "Euskaraz") with our own tiles; each one
// opens the game's store page. A separate tab, not a section under the grid:
// Steam's grid never hands D-pad focus to anything below it, while L1/R1
// tab switching always works.

function getUnownedGames(): LocalizedGame[] {
  if (!pluginConfig.euskarazShowUnowned) return [];
  const games = findUnownedGames();
  // Same games as last time: return the same array (no re-sort, no re-render)
  if (unownedCache && sameItems(unownedCache.unsorted, games)) return unownedCache.sorted;
  const sorted = [...games].sort((a, b) => a.title.localeCompare(b.title));
  unownedCache = { unsorted: games, sorted };
  return sorted;
}

let unownedCache: { unsorted: LocalizedGame[]; sorted: LocalizedGame[] } | null = null;

// The translated Steam games the user doesn't own, whether the tab is shown
// or not (the discount check uses them too). Empty until Steam's library loads.
function findUnownedGames(): LocalizedGame[] {
  const owned = getOwnedSteamIds();
  // An empty library means Steam hasn't loaded it yet: don't call everything unowned
  if (owned.size === 0) return [];
  // Owned in another store, as Unifideck or Heroic say (installed or not): not "unbought"
  const ownedElsewhere = getOwnedElsewhereIds();
  return Array.from(localizedGamesMap.values())
    .filter(g => !owned.has(steamIdOf(g)) && !ownedElsewhere.has(g.id));
}

// App ids of Steam's library (installed or not; non-Steam shortcuts too).
// Empty until Steam has loaded it.
function getOwnedSteamIds(): Set<string> {
  const owned = new Set<string>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const app of (w.appStore?.allApps ?? []) as any[]) owned.add(String(app.appid));
  const cs = w.collectionStore;
  const allGames = cs?.appTypeCollectionMap?.get("type-games") ?? cs?.GetCollection?.("type-games");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const app of (allGames?.allApps ?? []) as any[]) owned.add(String(app.appid));
  return owned;
}

// --- Steam discounts of the unbought games (see discounts.ts) ---
// Checked at startup and every few hours: the tiles of "Erosi gabeak" get a
// badge, and a toast lists the discounts that are new since the last check.

const DISCOUNT_CHECK_MS = 6 * 60 * 60 * 1000;
const DISCOUNT_TOAST_MAX = 5;
let discountCheck: Promise<void> | null = null;

function refreshDiscounts(): Promise<void> {
  if (!discountCheck) {
    discountCheck = checkDiscounts()
      .catch(e => console.error("[Ez Deck 13] Discount check failed:", e))
      .finally(() => { discountCheck = null; });
  }
  return discountCheck;
}

async function checkDiscounts(): Promise<void> {
  if (!pluginConfig.showDiscounts) return;
  const games = guard("library", "unownedForDiscounts", [] as LocalizedGame[], findUnownedGames);
  // Nothing to ask (or the games list isn't loaded): keep what was seen before
  if (games.length === 0) return;
  const found = await loadDiscounts(games.map(steamIdOf));
  if (!found) return;
  if (!pluginConfig.showDiscounts) { clearDiscounts(); return; }
  const fresh = takeNewDiscounts(found);
  if (fresh.length === 0 || !pluginConfig.showNotifications) return;
  const items = fresh.map(id => {
    const d = found.get(id) as Discount;
    return `${localizedGamesMap.get(id)?.title ?? id} (-${formatPercent(d.percent)}, ${d.price})`;
  });
  const shown = items.slice(0, DISCOUNT_TOAST_MAX);
  if (items.length > shown.length) shown.push(`eta beste ${items.length - shown.length}`);
  toaster.toast({ title: "Beherapenak euskarazko jokoetan", body: shown.join(", "), duration: 7000 });
}

function useDiscount(steamId: string): Discount | undefined {
  const [discount, setDiscount] = useState(() => getDiscount(steamId));
  useEffect(() => {
    setDiscount(getDiscount(steamId));
    return onDiscountsChange(() => setDiscount(getDiscount(steamId)));
  }, [steamId]);
  return pluginConfig.showDiscounts ? discount : undefined;
}

function openStorePage(steamId: string): void {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const url = (window as any).SteamClient?.URL;
  if (typeof url?.ExecuteSteamURL === "function") {
    url.ExecuteSteamURL(`steam://store/${steamId}`);
  } else {
    Navigation.NavigateToExternalWeb(`https://store.steampowered.com/app/${steamId}`);
  }
}

// Shared by the "Erosi gabeak euskaraz" tiles (React) and the labels added to
// Steam's own tiles in "Euskaraz" (DOM), so both look identical. Fixed px
// sizes: an `em` size would follow each container's different font size.
const tileLabelBoxStyle = {
  position: "absolute", top: "6px", left: "6px", zIndex: "2", pointerEvents: "none",
  display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "3px",
} as const;
const tileLabelStyle = {
  padding: "2px 6px", borderRadius: "2px", background: "rgba(10,10,10,0.85)",
  fontSize: "11px", lineHeight: "15px", fontWeight: "bold", textTransform: "uppercase",
  letterSpacing: "0.02em", fontFamily: "inherit",
} as const;
const LABEL_GRAY = "rgba(255, 255, 255, 0.6)";
const LABEL_GREEN = "#4caf50";
// Discount badge on the games' images (dark text)
const DISCOUNT_BG = "#a1cd44";
// The sidebar's discounts block: white text needs a darker green to read well
const DISCOUNT_BLOCK_BG = "#5a9e1a";
// The discounted price, right next to the percentage
const PRICE_BG = "#0d1620";

// --- Labels on Steam's own tiles in the "Euskaraz" tab ---
// Steam renders those tiles, so the labels are added to its DOM: each tile's
// game is recognised from its cover image URL, and a MutationObserver keeps
// the labels right as the (virtualised) grid adds or recycles tiles.

const APPID_IN_IMG = [/\/(?:assets|apps)\/(\d+)[/_]/, /\/customimages\/(\d+)p/];

function appIdFromImg(img: HTMLImageElement): string | null {
  const src = img.currentSrc || img.src || "";
  for (const re of APPID_IN_IMG) {
    const m = src.match(re);
    if (m) return m[1];
  }
  return null;
}

// Labels for a translated game you own: INSTALATU GABE (the game isn't
// installed in Steam, or in Unifideck or Heroic for theirs; EmuDeck's ROMs always
// are), OFIZIALA (official translation). Both can show.
function tileLabelsFor(steamId: string, installed: Set<string>): { text: string; color: string }[] {
  const game = localizedForApp(steamId);
  if (!game) return [];
  const ed = emudeckMatchFor(steamId);
  const storeMatch = ed ? undefined : storeMatchFor(steamId);
  const notInstalled = ed ? false : storeMatch ? !storeMatch.sg.installed : !installed.has(steamId);
  const labels: { text: string; color: string }[] = [];
  if (notInstalled) labels.push({ text: "Instalatu gabe", color: LABEL_GRAY });
  if (game.official) labels.push({ text: "Ofiziala", color: LABEL_GREEN });
  return labels;
}

// Installed games, recomputed at most once a second (not once per DOM change)
let installedIdsCache: { at: number; ids: Set<string> } | null = null;
function getInstalledIds(): Set<string> {
  const now = Date.now();
  if (installedIdsCache && now - installedIdsCache.at < 1000) return installedIdsCache.ids;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allApps: any[] = (window as any).appStore?.allApps ?? [];
  const ids = new Set<string>(allApps.filter(isAppFullyInstalled).map(app => String(app.appid)));
  installedIdsCache = { at: now, ids };
  return ids;
}

// Label the tiles inside `scopes` (the whole grid, or just what Steam added)
function applyTileLabels(scopes: Element[]): void {
  const installed = getInstalledIds();
  const done = new Set<HTMLElement>();
  const imgs: HTMLImageElement[] = [];
  for (const scope of scopes) {
    if (scope instanceof HTMLImageElement) imgs.push(scope);
    else imgs.push(...Array.from(scope.querySelectorAll<HTMLImageElement>("img")));
  }
  imgs.forEach(img => {
    const container = img.parentElement;
    if (!container || done.has(container)) return;
    const steamId = appIdFromImg(img);
    if (!steamId || !localizedForApp(steamId)) return;
    done.add(container);
    const labels = tileLabelsFor(steamId, installed);
    const key = `${steamId}:${labels.map(l => l.text).join("|")}`;
    let box = container.querySelector<HTMLElement>(":scope > .ez13-tile-labels");
    if (box?.dataset.key === key) return;
    if (labels.length === 0) { box?.remove(); return; }
    if (!box) {
      box = container.ownerDocument.createElement("div");
      box.className = "ez13-tile-labels";
      Object.assign(box.style, tileLabelBoxStyle);
      if (getComputedStyle(container).position === "static") container.style.position = "relative";
      container.appendChild(box);
    }
    box.dataset.key = key;
    box.replaceChildren(...labels.map(l => {
      const span = container.ownerDocument.createElement("span");
      span.textContent = l.text;
      Object.assign(span.style, tileLabelStyle, { color: l.color });
      return span;
    }));
  });
}

function GridTileLabels({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let frame = 0;
    let full = false;               // relabel the whole grid
    const pending = new Set<Element>(); // or only these new/changed nodes
    const run = () => {
      frame = 0;
      const scopes = full ? [root] : Array.from(pending).filter(n => n.isConnected && root.contains(n));
      full = false;
      pending.clear();
      if (scopes.length > 0) attempt("library", "tileLabels", undefined, () => applyTileLabels(scopes));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(run); };
    const scheduleAll = () => { full = true; schedule(); };
    const isOurs = (n: Node) => !!(n as HTMLElement).closest?.(".ez13-tile-labels");
    const observer = new MutationObserver(muts => {
      for (const m of muts) {
        if (isOurs(m.target)) continue; // our own label changes
        if (m.type === "attributes") { pending.add(m.target as Element); continue; }
        m.addedNodes.forEach(n => {
          if (n.nodeType !== 1 || isOurs(n)) return;
          const el = n as Element;
          // A new tile (has its cover): just it. Something else changed inside
          // a tile (e.g. install status): recheck the parent, which holds the cover.
          if (el instanceof HTMLImageElement || el.querySelector("img")) pending.add(el);
          else pending.add(m.target as Element);
        });
      }
      if (pending.size > 0) schedule();
    });
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
    // Translation installed/removed: labels may change anywhere
    const onRegistry = () => { installedIdsCache = null; scheduleAll(); };
    registryUpdateListeners.add(onRegistry);
    scheduleAll();
    return () => {
      observer.disconnect();
      registryUpdateListeners.delete(onRegistry);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return <div ref={ref}>{children}</div>;
}

// Bottom right of a game's image: "-%50" on green, then the price on near-black
function DiscountBadge({ discount }: { discount: Discount }) {
  return (
    <div style={{ ...tileLabelBoxStyle, top: "auto", left: "auto", bottom: "6px", right: "6px", flexDirection: "row", gap: 0 }}>
      <span style={{ ...tileLabelStyle, background: DISCOUNT_BG, color: PRICE_BG, borderRadius: "2px 0 0 2px", whiteSpace: "nowrap" }}>
        -{formatPercent(discount.percent)}
      </span>
      <span style={{ ...tileLabelStyle, background: PRICE_BG, color: "#fff", borderRadius: "0 2px 2px 0", textTransform: "none", whiteSpace: "nowrap" }}>
        {discount.price}
      </span>
    </div>
  );
}

function UnownedGameTile({ game }: { game: LocalizedGame }) {
  const [imgFailed, setImgFailed] = useState(false);
  const steamId = steamIdOf(game);
  const discount = useDiscount(steamId);
  const cdn = `https://cdn.cloudflare.steamstatic.com/steam/apps/${steamId}`;
  const open = () => attempt("library", "openStore", undefined, () => openStorePage(steamId));
  return (
    <Focusable
      className="ez13-unowned-tile"
      onActivate={open}
      onClick={open}
      // A few px narrower than its grid cell, centred
      style={{ display: "flex", flexDirection: "column", cursor: "pointer", width: "calc(100% - 6px)", justifySelf: "center" }}
    >
      <div style={{
        position: "relative", aspectRatio: "2 / 3", overflow: "hidden",
        background: "rgba(255,255,255,0.06)", display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        {!imgFailed ? (
          <img
            src={`${cdn}/library_600x900.jpg`}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <span style={{ padding: "8px", textAlign: "center", fontSize: "0.85em", color: "rgba(255,255,255,0.8)" }}>{game.title}</span>
        )}
        <div style={tileLabelBoxStyle}>
          <span style={{ ...tileLabelStyle, color: LABEL_GRAY }}>Erosi gabe</span>
          {game.official && <span style={{ ...tileLabelStyle, color: LABEL_GREEN }}>Ofiziala</span>}
        </div>
        {discount && <DiscountBadge discount={discount} />}
      </div>
    </Focusable>
  );
}

function UnownedGamesSection({ games }: { games: LocalizedGame[] }) {
  return (
    <div style={{ padding: "16px 12px 48px" }}>
      <style>{`
        .ez13-unowned-tile { transition: transform 0.15s ease-out; transform-origin: center; }
        .ez13-unowned-tile.gpfocus, .ez13-unowned-tile:hover { transform: scale(1.06); z-index: 1; }
      `}</style>
      <Focusable
        flow-children="grid"
        style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: "20px" }}
      >
        {games.map(g => <UnownedGameTile key={steamIdOf(g)} game={g} />)}
      </Focusable>
    </div>
  );
}

// Builds the new tab list with the "Euskaraz" tab injected. Pure logic, no
// hooks: safe to skip entirely (guard) when the feature is disabled.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function injectEuskarazTab(result: any, deps: any[]): any {
  if (!Array.isArray(result)) return result;

  // Detect [tabsArray, ...rest] tuple or legacy direct array
  let tabs: any[];
  let isTuple = false;
  let tupleRest: any[] = [];

  if (
    result.length >= 2 &&
    Array.isArray(result[0]) &&
    result[0].length > 0 &&
    result[0][0]?.id &&
    result[0][0]?.content
  ) {
    tabs = result[0];
    isTuple = true;
    tupleRest = result.slice(1);
  } else if (result.length > 0 && result[0]?.id && result[0]?.content) {
    tabs = result;
  } else {
    return result;
  }

  // Idempotency: never splice our tab twice
  if (tabs.some((t: any) => t?.id === "ezdeck13-euskaraz" || t?.id === "ezdeck13-unowned")) return result;

  // Need API data to build the collection
  if (localizedGamesMap.size === 0) return result;

  // Config: hide Euskaraz section
  if (!pluginConfig.showEuskarazSection) return result;

  // Use AllGames as template to extract the TabAppGrid component. Other
  // plugins may remove it: Unifideck hides Steam's default tabs (AllGames,
  // Installed…) and puts its own in their place. Its tabs are built the same
  // way (TabContext.Provider > TabAppGrid), so any tab holding Steam's grid
  // will do as a template.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const findGrid = (content: any) => findInReactTree(
    content,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (elt: any) => elt?.type?.toString?.().includes("Library_FilteredByHeader"),
  )?.type;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tabTemplate = tabs.find((t: any) => t?.id === "AllGames")
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ?? tabs.find((t: any) => t?.content && findGrid(t.content));
  if (!tabTemplate) return result;

  if (!cachedTabAppGrid) cachedTabAppGrid = findGrid(tabTemplate.content);
  if (!cachedTabAppGrid) return result;

  const TabAppGrid = cachedTabAppGrid;
  const TabContext = (tabTemplate.content.type as any)?._context;
  const [eSortBy, setSortBy, showSortingContextMenu] = deps;
  // Find the app filter by shape, never by position: Steam reorders these deps
  // between client builds (it moved from index 6 to 7 in mid-2026).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const collectionsAppFilterGamepad = deps.find((d: any) => typeof d?.Matches === "function");

  const collection = buildEuskarazCollection();
  const unowned = getUnownedGames();
  if (collection.allApps.length === 0 && unowned.length === 0) return result;

  const withContext = (label: string, node: any) => TabContext
    ? <TabContext.Provider value={{ label }}>{node}</TabContext.Provider>
    : node;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const newTabs: any[] = [];

  if (collection.allApps.length > 0) {
    newTabs.push({
      title: "Euskaraz",
      id: "ezdeck13-euskaraz",
      // Inherit the AllGames footer (button hints, menu callbacks); an empty
      // object makes Steam's gamepad tab strip skip the tab.
      footer: { ...(tabTemplate.footer ?? {}) },
      content: withContext("Euskaraz", (
        <SafeBoundary feature="library">
          <GridTileLabels>
            <TabAppGrid
              collection={collection}
              setSortBy={setSortBy}
              eSortBy={eSortBy}
              showSortingContextMenu={showSortingContextMenu}
            />
          </GridTileLabels>
        </SafeBoundary>
      )),
      renderTabAddon: () => guard("library", "tabAddon", null, () => {
        let count: number;
        try { count = collection.GetAppCountWithToolsFilter(collectionsAppFilterGamepad); }
        catch { count = collection.visibleApps.length; }
        // Not-installed hidden: "installed / owned"; otherwise just the count
        const label = pluginConfig.euskarazShowNotInstalled ? `${count}` : `${count} / ${collection.ownedCount}`;
        return <span className={gamepadTabbedPageClasses?.TabCount || ""}>{label}</span>;
      }),
    });
  }

  if (unowned.length > 0) {
    newTabs.push({
      title: "Erosi gabeak euskaraz",
      id: "ezdeck13-unowned",
      footer: { ...(tabTemplate.footer ?? {}) },
      content: withContext("Erosi gabeak euskaraz", (
        <SafeBoundary feature="library">
          <UnownedGamesSection games={unowned} />
        </SafeBoundary>
      )),
      renderTabAddon: () => guard("library", "tabAddon", null, () =>
        <span className={gamepadTabbedPageClasses?.TabCount || ""}>{unowned.length}</span>),
    });
  }

  const favIdx = tabs.findIndex((t: any) => t?.id === "Favorites");
  const insertAt = favIdx >= 0 ? favIdx + 1 : tabs.length;
  const merged = [...tabs.slice(0, insertAt), ...newTabs, ...tabs.slice(insertAt)];
  return isTuple ? [merged, ...tupleRest] : merged;
}

// IMPORTANT: the handlers below run inside Steam's library components and call
// React hooks. Hook calls must happen identically on every render, so they are
// never skipped; only the non-hook logic is wrapped with attempt()/guard().
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function patchLibrary(): any {
  return routerHook.addPatch("/library", (props: any) => attempt("library", "routePatch", props, () => {
    afterPatch(props.children, "type", (_: any[], ret1: any) => {
      if (!ret1?.type) return ret1;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let innerPatch: any;
      let memoCache: any;

      useEffect(() => {
        return () => { try { if (innerPatch) innerPatch.unpatch(); } catch {} };
      });

      attempt("library", "patchRet1", undefined, () => afterPatch(ret1, "type", (_: any[], ret2: any) => attempt("library", "patchRet2", ret2, () => {
        if (!ret2?.type) return ret2;

        if (memoCache) {
          ret2.type = memoCache;
        } else {
          const origMemoComponent = ret2.type.type;
          // Newer Steam builds can leave `.type.type` empty on some render
          // paths; wrapping it would end up calling undefined(...args).
          if (typeof origMemoComponent !== "function") return ret2;
          wrapReactType(ret2);

          innerPatch = replacePatch(ret2.type, "type", (args: any[]) => {
            // Grab React's current dispatcher to intercept useMemo
            const hooks = attempt("library", "getDispatcher", null, () =>
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              (window.SP_REACT as any)
                ?.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED
                ?.ReactCurrentDispatcher?.current ||
              Object.values(
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (window.SP_REACT as any)
                  ?.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE || {},
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              ).find((p: any) => (p as any)?.useEffect));

            if (!hooks?.useMemo) return origMemoComponent(...args);

            const realUseMemo = hooks.useMemo;
            const realUseState = hooks.useState;
            const realUseEffect = hooks.useEffect;

            // Subscribe to config / safety changes so the tab updates live
            let configVer = 0;
            if (realUseState && realUseEffect) {
              const [ver, setVer] = realUseState(0);
              configVer = ver;
              realUseEffect(() => {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const cb = () => { try { setVer((v: any) => v + 1); } catch {} };
                configListeners.add(cb);
                const offSafety = onSafetyChange(cb);
                return () => { configListeners.delete(cb); offSafety(); };
              }, []);
            }

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const fakeUseMemo = (fn: () => any, deps: any[]) => {
              return realUseMemo(() => {
                const result = fn(); // Steam's own computation: not ours to catch
                return guard("library", "injectTab", result, () => injectEuskarazTab(result, deps));
              }, [...deps, configVer]);
            };

            hooks.useMemo = fakeUseMemo;
            try {
              return origMemoComponent(...args);
            } finally {
              // Always restore, otherwise every component in Steam would keep using our fake useMemo
              hooks.useMemo = realUseMemo;
            }
          });

          memoCache = ret2.type;
        }

        return ret2;
      })));

      return ret1;
    });

    return props;
  }));
}

// --- Safety notice (sidebar) ---

function SafetyNotice() {
  const [list, setList] = useState(getDisabledFeatures);
  useEffect(() => onSafetyChange(() => setList(getDisabledFeatures())), []);
  if (list.length === 0) return null;
  return (
    <PanelSection title="Erroreak">
      <PanelSectionRow>
        <div style={{ color: "#ff6b6b", fontSize: "0.8em" }}>
          Errore bat gertatu da eta funtzio hauek desgaitu dira:
          <ul style={{ margin: "4px 0 0", paddingLeft: "16px" }}>
            {list.map(([f, msg]) => <li key={f}>{FEATURE_LABELS[f]}: <span style={{ opacity: 0.7 }}>{msg}</span></li>)}
          </ul>
        </div>
      </PanelSectionRow>
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={() => resetFeatures()}>Berriro gaitu</ButtonItem>
      </PanelSectionRow>
    </PanelSection>
  );
}

function PanelFallback() {
  return (
    <PanelSection title="Ez Deck 13">
      <PanelSectionRow>
        <div style={{ color: "#ff6b6b", fontSize: "0.85em" }}>
          Errore bat gertatu da panela erakustean.
        </div>
      </PanelSectionRow>
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={() => resetFeatures()}>Berriro saiatu</ButtonItem>
      </PanelSectionRow>
    </PanelSection>
  );
}

function SafeContent() {
  return (
    <>
      <SafeBoundary feature="panel" fallback={<PanelFallback />}>
        <Content />
      </SafeBoundary>
      <SafeBoundary feature="core">
        <SafetyNotice />
      </SafeBoundary>
    </>
  );
}

// --- After an update: ask for a Steam restart ---
// The update reloads the plugin while Steam keeps running, and the library
// patch only hooks in when Steam builds the library page: until Steam
// restarts, the "Euskaraz" and "Erosi gabeak" tabs stay missing.

function askSteamRestart(): void {
  attempt("core", "askSteamRestart", undefined, () => {
    showModal(
      <ConfirmModal
        strTitle="Berrabiarazi Steam aldaketak aplikatzeko"
        strDescription="Ez Deck 13 pluginaren eguneratzeak dakartzan aldaketak aplikatzeko Steam berrabiarazi beharra dago. Orain berrabiarazi?"
        strOKButtonText="Berrabiarazi orain"
        strCancelButtonText="Utzi"
        onOK={() => attempt("core", "restartSteam", undefined, () =>
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (window as any).SteamClient.User.StartRestart(false))}
      />,
    );
  });
}

// --- Plugin entry ---

export default definePlugin(() => {
  // Each setup step is isolated: if one fails, the others (and Steam) keep working.
  const libraryPatch = attempt("library", "addPatch", null, () => patchLibrary());
  const gameDetailsPatch = attempt("badge", "addPatch", null, () => patchGameDetailsRoute());
  loadHostPlatform(); // ready before the first install popup opens
  attempt("core", "startUpdater", undefined, () =>
    startUpdater({ isEnabled: () => pluginConfig.autoUpdate, isBusy: isInstallBusy }));

  // Unifideck and Heroic integrations: each has its own safety feature, nothing else depends on them
  const offStoreIntegrations = storeIntegrations.map(integration => {
    const { feature } = integration;
    const onData = () => attempt(feature, "onData", undefined, () => onStoreData(integration));
    integration.configure({ isEnabled: () => pluginConfig[STORE_INTEGRATION_SETTINGS[feature]] });
    const offData = integration.onChange(onData);
    // After "Berriro gaitu" the integration starts again from fresh data
    let wasDisabled = isDisabled(feature);
    const offSafety = onSafetyChange(() => {
      const nowDisabled = isDisabled(feature);
      if (wasDisabled && !nowDisabled) integration.load(0).then(onData);
      wasDisabled = nowDisabled;
    });
    return () => { offData(); offSafety(); };
  });
  // Games installed or removed there while Steam runs (cheap: the backend
  // rereads the files only when they change)
  const storeInterval = setInterval(() => {
    if (!initTriggered) return;
    for (const integration of storeIntegrations) if (integration.isEnabled()) integration.load(0);
  }, 60000);

  // EmuDeck integration: its own safety feature, nothing else depends on it
  configureEmudeck({ isEnabled: () => pluginConfig.emudeckIntegration });
  const offEmudeck = onEmudeckChange(() => attempt("emudeck", "onData", undefined, onEmudeckData));
  // After "Berriro gaitu" the integration starts again from fresh data
  let edWasDisabled = isDisabled("emudeck");
  const offEdSafety = onSafetyChange(() => {
    const nowDisabled = isDisabled("emudeck");
    if (edWasDisabled && !nowDisabled) loadEmudeck(0).then(() => attempt("emudeck", "onData", undefined, onEmudeckData));
    edWasDisabled = nowDisabled;
  });
  // ROMs added (Steam ROM Manager), removed or patched while Steam runs (the
  // backend only hashes new or changed files). Not while a translation is
  // being installed: it may be patching a ROM right now.
  const edInterval = setInterval(() => {
    if (pluginConfig.emudeckIntegration && initTriggered && !isInstallBusy()) loadEmudeck(0);
  }, 60000);

  let initTriggered = false;
  // Sales start and end while the Deck runs (or sleeps) for days
  const discountInterval = setInterval(() => {
    if (initTriggered) refreshDiscounts();
  }, DISCOUNT_CHECK_MS);
  const interval = setInterval(() => {
    attempt("core", "initInterval", undefined, () => {
      if (!initTriggered) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const allApps: any[] = (window as any).appStore?.allApps ?? [];
        if (allApps.length > 0) {
          initTriggered = true;
          clearInterval(interval);
          initPlugin()
            .then(() => refreshDiscounts())
            .catch(e => reportError("core", e, "initPlugin"));
          announceVersion().then(updated => { if (updated) askSteamRestart(); });
        }
      }
    });
  }, 500);

  return {
    name: "Ez Deck 13",
    titleView: <div className={staticClasses.Title}>Ez Deck 13</div>,
    content: <SafeContent />,
    icon: <ImEllo />,
    onDismount() {
      try { clearInterval(interval); } catch {}
      try { clearInterval(storeInterval); } catch {}
      try { offStoreIntegrations.forEach(off => off()); } catch {}
      try { clearInterval(edInterval); } catch {}
      try { clearInterval(discountInterval); } catch {}
      try { offEmudeck(); offEdSafety(); } catch {}
      try { stopUpdater(); } catch {}
      try { endAllSteamLaunches(); } catch {}
      try { if (libraryPatch) routerHook.removePatch("/library", libraryPatch); } catch {}
      try { if (gameDetailsPatch) routerHook.removePatch("/library/app/:appid", gameDetailsPatch); } catch {}
      try { closeInstallPopup(); } catch {}
    },
  };
});
