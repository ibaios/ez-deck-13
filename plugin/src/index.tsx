import {
  ButtonItem,
  PanelSection,
  PanelSectionRow,
  staticClasses,
  Navigation,
} from "@decky/ui";
import { call, definePlugin, fetchNoCors, routerHook, toaster } from "@decky/api";
import { useState, useEffect, useRef } from "react";
import { ImEllo } from "react-icons/im";

const API_BASE = "https://ibaios.eus/ez-deck-13/api";

interface Installer {
  type: string;
  label: string;
  description: string;
  url: string;
  command: string;
  instructions: string;
  postInstallInstructions: string;
}

interface LocalizedGame {
  id: number;
  steamId: string;
  title: string;
  official: boolean;
  dlc: boolean;
  demo: boolean;
  author: string;
  instructions: string;
  installers: Installer[];
  lastUpdated: string;
}

interface RegistryEntry {
  id: number;
  steamId: string;
  lastUpdated: string;
  lastInstalled?: string;
  state: 'discovered' | 'installed' | 'updateAvailable' | 'missing';
}

const REGISTRY_KEY = 'ezdeck13_registry';

function loadRegistry(): Map<string, RegistryEntry> {
  try {
    const raw = localStorage.getItem(REGISTRY_KEY);
    if (!raw) return new Map();
    const arr: RegistryEntry[] = JSON.parse(raw);
    return new Map(arr.map((e: RegistryEntry) => [e.steamId, e]));
  } catch { return new Map(); }
}

function saveRegistry(reg: Map<string, RegistryEntry>): void {
  try {
    localStorage.setItem(REGISTRY_KEY, JSON.stringify(Array.from(reg.values())));
  } catch {}
}

// Map steamId -> full game data
const localizedGamesMap = new Map<string, LocalizedGame>();
let initPromise: Promise<void> | null = null;

const registryUpdateListeners = new Set<() => void>();
function notifyRegistryUpdate(): void { registryUpdateListeners.forEach(cb => cb()); }

// Module-level install progress (survives popup close/reopen)
interface InstallProgress {
  phase: 'downloading' | 'running' | 'done';
  result?: InstallResult;
  liveOutput?: string;
  jobId?: string;
}
const installProgress = new Map<string, InstallProgress>();
const installProgressListeners = new Map<string, Set<() => void>>();
const cancelFlags = new Map<string, boolean>();

function setInstallProgress(steamId: string, progress: InstallProgress | null): void {
  if (progress === null) installProgress.delete(steamId);
  else installProgress.set(steamId, progress);
  installProgressListeners.get(steamId)?.forEach(cb => cb());
}

function subscribeInstall(steamId: string, cb: () => void): () => void {
  if (!installProgressListeners.has(steamId)) installProgressListeners.set(steamId, new Set());
  installProgressListeners.get(steamId)!.add(cb);
  return () => { installProgressListeners.get(steamId)?.delete(cb); };
}

function cancelInstall(steamId: string): void {
  const jobId = installProgress.get(steamId)?.jobId;
  if (jobId) call<[string], { ok: boolean }>("cancel_job", jobId);
  cancelFlags.set(steamId, true);
  setInstallProgress(steamId, null);
}

// Call after each await in startInstaller. If cancelled, also resets state to idle.
function checkCancelled(steamId: string): boolean {
  if (!cancelFlags.get(steamId)) return false;
  cancelFlags.delete(steamId);
  setInstallProgress(steamId, null);
  return true;
}

const COLLECTION_NAME = "Euskarazkoak";

