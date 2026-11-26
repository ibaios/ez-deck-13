// Launch a program through Steam as a temporary non-Steam shortcut.
//
// In Gaming Mode, gamescope only shows windows of apps that Steam launched, so a
// GUI installer started directly by the backend stays invisible. Launching it
// via a shortcut gives it its own gamescope session, in front, with input.
//
// Based on Unifideck's temp-shortcut.ts:
//  - AddShortcut (not writing shortcuts.vdf) so Steam can launch it right away
//  - never remove the shortcut while the app runs: that kills its window
//  - ignore "stopped" notifications until "running" has been seen

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface SteamLaunch {
  appId: number;
  gameId: string;
  sawRunning: boolean;
  stopped: boolean;
  ended: boolean;
  unregister: () => void;
}

const steamApps = (): any => (window as any).SteamClient?.Apps;
const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

const activeLaunches = new Set<SteamLaunch>();

export function canLaunchViaSteam(): boolean {
  const a = steamApps();
  return typeof a?.AddShortcut === "function" && typeof a?.RunGame === "function" && typeof a?.RemoveShortcut === "function";
}

function readGameId(appId: number): string | null {
  try {
    const gid = (window as any).appStore?.m_mapApps?.get?.(appId >>> 0)?.gameid;
    return typeof gid === "string" && gid.length > 0 ? gid : null;
  } catch { return null; }
}

function computedGameId(appId: number): string {
  return ((BigInt(appId >>> 0) << 32n) | 0x02000000n).toString();
}

/** Picks a Proton compatibility tool name: Proton Experimental if available,
 *  otherwise the first Proton Steam offers for this app. */
async function pickProtonTool(appId: number): Promise<string> {
  const fallback = "proton_experimental";
  try {
    const tools: any[] = (await steamApps()?.GetAvailableCompatTools?.(appId)) ?? [];
    const names = tools.map(t => String(t?.strToolName ?? "")).filter(Boolean);
    if (names.includes(fallback)) return fallback;
    return names.find(n => /proton/i.test(n)) ?? fallback;
  } catch { return fallback; }
}

export interface LaunchOptions {
  /** Steam launch options for the shortcut, e.g. `"/path/wrapper.sh" %command%` */
  launchOptions?: string;
  /** Run the shortcut's target (a Windows .exe) through Proton */
  proton?: boolean;
}

/** Creates the shortcut and starts it. Throws if Steam refuses. */
export async function launchViaSteam(name: string, exePath: string, startDir: string, opts: LaunchOptions = {}): Promise<SteamLaunch> {
  const a = steamApps();
  const appId = await a.AddShortcut(name, exePath, startDir, opts.launchOptions ?? "");
  if (typeof appId !== "number" || appId <= 0) throw new Error(`AddShortcut-ek ez du appId baliodunik itzuli (${appId})`);
  try { a.SetShortcutName?.(appId, name); } catch {}
  if (opts.launchOptions) {
    try { a.SetAppLaunchOptions?.(appId, opts.launchOptions); } catch {}
  }
  if (opts.proton) {
    if (typeof a.SpecifyCompatTool !== "function") {
      try { a.RemoveShortcut?.(appId); } catch {}
      throw new Error("Steam-ek ez du SpecifyCompatTool eskaintzen (Proton)");
    }
    a.SpecifyCompatTool(appId, await pickProtonTool(appId));
  }

  // Wait for Steam to register the shortcut's gameid (needed by RunGame)
  let gameId: string | null = null;
  for (let t = 0; t < 5000 && !gameId; t += 250) {
    await sleep(250);
    gameId = readGameId(appId);
  }

  const launch: SteamLaunch = {
    appId,
    gameId: gameId ?? computedGameId(appId),
    sawRunning: false,
    stopped: false,
    ended: false,
    unregister: () => {},
  };

  try {
    const sub = (window as any).SteamClient?.GameSessions?.RegisterForAppLifetimeNotifications?.((n: any) => {
      try {
        if ((n?.unAppID >>> 0) !== (appId >>> 0)) return;
        if (n.bRunning) launch.sawRunning = true;
        else if (launch.sawRunning) launch.stopped = true;
      } catch {}
    });
    launch.unregister = () => { try { sub?.unregister?.(); } catch {} };
  } catch {}

  activeLaunches.add(launch);
  try {
    a.RunGame(launch.gameId, "", -1, 100);
  } catch (e) {
    await endSteamLaunch(launch);
    throw e;
  }
  return launch;
}

const endPromises = new WeakMap<SteamLaunch, Promise<void>>();

/** Stops the app if still running, then removes the shortcut. Idempotent:
 *  later calls return the same promise, which settles when it is really over. */
export function endSteamLaunch(launch: SteamLaunch, waitMs = 5000): Promise<void> {
  const pending = endPromises.get(launch);
  if (pending) return pending;
  launch.ended = true;
  const p = doEndSteamLaunch(launch, waitMs);
  endPromises.set(launch, p);
  return p;
}

async function doEndSteamLaunch(launch: SteamLaunch, waitMs: number): Promise<void> {
  const a = steamApps();
  try {
    for (let t = 0; t < waitMs && launch.sawRunning && !launch.stopped; t += 250) await sleep(250);
    if (!launch.stopped) {
      try { a?.TerminateApp?.(launch.gameId, false); } catch {}
      for (let t = 0; t < 5000 && launch.sawRunning && !launch.stopped; t += 250) await sleep(250);
    }
  } finally {
    try { a?.RemoveShortcut?.(launch.appId); } catch {}
    launch.unregister();
    activeLaunches.delete(launch);
  }
}

/** For plugin unload: remove every temporary shortcut immediately. */
export function endAllSteamLaunches(): void {
  for (const l of Array.from(activeLaunches)) endSteamLaunch(l, 0).catch(() => {});
}
