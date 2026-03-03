import {
  ButtonItem,
  PanelSection,
  PanelSectionRow,
  staticClasses,
} from "@decky/ui";
import { definePlugin, routerHook, toaster } from "@decky/api";
import { useState, useEffect } from "react";
import { ImEllo } from "react-icons/im";

const API_BASE = "https://ibaios.eus/ez-deck-13/api";

interface LocalizedGame {
  id: number;
  steamId: string;
  title: string;
  official: boolean;
  dlc: boolean;
  demo: boolean;
  author: string;
  installers: { url: string; instructions: string }[];
  lastUpdated: string;
}

const localizedSteamIds = new Set<string>();
let fetchPromise: Promise<void> | null = null;

function ensureLocalizedIds(): Promise<void> {
  if (!fetchPromise) {
    fetchPromise = (async () => {
      try {
        const resp = await fetch(`${API_BASE}/data/games`);
        if (!resp.ok) return;
        const json = await resp.json() as { success: boolean; data: LocalizedGame[] };
        if (!json.success) return;
        for (const game of json.data) localizedSteamIds.add(game.steamId);
      } catch {}
    })();
  }
  return fetchPromise;
}

// Shared state: module-level interval notifies the global badge component
let currentLocalizedSteamId: string | null = null;
let onGameChange: ((steamId: string | null) => void) | null = null;

// Badge rendered by addGlobalComponent — lives in the main Steam UI, always mounted
function LocalizationBadge() {
  const [steamId, setSteamId] = useState<string | null>(currentLocalizedSteamId);

  useEffect(() => {
    onGameChange = setSteamId;
    return () => { onGameChange = null; };
  }, []);

  if (!steamId) return null;

  return (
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
        onClick={() => {
          toaster.toast({ title: "Laster!", body: "Instalazio aukera hemen egongo da.", duration: 4000 });
        }}
        style={{
          background: "rgba(255,155,0,0.15)",
          border: "1px solid rgba(255,255,255,0.3)",
          borderRadius: "4px",
          color: "rgba(255,155,0,1)",
          padding: "6px 12px",
          cursor: "pointer",
          fontSize: "1em",
          fontWeight: "bold",
        }}
      >
        <ImEllo />&nbsp;&nbsp;&nbsp;Jarri euskaraz
      </button>
    </div>
  );
}

// Sidebar panel content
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

      const results = json.data.filter((game) => installedIds.has(game.steamId));
      setLocalizedGames(results);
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
          <ButtonItem layout="below" onClick={() => {}}>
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

export default definePlugin(() => {
  ensureLocalizedIds();

  routerHook.addGlobalComponent("EzDeck13Badge", LocalizationBadge);

  let lastPath = '';
  const interval = setInterval(() => {
    const path = window.location.pathname;
    if (path === lastPath) return;
    lastPath = path;

    const match = path.match(/^\/routes\/library\/app\/(\d+)/);
    const steamId = match ? match[1] : null;
    const localized = steamId !== null && localizedSteamIds.has(steamId) ? steamId : null;

    if (localized !== currentLocalizedSteamId) {
      currentLocalizedSteamId = localized;
      onGameChange?.(localized);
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
    },
  };
});
