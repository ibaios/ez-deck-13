// Integration with Unifideck, another Decky plugin that adds games from other
// stores (Epic, GOG, itch.io…) to Steam's library as non-Steam shortcuts.
//
// Kept apart from the rest of the plugin: it has its own safety-net feature
// ("unifideck"). If anything here fails, only the integration is switched
// off; Steam games keep working as before. Without Unifideck installed, or
// with the setting off, everything here reports "no games".

import { call } from "@decky/api";
import { isDisabled, reportError } from "./safety";

export interface UnifideckGame {
  /** The shortcut's app id, as Steam's UI uses it (unsigned, ≥ 2^31) */
  appId: string;
  /** Store key as our API names it in storeIds: "gog", "epic", "itchio" */
  store: string;
  /** The game's id in that store, as our API writes it */
  storeGameId: string;
  title: string;
  /** Installed through Unifideck (it has a games.map entry) */
  installed: boolean;
  installPath: string | null;
}

interface LibraryResponse {
  ok: boolean;
  present?: boolean;
  shortcuts?: number;
  games?: UnifideckGame[];
  error?: string;
}

export const STORE_LABELS: Record<string, string> = {
  steam: "Steam",
  gog: "GOG",
  epic: "Epic Games",
  itchio: "itch.io",
};

let isEnabledCb: () => boolean = () => false;
let present: boolean | null = null; // null: not asked yet
let shortcutCount = 0;
let games = new Map<string, UnifideckGame>();
let snapshot = "";
let loadPromise: Promise<void> | null = null;
let lastLoadAt = 0;
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach(cb => { try { cb(); } catch (e) { reportError("unifideck", e, "listener"); } });
}

/** `isEnabled`: the user's setting for the integration. */
export function configureUnifideck(opts: { isEnabled: () => boolean }): void {
  isEnabledCb = opts.isEnabled;
}

/** Called when the integration's data (or its on/off state) changes. */
export function onUnifideckChange(cb: () => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

/** Is the Unifideck plugin installed? null until known. */
export function isUnifideckPresent(): boolean | null {
  return present;
}

/** Unifideck games our API can match (stores it knows), installed or not */
export function getUnifideckShortcutCount(): number {
  return shortcutCount;
}

/** Integration in use: Unifideck installed, setting on, and no error so far. */
export function isUnifideckActive(): boolean {
  return present === true && isEnabledCb() && !isDisabled("unifideck");
}

/** Unifideck's games by shortcut app id; empty when the integration is not active. */
export function getUnifideckGames(): Map<string, UnifideckGame> {
  return isUnifideckActive() ? games : new Map();
}

/** Non-Steam shortcuts have the top bit of their 32-bit app id set. */
export function isShortcutAppId(appId: string): boolean {
  const n = Number(appId);
  return Number.isFinite(n) && n >= 0x80000000;
}

function isValidGame(g: unknown): g is UnifideckGame {
  const x = g as UnifideckGame;
  return !!x && typeof x.appId === "string" && typeof x.store === "string" &&
    typeof x.storeGameId === "string" && typeof x.installed === "boolean";
}

/**
 * Read Unifideck's library again (through our backend), unless the last read
 * is younger than `maxAgeMs`. Never rejects: a failure disables the
 * integration through the safety net.
 */
export function loadUnifideck(maxAgeMs = 0): Promise<void> {
  if (isDisabled("unifideck")) return Promise.resolve();
  if (loadPromise) return loadPromise;
  if (maxAgeMs > 0 && present !== null && Date.now() - lastLoadAt < maxAgeMs) return Promise.resolve();
  loadPromise = (async () => {
    try {
      const res = await call<[], LibraryResponse>("get_unifideck_library");
      if (!res?.ok) throw new Error(res?.error || "get_unifideck_library: erantzun okerra");
      const nextPresent = res.present === true;
      const list = (Array.isArray(res.games) ? res.games : []).filter(isValidGame);
      const nextSnapshot = JSON.stringify([nextPresent, list]);
      lastLoadAt = Date.now();
      shortcutCount = typeof res.shortcuts === "number" ? res.shortcuts : list.length;
      if (nextSnapshot === snapshot && present !== null) return;
      snapshot = nextSnapshot;
      present = nextPresent;
      games = new Map(list.map(g => [g.appId, g]));
      notify();
    } catch (e) {
      reportError("unifideck", e, "load");
      notify(); // the integration just went off: drop its games everywhere
    } finally {
      loadPromise = null;
    }
  })();
  return loadPromise;
}

/** The setting was switched on or off: reload and tell everyone. */
export function unifideckSettingChanged(): void {
  if (isEnabledCb()) loadUnifideck(0).then(notify);
  else notify();
}
