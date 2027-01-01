// Integrations with the programs that add games from other stores (Epic, GOG,
// itch.io…) to Steam's library as non-Steam shortcuts:
//  - Unifideck, another Decky plugin: it adds the user's whole library.
//  - Heroic Games Launcher: only installed games, and only those the user
//    chose to add. Its library also has the games without a shortcut.
//
// Kept apart from the rest of the plugin and from each other: each one has its
// own setting and its own safety-net feature. If one fails, only that one is
// switched off; Steam games and the other keep working as before. Without the
// program installed, or with the setting off, it reports "no games".

import { call } from "@decky/api";
import { isDisabled, reportError } from "./safety";

/** An integration's safety-net feature, which also names it in the code */
export type StoreFeature = "unifideck" | "heroic";

/** A game of a store: installed or not, with a Steam shortcut or not */
export interface LibraryGame {
  /** Store key as our API names it in storeIds: "gog", "epic", "itchio" */
  store: string;
  /** The game's id in that store, as our API writes it */
  storeGameId: string;
  installed: boolean;
}

/** A game with a Steam shortcut. `installed`: through the program itself. */
export interface StoreGame extends LibraryGame {
  /** The shortcut's app id, as Steam's UI uses it (unsigned, ≥ 2^31) */
  appId: string;
  title: string;
  installPath: string | null;
}

interface LibraryResponse {
  ok: boolean;
  present?: boolean;
  shortcuts?: number;
  games?: StoreGame[];
  /** Heroic only: every game owned */
  library?: LibraryGame[];
  /** Heroic only: the stores it can have games from */
  stores?: string[];
  error?: string;
}

export const STORE_LABELS: Record<string, string> = {
  steam: "Steam",
  gog: "GOG",
  epic: "Epic Games",
  itchio: "itch.io",
};

const ALL_STORES = ["itchio", "gog", "epic"];

/** Non-Steam shortcuts have the top bit of their 32-bit app id set. */
export function isShortcutAppId(appId: string): boolean {
  const n = Number(appId);
  return Number.isFinite(n) && n >= 0x80000000;
}

function isLibraryGame(g: unknown): g is LibraryGame {
  const x = g as LibraryGame;
  return !!x && typeof x.store === "string" && typeof x.storeGameId === "string" && typeof x.installed === "boolean";
}

function isStoreGame(g: unknown): g is StoreGame {
  return isLibraryGame(g) && typeof (g as StoreGame).appId === "string";
}

export class StoreIntegration {
  private isEnabledCb: () => boolean = () => false;
  private present: boolean | null = null; // null: not asked yet
  private shortcutCount = 0;
  private games = new Map<string, StoreGame>();
  private library: LibraryGame[] = [];
  private stores: string[] = ALL_STORES;
  private snapshot = "";
  private loadPromise: Promise<void> | null = null;
  private lastLoadAt = 0;
  private listeners = new Set<() => void>();

  /** `method`: the backend method that reads the program's games. */
  constructor(readonly feature: StoreFeature, readonly name: string, private method: string) {}

  private notify(): void {
    this.listeners.forEach(cb => { try { cb(); } catch (e) { reportError(this.feature, e, "listener"); } });
  }

  /** `isEnabled`: the user's setting for the integration. */
  configure(opts: { isEnabled: () => boolean }): void {
    this.isEnabledCb = opts.isEnabled;
  }

  /** Called when the integration's data (or its on/off state) changes. */
  onChange(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => { this.listeners.delete(cb); };
  }

  isEnabled(): boolean {
    return this.isEnabledCb();
  }

  /** Is the program installed? null until known. */
  isPresent(): boolean | null {
    return this.present;
  }

  /** In use: program installed, setting on, and no error so far. */
  isActive(): boolean {
    return this.present === true && this.isUsable();
  }

  /** Like isActive, but also true while it isn't known if the program is installed. */
  isUsable(): boolean {
    return this.present !== false && this.isEnabledCb() && !isDisabled(this.feature);
  }

  /** Games with a shortcut, as the backend counts them, installed or not */
  getShortcutCount(): number {
    return this.shortcutCount;
  }

  /** Games by shortcut app id; empty when the integration is not active. */
  getGames(): Map<string, StoreGame> {
    return this.isActive() ? this.games : new Map();
  }

  /** Every game known to be owned, with a shortcut or not; empty when not active. */
  getLibrary(): LibraryGame[] {
    return this.isActive() ? [...this.games.values(), ...this.library] : [];
  }

  /** Stores the proga1cd44ram can have games from; empty when not active. */
  getStores(): string[] {
    return this.isActive() ? this.stores : [];
  }

  /**
   * Read the program's games again (through our backend), unless the last read
   * is younger than `maxAgeMs`. Never rejects: a failure disables the
   * integration through the safety net.
   */
  load(maxAgeMs = 0): Promise<void> {
    if (isDisabled(this.feature)) return Promise.resolve();
    if (this.loadPromise) return this.loadPromise;
    if (maxAgeMs > 0 && this.present !== null && Date.now() - this.lastLoadAt < maxAgeMs) return Promise.resolve();
    this.loadPromise = (async () => {
      try {
        const res = await call<[], LibraryResponse>(this.method);
        if (!res?.ok) throw new Error(res?.error || `${this.method}: erantzun okerra`);
        const nextPresent = res.present === true;
        const list = (Array.isArray(res.games) ? res.games : []).filter(isStoreGame);
        const library = (Array.isArray(res.library) ? res.library : []).filter(isLibraryGame);
        const stores = Array.isArray(res.stores) ? res.stores : ALL_STORES;
        const nextSnapshot = JSON.stringify([nextPresent, list, library, stores]);
        this.lastLoadAt = Date.now();
        this.shortcutCount = typeof res.shortcuts === "number" ? res.shortcuts : list.length;
        if (nextSnapshot === this.snapshot && this.present !== null) return;
        this.snapshot = nextSnapshot;
        this.present = nextPresent;
        this.games = new Map(list.map(g => [g.appId, g]));
        this.library = library;
        this.stores = stores;
        this.notify();
      } catch (e) {
        reportError(this.feature, e, "load");
        this.notify(); // the integration just went off: drop its games everywhere
      } finally {
        this.loadPromise = null;
      }
    })();
    return this.loadPromise;
  }

  /** The setting was switched on or off: reload and tell everyone. */
  settingChanged(): void {
    if (this.isEnabledCb()) this.load(0).then(() => this.notify());
    else this.notify();
  }
}

export const storeIntegrations: StoreIntegration[] = [
  new StoreIntegration("unifideck", "Unifideck", "get_unifideck_library"),
  new StoreIntegration("heroic", "Heroic", "get_heroic_library"),
];

/** Read them all again (see StoreIntegration.load). Never rejects. */
export async function loadStoreIntegrations(maxAgeMs = 0): Promise<void> {
  await Promise.all(storeIntegrations.map(i => i.load(maxAgeMs)));
}
