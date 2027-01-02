// The extra games list: a games JSON file (same format as the hub's lists) that
// the user adds by its URL in the settings. Its games are merged with the hub's.

import { fetchNoCors } from "@decky/api";

const TIMEOUT_MS = 30000;

/** The URL written by the user, cleaned up ("https://" added if there is no
 *  scheme), or null if it isn't a valid http(s) URL. */
export function parseListUrl(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname ? url.href : null;
  } catch { return null; }
}

// It isn't our data: fix or leave out what the rest of the plugin couldn't handle
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function cleanGame(g: any): any | null {
  if (!g || typeof g !== "object" || typeof g.id !== "string" || !g.id || typeof g.title !== "string") return null;
  const storeIds: Record<string, string> = {};
  for (const [store, id] of Object.entries(g.storeIds ?? {})) {
    if (id !== null && id !== "") storeIds[store] = String(id);
  }
  const game = {
    ...g,
    storeIds,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    installers: Array.isArray(g.installers) ? g.installers.filter((i: any) => typeof i?.url === "string")
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((i: any) => ({ ...i, altUrl: typeof i.altUrl === "string" ? i.altUrl : undefined })) : [],
    lastUpdated: typeof g.lastUpdated === "string" ? g.lastUpdated : "",
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (Array.isArray(g.roms)) game.roms = g.roms.filter((r: any) => typeof r?.system === "string" && typeof r?.crc32 === "string");
  else delete game.roms;
  const un = g.uninstaller;
  if (typeof un?.url === "string") {
    game.uninstaller = { ...un, altUrl: typeof un.altUrl === "string" ? un.altUrl : undefined,
      command: typeof un.command === "string" ? un.command : "" };
  } else delete game.uninstaller;
  return game;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function readList(url: string): Promise<any[]> {
  // Through Decky: the server may not send CORS headers
  const resp = await fetchNoCors(url, { method: "GET", cache: "no-store" });
  if (!resp.ok) throw new Error(`Zerbitzariaren errorea: ${resp.status}`);
  let json;
  try { json = await resp.json(); } catch { throw new Error("Fitxategia ez da JSON baliozkoa."); }
  // A plain list, or our API's response for a file ({success, data: [...]})
  const list = Array.isArray(json) ? json : json?.data;
  if (!Array.isArray(list)) throw new Error("Fitxategia ez da joko-zerrenda bat.");
  const games = list.map(cleanGame).filter(g => g !== null);
  if (list.length > 0 && games.length === 0) throw new Error("Zerrendako jokoek ez dute formatu egokia.");
  return games;
}

/** The games of the list at `url`. Throws (with a message for the user) if it can't be read. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function fetchExtraList(url: string): Promise<any[]> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      readList(url),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Zerbitzariak ez du erantzun.")), TIMEOUT_MS);
      }),
    ]);
  } finally { clearTimeout(timer); }
}
