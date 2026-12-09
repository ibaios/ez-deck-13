// Plugin self-update from the GitHub releases.
//
// The backend finds the newest release, downloads its zip and verifies it
// (size, SHA-256 from GitHub, zip integrity, plugin name and version). The
// zip is then installed by Decky Loader itself, exactly like "Install plugin
// from ZIP file": Decky checks the hash again, removes the old version and
// loads the new one, which unloads this instance (onDismount → stopUpdater).
//
// Decky asks for confirmation before any install ("loader/add_plugin_install_prompt").
// While our own request is pending we answer that prompt ourselves; if Decky's
// internals ever change so that we can't, its normal dialog is shown instead.

/* eslint-disable @typescript-eslint/no-explicit-any */

import { call, toaster } from "@decky/api";
import { useEffect, useState } from "react";

export type UpdatePhase =
  | "idle" | "checking" | "upToDate" | "available" | "downloading"
  | "installing" | "awaitingConfirm" | "error";

export interface UpdateState {
  phase: UpdatePhase;
  current?: string;
  version?: string;   // the newer version, when there is one
  busy?: boolean;     // update postponed: a translation is being installed
  error?: string;
}

interface CheckResult { ok: boolean; error?: string; current?: string; update?: { version: string } | null }
interface DownloadResult { ok: boolean; error?: string; path?: string; sha256?: string; name?: string; version?: string }

const FIRST_CHECK_DELAY_MS = 30_000;
const TICK_MS = 5 * 60_000;
const CHECK_INTERVAL_MS = 6 * 3600_000;
const ERROR_RETRY_MS = 3600_000;
const INSTALL_TYPE_UPDATE = 2; // Decky's InstallType.UPDATE
const PROMPT_EVENT = "loader/add_plugin_install_prompt";
const VERSION_KEY = "ezdeck13_version";

let state: UpdateState = { phase: "idle" };
const listeners = new Set<() => void>();
let running: Promise<UpdateState> | null = null;
let disposed = false;
let nextCheckAt = 0;
const toastedErrors = new Set<string>();

function setState(next: UpdateState): void {
  state = next;
  listeners.forEach(cb => { try { cb(); } catch {} });
}

export function getUpdateState(): UpdateState { return state; }

export function useUpdateState(): UpdateState {
  const [s, setS] = useState(state);
  useEffect(() => {
    const cb = () => setS(state);
    listeners.add(cb);
    return () => { listeners.delete(cb); };
  }, []);
  return s;
}

const deckyBackend = (): any => (window as any).DeckyBackend;

/**
 * While installing, answer Decky's confirmation prompt for this exact
 * plugin+version ourselves; any other prompt goes to Decky's own listeners.
 * Returns the confirm call (null if the prompt could not be intercepted) and
 * a function that restores Decky's listeners.
 */
function interceptInstallPrompt(name: string, version: string): { confirmed: () => Promise<unknown> | null; restore: () => void } {
  const backend = deckyBackend();
  const map: Map<string, Set<(...args: any[]) => any>> | undefined = backend?.eventListeners;
  if (!(map instanceof Map)) return { confirmed: () => null, restore: () => {} };

  let confirm: Promise<unknown> | null = null;
  const original = map.get(PROMPT_EVENT);
  const interceptor = (artifact: string, ver: string, requestId: string, ...rest: any[]) => {
    if (!confirm && artifact === name && ver === version) {
      confirm = backend.call("utilities/confirm_plugin_install", requestId);
      return;
    }
    original?.forEach(l => { try { l(artifact, ver, requestId, ...rest); } catch (e) { console.error(e); } });
  };
  map.set(PROMPT_EVENT, new Set([interceptor]));

  return {
    confirmed: () => confirm,
    restore: () => {
      if (!map.get(PROMPT_EVENT)?.has(interceptor)) return;
      if (original) map.set(PROMPT_EVENT, original);
      else map.delete(PROMPT_EVENT);
    },
  };
}

async function installWithDecky(dl: Required<Pick<DownloadResult, "path" | "sha256" | "name" | "version">>): Promise<UpdateState> {
  const backend = deckyBackend();
  if (typeof backend?.call !== "function") throw new Error("Decky Loaderren instalatzailea ez dago eskuragarri");

  const { confirmed, restore } = interceptInstallPrompt(dl.name, dl.version);
  try {
    // Decky emits the prompt before it replies, so it has been handled once this resolves
    await backend.call("utilities/install_plugin", `file://${dl.path}`, dl.name, dl.version, dl.sha256, INSTALL_TYPE_UPDATE);
  } finally {
    restore();
  }

  const confirm = confirmed();
  if (!confirm) return { phase: "awaitingConfirm", current: state.current, version: dl.version };

  setState({ phase: "installing", current: state.current, version: dl.version });
  await confirm;
  // On success Decky has already replaced (and dismounted) this instance.
  if (disposed) return state;
  throw new Error("Decky Loaderrek ez du eguneratzea instalatu (ikusi Deckyren erregistroak)");
}

