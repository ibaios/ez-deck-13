// Integration with EmuDeck: console games (ROMs) that Steam ROM Manager added
// to Steam's library as non-Steam shortcuts, one per ROM.
//
// Kept apart from the rest of the plugin, like the Unifideck integration: it
// has its own safety-net feature ("emudeck"). If anything here fails, only
// the integration is switched off. Without EmuDeck installed, or with the
// setting off, everything here reports "no ROMs".
//
// A ROM is recognised by its CRC32 (No-Intro dumps; NES/SNES without the
// header, whatever header the file has), also
// inside a .zip/.7z. A translation is an IPS/BPS patch: placed next to the ROM
// when RetroArch can apply it (soft), or applied to the ROM keeping the
// original next to it (hard), whose CRC32 then identifies the game. What was
// installed is remembered here (romInstalls), for uninstalling it.

import { call } from "@decky/api";
import { isDisabled, reportError } from "./safety";

export interface EmudeckRom {
  /** The shortcut's app id, as Steam's UI uses it (unsigned, ≥ 2^31) */
  appId: string;
  /** "nes", "snes", "gb", "gbc", "gba", "mastersystem", "gamegear", "megadrive", "n64", "nds" */
  system: string;
  /** Full path of the ROM file the shortcut launches (maybe a .zip/.7z) */
  romPath: string;
  /** "zip", "7z", or "" (an unpacked ROM) */
  archive: string;
  /** The ROM's name inside the archive ("" if unpacked) */
  inner: string;
  /** CRC32 of the ROM as it is now, without its header (NES/SNES); N64: in
   *  z64 byte order, whatever the file's order */
  crc32: string;
  /** Header bytes before the game data: NES 16, SNES 512 (copier), else 0 */
  header: number;
  /** The shortcut's name */
  title: string;
  /** "retroarch" or "" (another emulator, or unknown) */
  emulator: string;
  /** RetroArch core, e.g. "snes9x" */
  core: string;
  /** RetroArch can apply a patch placed next to the ROM */
  softpatch: boolean;
  /** Patch files next to the ROM, with its name (RetroArch applies them) */
  patchFiles: string[];
  /** CRC32 of the original ROM, when we patched it (kept as "<ROM>.ez13-orig") */
  original: { crc32: string } | null;
}

interface LibraryResponse {
  ok: boolean;
  present?: boolean;
  roms?: EmudeckRom[];
  error?: string;
}

export const SYSTEM_LABELS: Record<string, string> = {
  nes: "NES",
  snes: "SNES",
  gb: "Game Boy",
  gbc: "Game Boy Color",
  gba: "Game Boy Advance",
  mastersystem: "Master System",
  gamegear: "Game Gear",
  megadrive: "Mega Drive",
  n64: "Nintendo 64",
  nds: "Nintendo DS",
};

let isEnabledCb: () => boolean = () => false;
let present: boolean | null = null; // null: not asked yet
let roms = new Map<string, EmudeckRom>();
let snapshot = "";
let loadPromise: Promise<void> | null = null;
let lastLoadAt = 0;
let freshPromise: Promise<void> | null = null;
let dataReadAt = 0;
let romsRead = false; // the last read was with the setting on
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach(cb => { try { cb(); } catch (e) { reportError("emudeck", e, "listener"); } });
}

/** `isEnabled`: the user's setting for the integration. */
export function configureEmudeck(opts: { isEnabled: () => boolean }): void {
  isEnabledCb = opts.isEnabled;
}

