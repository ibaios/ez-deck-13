import {
  ButtonItem,
  PanelSection,
  PanelSectionRow,
  staticClasses,
  Navigation,
} from "@decky/ui";
import { call, definePlugin, fetchNoCors, routerHook } from "@decky/api";
import { useState, useEffect } from "react";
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

// Map steamId -> full game data
const localizedGamesMap = new Map<string, LocalizedGame>();
let fetchPromise: Promise<void> | null = null;

function ensureLocalizedGames(): Promise<void> {
  if (!fetchPromise) {
    fetchPromise = (async () => {
      try {
        const resp = await fetch(`${API_BASE}/data/games`);
        if (!resp.ok) return;
        const json = await resp.json() as { success: boolean; data: LocalizedGame[] };
        if (!json.success) return;
        for (const game of json.data) localizedGamesMap.set(game.steamId, game);
      } catch {}
    })();
  }
  return fetchPromise;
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

function InstallPopup({ game, steamId, onClose }: {
  game: LocalizedGame;
  steamId: string;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<InstallPhase>('idle');
  const [result, setResult] = useState<InstallResult | null>(null);
  const [closeFocused, setCloseFocused] = useState(false);
  const [focusedInstallerIdx, setFocusedInstallerIdx] = useState<number | null>(null);
  const installed = isGameInstalled(steamId);

  const runInstaller = async (installer: Installer) => {
    setPhase('downloading');
    try {
      const fetchResp = await fetchNoCors(installer.url);
      if (!fetchResp.ok) {
        setPhase('done');
        setResult({ success: false, errorMsg: `[DESKARGA] HTTP ${fetchResp.status}\nURL: ${installer.url}` });
        return;
      }
      const buffer = await fetchResp.arrayBuffer();
      const b64 = btoa(String.fromCharCode(...new Uint8Array(buffer)));
      const filename = installer.url.split("/").pop() ?? "installer.sh";
      const dlResult = await call<[string, string], { ok: boolean; path?: string; error?: string }>("save_installer", filename, b64);
      if (!dlResult.ok) {
        setPhase('done');
        setResult({ success: false, errorMsg: `[GORDETZEA] ${dlResult.error}` });
        return;
      }
      const localPath = dlResult.path!;

      setPhase('running');

      const gamePath = await call<[string], string | null>("get_game_install_path", steamId);
      if (installer.command.includes('$(gamedir)') && !gamePath) {
        setPhase('done');
        setResult({ success: false, errorMsg: `[BIDEA] Jokoaren karpeta ez da aurkitu (steamId: ${steamId})` });
        return;
      }

      const cwd = localPath.substring(0, localPath.lastIndexOf('/'));
      const safeGamePath = (gamePath ?? '').replace(/([^a-zA-Z0-9_./-])/g, '\\$1');
      const command = installer.command.replace(/\$\(gamedir\)/g, safeGamePath);

      const runResult = await call<[string, string], { ok: boolean; returncode?: number; error?: string; stdout?: string; stderr?: string }>("run_command", command, cwd);
      if (!runResult.ok) {
        setPhase('done');
        setResult({ success: false, errorMsg: `[EXEKUZIOA] ${runResult.error}\nKomandoa: ${command}\nKarpeta: ${cwd}` });
        return;
      }

      const returnCode = runResult.returncode ?? -1;
      const output = [runResult.stdout, runResult.stderr].filter(Boolean).join('\n--- stderr ---\n');
      setPhase('done');
      setResult({
        success: returnCode === 0,
        postInstallInstructions: installer.postInstallInstructions,
        errorMsg: returnCode !== 0 ? `[EXEKUZIOA] Komandoak ${returnCode} itzuli du.\nKomandoa: ${command}\n\n${output}` : undefined,
      });
    } catch (e) {
      setPhase('done');
      setResult({ success: false, errorMsg: `[EZEZAGUNA] ${e}` });
    }
  };

  const content = (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0,
        background: "rgba(0, 0, 0, 0.75)",
        zIndex: 10000,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: "rgba(10, 10, 10, 0.97)",
          border: `1px solid ${accentBorder}`,
          borderRadius: "12px",
          padding: "20px 24px",
          maxWidth: "580px",
          width: "90%",
          maxHeight: "75vh",
          overflowY: "auto",
          position: "relative",
          color: "rgba(255, 255, 255, 0.9)",
          fontSize: "0.9em",
          lineHeight: "1.6",
        }}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          tabIndex={0}
          onFocus={() => setCloseFocused(true)}
          onBlur={() => setCloseFocused(false)}
          style={{
            position: "absolute", top: "12px", right: "14px",
            background: "none", border: "none",
            color: closeFocused ? accent : "rgba(255,255,255,0.5)",
            cursor: "pointer", fontSize: "1.2em",
            outline: closeFocused ? `2px solid ${accent}` : "none",
            outlineOffset: "2px", borderRadius: "4px",
          }}
        >✕</button>

        <h3 style={{ color: accent, margin: "0 0 16px", fontSize: "1em" }}>
          {game.title}
        </h3>

        {/* Case 1: not installed */}
        {!installed && (
          <p style={{ margin: 0 }}>
            Jokoa euskaraz jartzeko, lehenengo instalatu egin beharko duzu. Instala ezazu, eta sakatu berriro botoia.
          </p>
        )}

        {/* Case 2: official */}
        {installed && game.official && (
          <p style={{ margin: 0 }}>
            Jokoaren euskarazko itzulpena ofizialki gehituta dago, ez daukazu beste ezer instalatu beharrik euskaraz erabiltzeko! Hizkuntza aldatzeko aukera izango duzu jokoaren ezarpenetan.
          </p>
        )}

        {/* Case 3: no installers, not official */}
        {installed && !game.official && game.installers.length === 0 && (
          <>
            <p style={{ margin: "0 0 12px" }}>
              Joko honek ez dauka automatikoki instalatzeko aukerarik. Hauek dira itzultzaileak emandako argibideak, zeure kabuz instala dezazun:
            </p>
            <p style={{ margin: 0, opacity: 0.8 }}>{game.instructions}</p>
          </>
        )}

        {/* Case 4: has installers */}
        {installed && !game.official && game.installers.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column" }}>

            {/* Installing: loading bars */}
            {(phase === 'downloading' || phase === 'running') && (
              <LoadingBar label={phase === 'downloading' ? "Deskargatzen..." : "Instalatzen..."} />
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
            {phase === 'idle' && game.installers.map((installer, idx) => (
              <div key={idx} style={{ marginBottom: "20px" }}>
                <button
                  onClick={() => runInstaller(installer)}
                  tabIndex={0}
                  onFocus={() => setFocusedInstallerIdx(idx)}
                  onBlur={() => setFocusedInstallerIdx(null)}
                  style={{
                    background: accentFaint,
                    border: `1px solid ${focusedInstallerIdx === idx ? accent : accentBorder}`,
                    borderRadius: "6px",
                    color: accent,
                    padding: "8px 16px",
                    cursor: "pointer",
                    fontSize: "0.95em",
                    fontWeight: "bold",
                    width: "100%",
                    marginBottom: "8px",
                    outline: focusedInstallerIdx === idx ? `2px solid ${accent}` : "none",
                    outlineOffset: "2px",
                  }}
                >
                  {installer.label}
                </button>
                {installer.description && (
                  <p style={{ margin: "0 0 10px", opacity: 0.75, fontSize: "0.85em" }}>
                    {installer.description}
                  </p>
                )}
                {installer.instructions && (
                  <>
                    <p style={{ margin: "0 0 4px", color: accent, opacity: 0.8, fontSize: "0.85em" }}>
                      Jarraibideak:
                    </p>
                    <p style={{ margin: 0, opacity: 0.75, fontSize: "0.85em" }}>
                      {installer.instructions}
                    </p>
                  </>
                )}
              </div>
            ))}

          </div>
        )}
      </div>
    </div>
  );
  return content;
}

// --- Badge (addGlobalComponent) ---

function LocalizationBadge() {
  const [steamId, setSteamId] = useState<string | null>(currentLocalizedSteamId);
  const [popupOpen, setPopupOpen] = useState(false);
  const [popupGame, setPopupGame] = useState<LocalizedGame | undefined>();
  const [confirmed, setConfirmed] = useState(false);
  const [badgeFocused, setBadgeFocused] = useState(false);

  useEffect(() => {
    onGameChange = (id) => {
      setSteamId(id);
      setPopupOpen(false);
      setPopupGame(undefined);
      setConfirmed(false);
    };
    return () => { onGameChange = null; };
  }, []);

  useEffect(() => {
    if (!steamId) return;
    setConfirmed(false);
    setPopupGame(undefined);
    fetch(`${API_BASE}/data/games?steamId=${steamId}`, { cache: 'no-store' })
      .then(resp => resp.ok ? resp.json() : null)
      .then((json: { success: boolean; data: LocalizedGame } | null) => {
        if (json?.success) {
          localizedGamesMap.set(steamId, json.data);
          setPopupGame(json.data);
          setConfirmed(true);
        } else {
          localizedGamesMap.delete(steamId);
        }
      })
      .catch(() => {}); // Network error: keep badge hidden
  }, [steamId]);

  const openPopup = () => {
    if (!steamId) return;
    setPopupOpen(true);
  };

  if (!steamId || !confirmed) return null;

  const game = popupGame ?? localizedGamesMap.get(steamId);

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
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
        gap: "8px",
        minWidth: "180px",
      }}>
        <span style={{ fontSize: "0.85em", color: "rgba(255,255,255,0.9)", fontWeight: 500 }}>
          Joko hau euskaraz dago!
        </span>
        <button
          onClick={openPopup}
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
          <ImEllo />&nbsp;&nbsp;&nbsp;Jarri euskaraz
        </button>
      </div>

      {popupOpen && game && (
        <InstallPopup
          game={game}
          steamId={steamId}
          onClose={() => setPopupOpen(false)}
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
      const resp = await fetch(`${API_BASE}/data/games`);
      if (!resp.ok) throw new Error(`APIko errorea: ${resp.status}`);
      const json = await resp.json() as { success: boolean; data: LocalizedGame[] };
      if (!json.success) throw new Error("APIak errore bat itzuli du");

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const allApps: any[] = (window as any).appStore?.allApps ?? [];
      const installedIds = new Set<string>(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        allApps.filter((app: any) => app.installed).map((app: any) => String(app.appid))
      );

      for (const game of json.data) localizedGamesMap.set(game.steamId, game);
      setLocalizedGames(json.data.filter(g => installedIds.has(g.steamId)));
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
  ensureLocalizedGames();

  routerHook.addGlobalComponent("EzDeck13Badge", LocalizationBadge);
  routerHook.addGlobalComponent("EzDeck13GamePopup", GameInstallPopupGlobal);

  let lastPath = '';
  const interval = setInterval(() => {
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