/**
 * Check for a newer release and, if `install`, download, verify and install it.
 * Only one run at a time; a second call gets the running one.
 */
export function runUpdate(opts: { install: boolean; isBusy: () => boolean; auto?: boolean }): Promise<UpdateState> {
  if (running) return running;
  running = (async (): Promise<UpdateState> => {
    let target: string | undefined;
    try {
      setState({ ...state, phase: "checking", error: undefined, busy: undefined });
      const res = await call<[], CheckResult>("check_plugin_update");
      if (!res.ok) throw new Error(res.error || "Ezin izan da egiaztatu");
      const current = res.current;
      if (!res.update) return { phase: "upToDate", current };

      target = res.update.version;
      if (!opts.install) return { phase: "available", current, version: target };
      if (opts.isBusy()) return { phase: "available", current, version: target, busy: true };

      setState({ phase: "downloading", current, version: target });
      const dl = await call<[string], DownloadResult>("download_plugin_update", target);
      if (!dl.ok || !dl.path || !dl.sha256 || !dl.name || !dl.version) throw new Error(dl.error || "Deskargak huts egin du");
      if (opts.isBusy()) return { phase: "available", current, version: target, busy: true };

      if (opts.auto) {
        toaster.toast({ title: "Ez Deck 13 eguneratzen", body: `${current} → ${target} bertsioa instalatzen...`, duration: 5000 });
      }
      return await installWithDecky({ path: dl.path, sha256: dl.sha256, name: dl.name, version: dl.version });
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      console.error("[Ez Deck 13] Update failed:", e);
      if (opts.auto && !toastedErrors.has(target ?? "")) {
        toastedErrors.add(target ?? "");
        toaster.toast({ title: "Ez Deck 13: ezin izan da eguneratu", body: message, duration: 7000 });
      }
      return { phase: "error", current: state.current, version: target, error: message };
    }
  })().then(result => {
    running = null;
    if (!disposed) setState(result);
    return result;
  });
  return running;
}

let wake: (() => void) | null = null;

/** Check now instead of at the next scheduled time (e.g. auto-update just turned on). */
export function wakeUpdater(): void { wake?.(); }

/** Periodic automatic update: shortly after load, then every few hours. */
export function startUpdater(opts: { isEnabled: () => boolean; isBusy: () => boolean }): void {
  disposed = false;
  nextCheckAt = Date.now() + FIRST_CHECK_DELAY_MS;

  const tick = async () => {
    if (disposed || running || !opts.isEnabled() || Date.now() < nextCheckAt) return;
    const result = await runUpdate({ install: true, isBusy: opts.isBusy, auto: true });
    if (result.phase === "available" && result.busy) nextCheckAt = Date.now() + TICK_MS;
    else if (result.phase === "error") nextCheckAt = Date.now() + ERROR_RETRY_MS;
    else nextCheckAt = Date.now() + CHECK_INTERVAL_MS;
  };

  const first = setTimeout(tick, FIRST_CHECK_DELAY_MS + 1000);
  const interval = setInterval(tick, TICK_MS);
  stopFns.push(() => { clearTimeout(first); clearInterval(interval); });

  wake = () => {
    nextCheckAt = Math.min(nextCheckAt, Date.now());
    tick();
  };
}

const stopFns: (() => void)[] = [];

export function stopUpdater(): void {
  disposed = true;
  wake = null;
  stopFns.splice(0).forEach(f => { try { f(); } catch {} });
  listeners.clear();
}

/**
 * Once per load: learn the installed version. Resolves true if it changed
 * since the last load (the plugin was just updated), so the caller can ask
 * for a Steam restart.
 *
 * The backend keeps the last seen version on disk and reports a change only
 * once. localStorage is not reliable for this: Chromium writes it lazily, and
 * a quick Steam restart could lose the write, so the prompt came back after
 * the restart. The old localStorage value is sent only as a fallback for the
 * first run after updating from a version that still used it.
 */
export async function announceVersion(): Promise<boolean> {
  try {
    let fallback = "";
    try { fallback = localStorage.getItem(VERSION_KEY) ?? ""; } catch {}
    const info = await call<[string], { ok: boolean; version?: string; changed?: boolean }>(
      "consume_version_change", fallback);
    const current = info?.version;
    if (!current) return false;
    if (state.phase === "idle") setState({ ...state, current });
    try { localStorage.setItem(VERSION_KEY, current); } catch {}
    return !!info.changed;
  } catch (e) {
    console.error("[Ez Deck 13] consume_version_change failed:", e);
    return false;
  }
}