function createOrUpdateCollection(steamIds: string[]): void {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const collectionStore = (window as any).collectionStore;
    if (!collectionStore) return;
    const appIds = steamIds.map(id => parseInt(id, 10)).filter(id => !isNaN(id));

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const syncApps = (col: any): void => {
      try {
        const currentApps: number[] = Array.from(col.allApps ?? []);
        const toAdd = appIds.filter(id => !currentApps.includes(id));
        const toRemove = currentApps.filter(id => !appIds.includes(id));
        if (toAdd.length === 0 && toRemove.length === 0) return;
        if (toAdd.length > 0) col.AddApps?.(toAdd);
        if (toRemove.length > 0) col.RemoveApps?.(toRemove);
        col.Save?.();
      } catch {}
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const existing = (collectionStore.userCollections as any[])?.find((c: any) => c.displayName === COLLECTION_NAME);
    if (existing) {
      syncApps(existing);
    } else {
      // CreateCollection typically creates an empty collection; add apps after a tick
      collectionStore.CreateCollection?.(COLLECTION_NAME);
      setTimeout(() => {
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const newCol = (collectionStore.userCollections as any[])?.find((c: any) => c.displayName === COLLECTION_NAME);
          if (newCol) syncApps(newCol);
        } catch {}
      }, 1000);
    }
  } catch {}
}

function updateRegistryFromData(apiData: LocalizedGame[]): LocalizedGame[] {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allApps: any[] = (window as any).appStore?.allApps ?? [];
  const installedIds = new Set<string>(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    allApps.filter((app: any) => app.installed).map((app: any) => String(app.appid))
  );
  const foundGames = apiData.filter(g => installedIds.has(g.steamId));
  const apiGameIds = new Set(apiData.map(g => g.steamId));
  const reg = loadRegistry();
  const newTitles: string[] = [];
  const updatedTitles: string[] = [];
  for (const game of foundGames) {
    const existing = reg.get(game.steamId);
    if (!existing) {
      reg.set(game.steamId, { id: game.id, steamId: game.steamId, lastUpdated: game.lastUpdated, state: 'discovered' });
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
  for (const [, entry] of reg) {
    if (!apiGameIds.has(entry.steamId) && entry.state !== 'missing') entry.state = 'missing';
  }
  saveRegistry(reg);
  notifyRegistryUpdate();
  createOrUpdateCollection(apiData.map(g => g.steamId));
  if (newTitles.length > 0 && toaster) toaster.toast({ title: "Euskarazko joko berriak daude!", body: newTitles.join(', '), duration: 7000 });
  if (updatedTitles.length > 0 && toaster) toaster.toast({ title: "Joko batzuen itzulpenak eguneratu dira", body: updatedTitles.join(', '), duration: 7000 });
  return foundGames;
}

function initPlugin(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      try {
        const resp = await fetch(`${API_BASE}/data/games`, { cache: 'no-store' });
        if (!resp.ok) return;
        const json = await resp.json() as { success: boolean; data: LocalizedGame[] };
        if (!json.success) return;
        localizedGamesMap.clear();
        for (const game of json.data) localizedGamesMap.set(game.steamId, game);
        updateRegistryFromData(json.data);
      } catch {}
    })();
  }
  return initPromise;
}

