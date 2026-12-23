// Steam store discounts for translated games the user hasn't bought.
//
// Prices come from the store's public appdetails API: with
// filters=price_overview it answers for many App IDs in one request. Steam's
// UI can't call the store itself (CORS), so the request goes through Decky
// (fetchNoCors). The price is in the currency of the country Steam sees the
// request coming from: the Deck's own connection.

import { fetchNoCors } from "@decky/api";

export interface Discount {
  /** 1–100 */
  percent: number;
  /** Final price, ready to show: "7,39 €" (EUR), else as Steam writes it */
  price: string;
}

const SEEN_KEY = "ezdeck13_discounts_seen";
// App IDs per request: keeps the URL short
const CHUNK = 100;

// Steam App ID -> its current discount (only discounted games)
let discounts = new Map<string, Discount>();
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach(cb => { try { cb(); } catch (e) { console.error("[Ez Deck 13] discounts listener:", e); } });
}

export function getDiscount(steamId: string): Discount | undefined {
  return discounts.get(steamId);
}

export function onDiscountsChange(cb: () => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

/** Forget the discounts (setting switched off): the badges go away. */
export function clearDiscounts(): void {
  if (discounts.size === 0) return;
  discounts = new Map();
  notify();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function formatPrice(p: any): string {
  if (p.currency === "EUR" && Number.isFinite(p.final)) {
    return `${(p.final / 100).toFixed(2).replace(".", ",")} €`;
  }
  return String(p.final_formatted ?? "");
}

/**
 * Asks the store for the discounts of these games and keeps them. Returns
 * them, or null if any request failed (the previous discounts are kept).
 */
export async function loadDiscounts(steamIds: string[]): Promise<Map<string, Discount> | null> {
  const ids = Array.from(new Set(steamIds.filter(id => /^\d+$/.test(id))));
  const found = new Map<string, Discount>();
  try {
    for (let i = 0; i < ids.length; i += CHUNK) {
      const chunk = ids.slice(i, i + CHUNK);
      const url = `https://store.steampowered.com/api/appdetails?appids=${chunk.join(",")}&filters=price_overview`;
      const resp = await fetchNoCors(url, { method: "GET" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const json: Record<string, any> = await resp.json();
      for (const id of chunk) {
        // Free and unreleased games have no price_overview (data is [])
        const p = json?.[id]?.success ? json[id].data?.price_overview : undefined;
        const percent = Number(p?.discount_percent);
        if (!p || !(percent > 0)) continue;
        found.set(id, { percent, price: formatPrice(p) });
      }
    }
  } catch (e) {
    console.warn("[Ez Deck 13] Could not read store discounts:", e);
    return null;
  }
  discounts = found;
  notify();
  return found;
}

/**
 * The games in `current` whose discount is new since the last call: they
 * weren't discounted then, or now have a bigger discount. Remembers `current`
 * for next time, so a discount that ends and comes back counts as new again.
 */
export function takeNewDiscounts(current: Map<string, Discount>): string[] {
  let seen: Record<string, number> = {};
  try { seen = JSON.parse(localStorage.getItem(SEEN_KEY) || "{}") ?? {}; } catch {}
  const fresh: string[] = [];
  const next: Record<string, number> = {};
  for (const [id, d] of current) {
    next[id] = d.percent;
    if (!(Number(seen[id]) >= d.percent)) fresh.push(id);
  }
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(next)); } catch {}
  return fresh;
}

/** "Garbitu datuak": every current discount will count as new again. */
export function forgetSeenDiscounts(): void {
  try { localStorage.removeItem(SEEN_KEY); } catch {}
}
