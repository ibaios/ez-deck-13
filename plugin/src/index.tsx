import {
  ButtonItem,
  PanelSection,
  PanelSectionRow,
  staticClasses,
  Navigation,
} from "@decky/ui";
import { definePlugin, routerHook } from "@decky/api";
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

function InstallPopup({ game, steamId, onClose }: {
  game: LocalizedGame;
  steamId: string;
  onClose: () => void;
}) {
  const [downloadingIdx, setDownloadingIdx] = useState<number | null>(null);
  const [closeFocused, setCloseFocused] = useState(false);
  const [focusedInstallerIdx, setFocusedInstallerIdx] = useState<number | null>(null);
  const installed = isGameInstalled(steamId);

  const downloadInstaller = async (_installer: Installer, idx: number) => {
    setDownloadingIdx(idx);
    try {
      // TODO: fetch file to /tmp/ and run command — requires Python backend
      await new Promise(resolve => setTimeout(resolve, 1000));
    } finally {
      setDownloadingIdx(null);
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
            {game.installers.map((installer, idx) => {
              const inactive = downloadingIdx !== null && downloadingIdx !== idx;
              return (
              <div key={idx} style={{
                opacity: inactive ? 0 : 1,
                maxHeight: inactive ? "0px" : "600px",
                overflow: "hidden",
                marginBottom: inactive ? "0px" : "20px",
                transition: "opacity 0.2s ease, max-height 0.35s ease 0.15s, margin-bottom 0.35s ease 0.15s",
              }}>
                <button
                  onClick={() => downloadInstaller(installer, idx)}
                  disabled={downloadingIdx !== null}
                  tabIndex={0}
                  onFocus={() => setFocusedInstallerIdx(idx)}
                  onBlur={() => setFocusedInstallerIdx(null)}
                  style={{
                    background: accentFaint,
                    border: `1px solid ${focusedInstallerIdx === idx ? accent : accentBorder}`,
                    borderRadius: "6px",
                    color: accent,
                    padding: "8px 16px",
                    cursor: downloadingIdx !== null ? "default" : "pointer",
                    fontSize: "0.95em",
                    fontWeight: "bold",
                    width: "100%",
                    marginBottom: "8px",
                    outline: focusedInstallerIdx === idx ? `2px solid ${accent}` : "none",
                    outlineOffset: "2px",
                  }}
                >
                  {downloadingIdx === idx ? "Deskargatzen..." : installer.label}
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
            );
            })}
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

function Content() {
  const [localizedGames, setLocalizedGames] = useState<LocalizedGame[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const analyzeGames = async () => {
    setLoading(true);
    setError(null);
    setLocalizedGames(null);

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
          {loading ? "Aztertzen..." : "Aztertu instalatutako jokoak"}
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