function isGameInstalled(steamId: string): boolean {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allApps: any[] = (window as any).appStore?.allApps ?? [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return allApps.some((app: any) => String(app.appid) === steamId && app.installed);
}

// Shared state: module-level interval notifies the global badge component
let currentLocalizedSteamId: string | null = null;
let onGameChange: ((steamId: string | null) => void) | null = null;

// Global popup (sidebar-triggered): renders outside sidebar stacking context
let globalPopupGame: LocalizedGame | null = null;
let onGlobalPopupChange: ((game: LocalizedGame | null) => void) | null = null;

// --- Popup ---

const accent = "rgba(255, 155, 0, 1)";
const accentFaint = "rgba(255, 155, 0, 0.15)";
const accentBorder = "rgba(255, 155, 0, 0.45)";
const blueAccent = "rgb(0, 155, 255)";
const blueFaint = "rgba(0, 0, 55, 0.15)";
const blueBorder = "rgba(0, 255, 255, 0.45)";

type InstallPhase = 'idle' | 'downloading' | 'running' | 'done';

interface InstallResult {
  success: boolean;
  postInstallInstructions?: string;
  errorMsg?: string;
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

async function startInstaller(installer: Installer, steamId: string): Promise<void> {
  const current = installProgress.get(steamId);
  if (current && current.phase !== 'done') return; // already in progress

  setInstallProgress(steamId, { phase: 'downloading' });
  try {
    const cacheBustedUrl = `${installer.url}?_t=${Date.now()}`;
    const fetchResp = await fetchNoCors(cacheBustedUrl);
    if (!fetchResp.ok) {
      setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[DESKARGA] HTTP ${fetchResp.status}\nURL: ${installer.url}` } });
      return;
    }
    const buffer = await fetchResp.arrayBuffer();
    if (checkCancelled(steamId)) return;
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    }
    const b64 = btoa(binary);
    const filename = installer.url.split("/").pop() ?? "installer.sh";
    const dlResult = await call<[string, string], { ok: boolean; path?: string; error?: string }>("save_installer", filename, b64);
    if (checkCancelled(steamId)) return;
    if (!dlResult.ok) {
      setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[GORDETZEA] ${dlResult.error}` } });
      return;
    }
    const localPath = dlResult.path!;

    const gamePath = await call<[string], string | null>("get_game_install_path", steamId);
    if (checkCancelled(steamId)) return;
    if (installer.command.includes('$(gamedir)') && !gamePath) {
      setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[BIDEA] Jokoaren karpeta ez da aurkitu (steamId: ${steamId})` } });
      return;
    }

    const cwd = localPath.substring(0, localPath.lastIndexOf('/'));
    const safeGamePath = (gamePath ?? '').replace(/([^a-zA-Z0-9_./-])/g, '\\$1');
    const command = installer.command.replace(/\$\(gamedir\)/g, safeGamePath);

    setInstallProgress(steamId, { phase: 'running', liveOutput: '' });

    const startResult = await call<[string, string], { ok: boolean; job_id?: string; error?: string }>("start_command", command, cwd);
    if (checkCancelled(steamId)) return;
    if (!startResult.ok) {
      setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[EXEKUZIOA] ${startResult.error}\nKomandoa: ${command}\nKarpeta: ${cwd}` } });
      return;
    }

    const jobId = startResult.job_id!;
    // Poll until the job finishes
    while (true) {
      await new Promise<void>(r => setTimeout(r, 1000));
      if (checkCancelled(steamId)) { call<[string], { ok: boolean }>("cancel_job", jobId); break; }
      const status = await call<[string], { ok: boolean; done: boolean; returncode?: number | null; stdout?: string; stderr?: string; error?: string }>("get_job_status", jobId);
      if (checkCancelled(steamId)) { call<[string], { ok: boolean }>("cancel_job", jobId); break; }
      if (!status.ok) {
        setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[EXEKUZIOA] ${status.error}` } });
        break;
      }
      const rawOutput = [status.stdout, status.stderr].filter(Boolean).join('\n--- stderr ---\n');
      const MAX_OUTPUT = 100000;
      const liveOutput = rawOutput.length > MAX_OUTPUT ? '(...)\n' + rawOutput.slice(-MAX_OUTPUT) : rawOutput;
      if (!status.done) {
        setInstallProgress(steamId, { phase: 'running', liveOutput, jobId });
        continue;
      }
      // Job finished
      call<[string], { ok: boolean }>("cleanup_job", jobId);
      const returnCode = status.returncode ?? -1;
      if (returnCode === 0) {
        const reg = loadRegistry();
        const entry = reg.get(steamId);
        if (entry) {
          entry.state = 'installed';
          entry.lastInstalled = new Date().toISOString().split('T')[0];
          saveRegistry(reg);
          notifyRegistryUpdate();
        }
      }
      setInstallProgress(steamId, {
        phase: 'done',
        liveOutput,
        result: {
          success: returnCode === 0,
          postInstallInstructions: installer.postInstallInstructions,
          errorMsg: returnCode !== 0 ? `[EXEKUZIOA] Komandoak ${returnCode} itzuli du.\nKomandoa: ${command}\n\n${liveOutput}` : undefined,
        },
      });
      break;
    }
  } catch (e) {
    setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[EZEZAGUNA] ${e}` } });
  }
}