/** Called when the integration's data (or its on/off state) changes. */
export function onEmudeckChange(cb: () => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

/** Is EmuDeck installed? null until known. */
export function isEmudeckPresent(): boolean | null {
  return present;
}

/** Integration in use: EmuDeck installed, setting on, and no error so far. */
export function isEmudeckActive(): boolean {
  return present === true && isEnabledCb() && !isDisabled("emudeck");
}

/** ROM shortcuts by app id; empty when the integration is not active. */
export function getEmudeckRoms(): Map<string, EmudeckRom> {
  return isEmudeckActive() ? roms : new Map();
}

function isValidRom(r: unknown): r is EmudeckRom {
  const x = r as EmudeckRom;
  return !!x && typeof x.appId === "string" && typeof x.system === "string" &&
    typeof x.romPath === "string" && typeof x.crc32 === "string" &&
    Array.isArray(x.patchFiles);
}

/**
 * Read the ROM shortcuts again (through our backend), unless the last read is
 * younger than `maxAgeMs`. With 0, the data is read after the call (a read
 * already running may predate a change just made: one more is queued). The
 * first read can be slow (every ROM is hashed once). Never rejects: a failure
 * disables the integration through the safety net.
 */
export function loadEmudeck(maxAgeMs = 0): Promise<void> {
  if (isDisabled("emudeck")) return Promise.resolve();
  if (loadPromise) {
    if (maxAgeMs > 0) return loadPromise;
    if (!freshPromise) freshPromise = loadPromise.then(() => { freshPromise = null; return loadEmudeck(0); });
    return freshPromise;
  }
  if (maxAgeMs > 0 && present !== null && Date.now() - lastLoadAt < maxAgeMs) return Promise.resolve();
  const startedAt = Date.now();
  loadPromise = (async () => {
    try {
      // Setting off: only ask whether EmuDeck is installed (no ROM is hashed)
      const enabled = isEnabledCb();
      const res = await call<[boolean], LibraryResponse>("get_emudeck_library", enabled);
      if (!res?.ok) throw new Error(res?.error || "get_emudeck_library: erantzun okerra");
      const nextPresent = res.present === true;
      const list = (Array.isArray(res.roms) ? res.roms : []).filter(isValidRom);
      const nextSnapshot = JSON.stringify([nextPresent, list]);
      lastLoadAt = Date.now();
      dataReadAt = startedAt;
      romsRead = enabled;
      if (nextSnapshot === snapshot && present !== null) return;
      snapshot = nextSnapshot;
      present = nextPresent;
      roms = new Map(list.map(r => [r.appId, r]));
      notify();
    } catch (e) {
      reportError("emudeck", e, "load");
      notify(); // the integration just went off: drop its games everywhere
    } finally {
      loadPromise = null;
    }
  })();
  return loadPromise;
}

/** When the current data started being read (ms): changes made later may be missing from it. */
export function emudeckDataReadAt(): number {
  return dataReadAt;
}

/** Have the ROMs been read? If not, an empty list says nothing about what the user has. */
export function areEmudeckRomsRead(): boolean {
  return isEmudeckActive() && romsRead;
}

/** The setting was switched on or off: reload and tell everyone. */
export function emudeckSettingChanged(): void {
  if (isEnabledCb()) loadEmudeck(0).then(notify);
  else notify();
}

// --- Installed translations ---

export interface RomInstall {
  /** The API game whose translation was installed */
  gameId: string;
  romPath: string;
  /** soft: patch next to the ROM; hard: ROM patched (original kept);
   *  script: an installer script changed the ROM (no uninstall) */
  method: "soft" | "hard" | "script";
  /** soft: the patch file we placed */
  patchFile: string;
  /** CRC32 of the ROM right after the install */
  crc32: string;
  /** When it was installed (ms) */
  at: number;
}

const ROM_INSTALLS_KEY = "ezdeck13_rom_installs";

/** Installed translations by shortcut app id. */
export function loadRomInstalls(): Record<string, RomInstall> {
  try {
    const data = JSON.parse(localStorage.getItem(ROM_INSTALLS_KEY) || "{}");
    return data && typeof data === "object" ? data : {};
  } catch { return {}; }
}

function saveRomInstalls(all: Record<string, RomInstall>): void {
  try { localStorage.setItem(ROM_INSTALLS_KEY, JSON.stringify(all)); } catch {}
}

export function saveRomInstall(appId: string, install: RomInstall): void {
  const all = loadRomInstalls();
  all[appId] = install;
  saveRomInstalls(all);
}

export function forgetRomInstall(appId: string): void {
  const all = loadRomInstalls();
  if (!(appId in all)) return;
  delete all[appId];
  saveRomInstalls(all);
}

/** Is our translation still there? (a soft patch can be deleted by hand,
 *  a hard one undone by restoring the ROM). Script installs can't be checked. */
export function romInstallPresent(install: RomInstall, rom: EmudeckRom): boolean {
  if (install.method === "soft") return rom.patchFiles.includes(install.patchFile);
  if (install.method === "hard") return rom.original !== null;
  return true;
}

/** Can the plugin undo this translation? */
export function canUninstallRom(install: RomInstall | undefined, rom: EmudeckRom): boolean {
  if (rom.original) return true; // we patched it: the original is kept
  return !!install && install.method === "soft" && rom.patchFiles.includes(install.patchFile);
}

/** Forget every installed translation ("Garbitu datuak"). */
export function clearRomInstalls(): void {
  try { localStorage.removeItem(ROM_INSTALLS_KEY); } catch {}
}
