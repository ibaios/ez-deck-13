import {
  ButtonItem,
  PanelSection,
  PanelSectionRow,
  staticClasses,
} from "@decky/ui";
import { definePlugin } from "@decky/api";
import { useState } from "react";
import { ImEllo } from "react-icons/im";

const API_BASE = "https://ibaios.eus/ez-deck-13/api";

interface LocalizedGame {
  id: number;
  steamId: string;
  title: string;
  installerUrl: string;
  instructions: string;
  lastUpdated: string;
}

function Content() {
  const [localizedGames, setLocalizedGames] = useState<LocalizedGame[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyzeGames = async () => {
    setLoading(true);
    setError(null);
    setLocalizedGames(null);

    try {
      // Fetch all games that have a localization from the API (single request)
      const resp = await fetch(`${API_BASE}/data/games`);
      if (!resp.ok) {
        throw new Error(`APIko errorea: ${resp.status}`);
      }
      const json = await resp.json() as { success: boolean; data: LocalizedGame[] };
      if (!json.success) {
        throw new Error("APIak errore bat itzuli du");
      }

      // Get the Steam App IDs of all installed games
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const allApps: any[] = (window as any).appStore?.allApps ?? [];
      const installedIds = new Set<string>(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        allApps.filter((app: any) => app.installed).map((app: any) => String(app.appid))
      );

      // Keep only games that are both localized AND installed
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
  return {
    name: "Ez Deck 13",
    titleView: <div className={staticClasses.Title}>Ez Deck 13</div>,
    content: <Content />,
    icon: <ImEllo />,
  };
});