function InstallPopup({ game, steamId, onClose }: {
  game: LocalizedGame;
  steamId: string;
  onClose: () => void;
}) {
  const getPhase = (): InstallPhase => installProgress.get(steamId)?.phase ?? 'idle';
  const [phase, setPhase] = useState<InstallPhase>(getPhase);
  const [result, setResult] = useState<InstallResult | null>(() => installProgress.get(steamId)?.result ?? null);
  const [liveOutput, setLiveOutput] = useState<string>(() => installProgress.get(steamId)?.liveOutput ?? '');
  const [showSlowMsg, setShowSlowMsg] = useState<boolean>(() => {
    const p = installProgress.get(steamId)?.phase;
    return p === 'downloading' || p === 'running';
  });
  const [showDetails, setShowDetails] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const outputRef = useRef<HTMLPreElement>(null);
  const [closeFocused, setCloseFocused] = useState(false);
  const [focusedInstallerIdx, setFocusedInstallerIdx] = useState<number | null>(null);
  const [registryEntry, setRegistryEntry] = useState<RegistryEntry | undefined>(() => loadRegistry().get(steamId));
  const installed = isGameInstalled(steamId);

  // Sync with module-level install progress
  useEffect(() => {
    return subscribeInstall(steamId, () => {
      const progress = installProgress.get(steamId);
      setPhase(progress?.phase ?? 'idle');
      setResult(progress?.result ?? null);
      setLiveOutput(progress?.liveOutput ?? '');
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

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0,
        background: "rgba(0, 0, 0, 0.75)",
        zIndex: 8000,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: "rgba(10, 10, 10, 0.3)",
          backdropFilter: "blur(10px)",
          border: `1px solid ${accentBorder}`,
          borderRadius: "12px",
          maxWidth: "90vw",
          width: "90vw",
          maxHeight: "75vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          color: "rgba(255, 255, 255, 0.9)",
          fontSize: "0.9em",
          lineHeight: "1.6",
        }}
      >
        {/* Sticky header */}
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 24px 14px",
          flexShrink: 0,
        }}>
          <h3 style={{ color: accent, margin: 0, fontSize: "1.2em" }}>
            {game.title}
          </h3>
          <button
            onClick={onClose}
            tabIndex={0}
            onFocus={() => setCloseFocused(true)}
            onBlur={() => setCloseFocused(false)}
            style={{
              background: "none", border: "none",
              color: closeFocused ? accent : "rgba(255,255,255,0.5)",
              cursor: "pointer", fontSize: "1.2em",
              outline: closeFocused ? `2px solid ${accent}` : "none",
              outlineOffset: "2px", borderRadius: "4px",
              marginLeft: "0", flexShrink: 0, padding: 0,
            }}
          >&#x2715;</button>
        </div>

        {/* Scrollable body */}
        <div style={{ overflowY: "auto", padding: "16px 24px 20px" }}>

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

          {/* Case 4: has installers */}
          {installed && !game.official && game.installers.length > 0 && (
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
                    Jokoa edo itzulpena ez badabil behar bezala, <strong>itzulpena berrinstala dezakezu</strong>. Halere ez bada arazoa konpontzen, leheneratu jokoaren fitxategiak Steam-ek eskaintzen dituen aukerak erabilita, eta jarri gurekin harremanetan arazoa konpontzen lagun zaitzagun.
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
                    Eguneratzea instalatzea gomendatzen dizugu. Baliteke jokoaren bertsio bat argitaratu delako beharrezkoa izatea, edo itzulpenak zituen akatsak zuzentzea.
                  </p>
                </div>
              )}

              {/* Installing: loading bars */}
              {(phase === 'downloading' || phase === 'running') && (
                <>
                  <LoadingBar label={phase === 'downloading' ? "Deskargatzen..." : "Instalatzen..."} />
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginTop: "8px", gap: "12px" }}>
                    <div style={{ flex: 1 }}>
                      {showSlowMsg && (
                        <>
                          <p style={{ margin: "0 0 2px", fontSize: "0.8em", opacity: 0.6 }}>
                            Honek bere denbora beharko du...
                          </p>
                          {phase === 'running' && (
                            <button
                              onClick={() => setShowDetails(d => !d)}
                              style={{
                                background: "none", border: "none",
                                color: accent, cursor: "pointer",
                                fontSize: "0.8em", padding: "0",
                                textDecoration: "underline", textAlign: "left",
                              }}
                            >
                              {showDetails ? "Ezkutatu xehetasunak" : "Erakutsi xehetasunak"}
                            </button>
                          )}
                        </>
                      )}
                    </div>
                    <button
                      onClick={() => { setCancelling(true); cancelInstall(steamId); }}
                      disabled={cancelling}
                      style={{
                        flexShrink: 0,
                        background: "none",
                        border: `1px solid rgba(255,255,255,0.25)`,
                        borderRadius: "4px",
                        color: cancelling ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.6)",
                        padding: "3px 12px",
                        cursor: cancelling ? "default" : "pointer",
                        fontSize: "0.85em",
                      }}
                    >
                      {cancelling ? "Uzten..." : "Utzi"}
                    </button>
                  </div>
                  {showDetails && phase === 'running' && (
                    <pre ref={outputRef} style={{
                      margin: "6px 0 0",
                      padding: "8px 10px",
                      background: "rgba(255,255,255,0.05)",
                      borderRadius: "4px",
                      fontSize: "0.72em",
                      color: "rgba(255,255,255,0.7)",
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-all",
                      maxHeight: "180px",
                      overflowY: "auto",
                    }}>
                      {liveOutput || "Ez dago irteerarik oraindik..."}
                    </pre>
                  )}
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
                    {result.success ? "Instalazioa behar bezala burutu da!" : "Huts egin du instalazioak!"}
                  </p>
                  <p style={{ margin: 0, opacity: 0.8, fontSize: "0.9em" }}>
                    {result.success
                      ? (result.postInstallInstructions || "Orain jokoa euskaraz erabili ahalko duzu.")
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
                </>
              )}

              {/* Idle: installer buttons */}
              {phase === 'idle' && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                  {game.installers.map((installer, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "8px",
                        padding: "14px 16px",
                        borderTop: `1px solid ${blueBorder}`,
                        borderRadius: "4px",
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
                      {installer.instructions && (
                        <>
                          <p style={{ margin: "4px 0 0", color: accent, opacity: 0.8, fontSize: "0.85em" }}>
                            Jarraibideak:
                          </p>
                          <p style={{ margin: 0, opacity: 0.75, fontSize: "0.85em" }}>
                            {installer.instructions}
                          </p>
                        </>
                      )}
                      <button
                        onClick={() => startInstaller(installer, steamId)}
                        tabIndex={0}
                        onFocus={() => setFocusedInstallerIdx(idx)}
                        onBlur={() => setFocusedInstallerIdx(null)}
                        style={{
                          marginTop: "4px",
                          background: blueAccent,
                          border: "none",
                          borderRadius: "2px",
                          color: "#000",
                          padding: "8px 16px",
                          cursor: "pointer",
                          fontSize: "0.9em",
                          fontWeight: "bold",
                          width: "100%",
                          outline: focusedInstallerIdx === idx ? `2px solid #fff` : "none",
                          outlineOffset: "2px",
                        }}
                      >
                        INSTALATU
                      </button>
                    </div>
                  ))}
                </div>
              )}

            </div>
          )}

        </div>
      </div>
    </div>
  );
}

// --- Badge (addGlobalComponent) ---

function LocalizationBadge() {
  const [steamId, setSteamId] = useState<string | null>(currentLocalizedSteamId);
  const [ready, setReady] = useState(false);
  const [popupOpen, setPopupOpen] = useState(false);
  const [badgeFocused, setBadgeFocused] = useState(false);
  const [badgeRegEntry, setBadgeRegEntry] = useState<RegistryEntry | undefined>(undefined);

  useEffect(() => {
    onGameChange = (id) => {
      setSteamId(id);
      setPopupOpen(false);
      setReady(false);
      setBadgeRegEntry(undefined);
    };
    return () => { onGameChange = null; };
  }, []);

  useEffect(() => {
    if (!steamId) return;
    initPlugin().then(() => {
      setBadgeRegEntry(loadRegistry().get(steamId));
      setReady(true);
    });
  }, [steamId]);

  useEffect(() => {
    if (!steamId) return;
    const refresh = () => setBadgeRegEntry(loadRegistry().get(steamId));
    registryUpdateListeners.add(refresh);
    return () => { registryUpdateListeners.delete(refresh); };
  }, [steamId]);

  if (!steamId || !ready || badgeRegEntry?.state === 'missing') return null;

  const game = localizedGamesMap.get(steamId);
  if (!game) return null;

  const badgeLabel =
    badgeRegEntry?.state === 'installed' ? "Itzulpena instalatuta dago!" :
    badgeRegEntry?.state === 'updateAvailable' ? "Eguneratzea eskuragarri dago!" :
    "Joko hau euskaraz dago!";

  const buttonLabel =
    (badgeRegEntry?.state === 'installed' || badgeRegEntry?.state === 'updateAvailable')
      ? "Eguneratu / Desinstalatu"
      : "Jarri euskaraz";

  const closeBtn = (
    <button
      onClick={() => setSteamId(null)}
      tabIndex={0}
      style={{
        background: "none", border: "none",
        color: "rgba(255,255,255,0.4)",
        cursor: "pointer", fontSize: "0.85em",
        padding: 0, lineHeight: 1, flexShrink: 0,
      }}
    >&#x2715;</button>
  );

  if (game.official) {
    return (
      <div style={{
        position: "fixed",
        top: "52px",
        right: "24px",
        background: "rgba(10, 10, 10, 0.9)",
        border: "1px solid rgba(255, 255, 255, 0.2)",
        borderRadius: "8px",
        padding: "10px 14px",
        zIndex: 7999,
        display: "flex",
        alignItems: "center",
        gap: "8px",
        minWidth: "180px",
      }}>
        <span style={{ fontSize: "0.85em", color: "rgba(255,255,255,0.9)", fontWeight: 500, flex: 1 }}>
          Joko hau <strong style={{ color: accent }}>ofizialki euskaraz</strong> dago!
        </span>
        {closeBtn}
      </div>
    );
  }

  return (
    <>
      <div style={{
        position: "fixed",
        top: "52px",
        right: "24px",
        background: "rgba(10, 10, 10, 0.9)",
        border: "1px solid rgba(255, 255, 255, 0.2)",
        borderRadius: "8px",
        padding: "10px 14px",
        zIndex: 7999,
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
        gap: "8px",
        minWidth: "180px",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
          <span style={{ fontSize: "0.85em", color: "rgba(255,255,255,0.9)", fontWeight: 500 }}>
            {badgeLabel}
          </span>
          {closeBtn}
        </div>
        <button
          onClick={() => setPopupOpen(true)}
          tabIndex={0}
          onFocus={() => setBadgeFocused(true)}
          onBlur={() => setBadgeFocused(false)}
          style={{
            background: accentFaint,
            border: `1px solid ${badgeFocused ? accent : "rgba(255,255,255,0.3)"}`,
            borderRadius: "4px",
            color: accent,
            padding: "6px 12px",
            cursor: "pointer",
            fontSize: "1em",
            fontWeight: "bold",
            outline: badgeFocused ? `2px solid ${accent}` : "none",
            outlineOffset: "2px",
          }}
        >
          <ImEllo />&nbsp;&nbsp;&nbsp;{buttonLabel}
        </button>
      </div>

      {popupOpen && game && (
        <InstallPopup
          game={game}
          steamId={steamId}
          onClose={() => {
            setPopupOpen(false);
            setBadgeRegEntry(steamId ? loadRegistry().get(steamId) : undefined);
          }}
        />
      )}
    </>
  );
}

// --- Global popup (triggered from sidebar) ---

function GameInstallPopupGlobal() {
  const [game, setGame] = useState<LocalizedGame | null>(globalPopupGame);

  useEffect(() => {
    onGlobalPopupChange = setGame;
    return () => { onGlobalPopupChange = null; };
  }, []);

  if (!game) return null;
  return (
    <InstallPopup
      game={game}
      steamId={game.steamId}
      onClose={() => {
        globalPopupGame = null;
        setGame(null);
      }}
    />
  );
}

// --- Sidebar panel ---

function getInstalledFromCache(): LocalizedGame[] | null {
  if (localizedGamesMap.size === 0) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allApps: any[] = (window as any).appStore?.allApps ?? [];
  const installedIds = new Set<string>(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    allApps.filter((app: any) => app.installed).map((app: any) => String(app.appid))
  );
  return Array.from(localizedGamesMap.values()).filter(g => installedIds.has(g.steamId));
}

function Content() {
  const [localizedGames, setLocalizedGames] = useState<LocalizedGame[] | null>(getInstalledFromCache);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyzeGames = async () => {
    setLoading(true);
    setError(null);

    try {
      const resp = await fetch(`${API_BASE}/data/games`, { cache: 'no-store' });
      if (!resp.ok) throw new Error(`APIko errorea: ${resp.status}`);
      const json = await resp.json() as { success: boolean; data: LocalizedGame[] };
      if (!json.success) throw new Error("APIak errore bat itzuli du");

      localizedGamesMap.clear();
      for (const game of json.data) localizedGamesMap.set(game.steamId, game);
      // Force re-run on next startup so fresh data is used next time
      initPromise = null;
      setLocalizedGames(updateRegistryFromData(json.data));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Errore ezezaguna");
    } finally {
      setLoading(false);
    }
  };

  return (
    <PanelSection title="Euskarazko jokoak">
      <PanelSectionRow>
        <div style={{ opacity: 0.7, fontSize: "0.85em" }}>
          Baliteke liburutegian instalatuta dituzun jokoek euskarazko itzulpena izatea.
        </div>
        <ButtonItem layout="below" onClick={analyzeGames} disabled={loading}>
          {loading ? "Aztertzen..." : localizedGames !== null ? "Berritu zerrenda" : "Aztertu instalatutako jokoak"}
        </ButtonItem>
      </PanelSectionRow>

      {error && (
        <PanelSectionRow>
          <div style={{ color: "#ff6b6b", fontSize: "0.85em" }}>{error}</div>
        </PanelSectionRow>
      )}

      {localizedGames !== null && localizedGames.length === 0 && (
        <PanelSectionRow>
          <div style={{ opacity: 0.7, fontSize: "0.85em" }}>
            Ez da euskarazko itzulpenik aurkitu instalatuta dituzun jokoentzako.
          </div>
        </PanelSectionRow>
      )}

      {localizedGames !== null && localizedGames.length > 0 && (
        <PanelSectionRow>
          <div style={{ opacity: 0.7, fontSize: "0.85em" }}>
            {localizedGames.length} jokok dute euskarazko itzulpena erabilgarri:
          </div>
        </PanelSectionRow>
      )}

      {localizedGames?.map((game) => (
        <PanelSectionRow key={game.id}>
          <ButtonItem layout="below" onClick={() => {
            globalPopupGame = game;
            onGlobalPopupChange?.(game);
            Navigation.CloseSideMenus();
          }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
              <span style={{ fontSize: "0.9em" }}>{game.title}</span>
              <span style={{ fontSize: "0.75em", opacity: 0.6 }}>
                Azken eguneratzea: {game.lastUpdated}
              </span>
            </div>
          </ButtonItem>
        </PanelSectionRow>
      ))}
    </PanelSection>
  );
}

// --- Plugin entry ---

export default definePlugin(() => {
  routerHook.addGlobalComponent("EzDeck13Badge", LocalizationBadge);
  routerHook.addGlobalComponent("EzDeck13GamePopup", GameInstallPopupGlobal);

  let initTriggered = false;
  let lastPath = '';
  const interval = setInterval(() => {
    // Delay init until appStore is populated so toasts render correctly
    if (!initTriggered) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const allApps: any[] = (window as any).appStore?.allApps ?? [];
      if (allApps.length > 0) {
        initTriggered = true;
        initPlugin();
      }
    }

    const path = window.location.pathname;
    if (path === lastPath) return;
    lastPath = path;

    const match = path.match(/^\/routes\/library\/app\/(\d+)/);
    const steamId = match ? match[1] : null;

    if (steamId !== currentLocalizedSteamId) {
      currentLocalizedSteamId = steamId;
      onGameChange?.(steamId);
    }
  }, 500);

  return {
    name: "Ez Deck 13",
    titleView: <div className={staticClasses.Title}>Ez Deck 13</div>,
    content: <Content />,
    icon: <ImEllo />,
    onDismount() {
      clearInterval(interval);
      routerHook.removeGlobalComponent("EzDeck13Badge");
      routerHook.removeGlobalComponent("EzDeck13GamePopup");
    },
  };
});
