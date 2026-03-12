const manifest = {"name":"Ez Deck 13"};
const API_VERSION = 2;
const internalAPIConnection = window.__DECKY_SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED_deckyLoaderAPIInit;
if (!internalAPIConnection) {
    throw new Error('[@decky/api]: Failed to connect to the loader as as the loader API was not initialized. This is likely a bug in Decky Loader.');
}
let api;
try {
    api = internalAPIConnection.connect(API_VERSION, manifest.name);
}
catch {
    api = internalAPIConnection.connect(1, manifest.name);
    console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version 1. Some features may not work.`);
}
if (api._version != API_VERSION) {
    console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version ${api._version}. Some features may not work.`);
}
const call = api.call;
const routerHook = api.routerHook;
const toaster = api.toaster;
const fetchNoCors = api.fetchNoCors;
const definePlugin = (fn) => {
    return (...args) => {
        return fn(...args);
    };
};

var DefaultContext = {
  color: undefined,
  size: undefined,
  className: undefined,
  style: undefined,
  attr: undefined
};
var IconContext = SP_REACT.createContext && /*#__PURE__*/SP_REACT.createContext(DefaultContext);

var _excluded = ["attr", "size", "title"];
function _objectWithoutProperties(source, excluded) { if (source == null) return {}; var target = _objectWithoutPropertiesLoose(source, excluded); var key, i; if (Object.getOwnPropertySymbols) { var sourceSymbolKeys = Object.getOwnPropertySymbols(source); for (i = 0; i < sourceSymbolKeys.length; i++) { key = sourceSymbolKeys[i]; if (excluded.indexOf(key) >= 0) continue; if (!Object.prototype.propertyIsEnumerable.call(source, key)) continue; target[key] = source[key]; } } return target; }
function _objectWithoutPropertiesLoose(source, excluded) { if (source == null) return {}; var target = {}; for (var key in source) { if (Object.prototype.hasOwnProperty.call(source, key)) { if (excluded.indexOf(key) >= 0) continue; target[key] = source[key]; } } return target; }
function _extends() { _extends = Object.assign ? Object.assign.bind() : function (target) { for (var i = 1; i < arguments.length; i++) { var source = arguments[i]; for (var key in source) { if (Object.prototype.hasOwnProperty.call(source, key)) { target[key] = source[key]; } } } return target; }; return _extends.apply(this, arguments); }
function ownKeys(e, r) { var t = Object.keys(e); if (Object.getOwnPropertySymbols) { var o = Object.getOwnPropertySymbols(e); r && (o = o.filter(function (r) { return Object.getOwnPropertyDescriptor(e, r).enumerable; })), t.push.apply(t, o); } return t; }
function _objectSpread(e) { for (var r = 1; r < arguments.length; r++) { var t = null != arguments[r] ? arguments[r] : {}; r % 2 ? ownKeys(Object(t), true).forEach(function (r) { _defineProperty(e, r, t[r]); }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function (r) { Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r)); }); } return e; }
function _defineProperty(obj, key, value) { key = _toPropertyKey(key); if (key in obj) { Object.defineProperty(obj, key, { value: value, enumerable: true, configurable: true, writable: true }); } else { obj[key] = value; } return obj; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == typeof i ? i : i + ""; }
function _toPrimitive(t, r) { if ("object" != typeof t || !t) return t; var e = t[Symbol.toPrimitive]; if (void 0 !== e) { var i = e.call(t, r); if ("object" != typeof i) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === r ? String : Number)(t); }
function Tree2Element(tree) {
  return tree && tree.map((node, i) => /*#__PURE__*/SP_REACT.createElement(node.tag, _objectSpread({
    key: i
  }, node.attr), Tree2Element(node.child)));
}
function GenIcon(data) {
  return props => /*#__PURE__*/SP_REACT.createElement(IconBase, _extends({
    attr: _objectSpread({}, data.attr)
  }, props), Tree2Element(data.child));
}
function IconBase(props) {
  var elem = conf => {
    var {
        attr,
        size,
        title
      } = props,
      svgProps = _objectWithoutProperties(props, _excluded);
    var computedSize = size || conf.size || "1em";
    var className;
    if (conf.className) className = conf.className;
    if (props.className) className = (className ? className + " " : "") + props.className;
    return /*#__PURE__*/SP_REACT.createElement("svg", _extends({
      stroke: "currentColor",
      fill: "currentColor",
      strokeWidth: "0"
    }, conf.attr, attr, svgProps, {
      className: className,
      style: _objectSpread(_objectSpread({
        color: props.color || conf.color
      }, conf.style), props.style),
      height: computedSize,
      width: computedSize,
      xmlns: "http://www.w3.org/2000/svg"
    }), title && /*#__PURE__*/SP_REACT.createElement("title", null, title), props.children);
  };
  return IconContext !== undefined ? /*#__PURE__*/SP_REACT.createElement(IconContext.Consumer, null, conf => elem(conf)) : elem(DefaultContext);
}

// THIS FILE IS AUTO GENERATED
function ImEllo (props) {
  return GenIcon({"attr":{"version":"1.1","viewBox":"0 0 16 16"},"child":[{"tag":"path","attr":{"d":"M8 0c-4.418 0-8 3.582-8 8s3.582 8 8 8 8-3.582 8-8-3.582-8-8-8zM12.885 9.212c-0.575 2.23-2.584 3.788-4.885 3.788s-4.31-1.558-4.885-3.788c-0.097-0.377 0.131-0.764 0.508-0.861 0.058-0.015 0.118-0.023 0.177-0.023 0.322 0 0.604 0.218 0.684 0.531 0.414 1.605 1.86 2.727 3.516 2.727s3.102-1.121 3.516-2.727c0.081-0.313 0.362-0.531 0.684-0.531 0.060 0 0.12 0.008 0.178 0.023 0.183 0.047 0.336 0.163 0.432 0.326s0.123 0.353 0.075 0.536z"},"child":[]}]})(props);
}

const API_BASE = "https://ibaios.eus/ez-deck-13/api";
const REGISTRY_KEY = 'ezdeck13_registry';
function loadRegistry() {
    try {
        const raw = localStorage.getItem(REGISTRY_KEY);
        if (!raw)
            return new Map();
        const arr = JSON.parse(raw);
        return new Map(arr.map((e) => [e.steamId, e]));
    }
    catch {
        return new Map();
    }
}
function saveRegistry(reg) {
    try {
        localStorage.setItem(REGISTRY_KEY, JSON.stringify(Array.from(reg.values())));
    }
    catch { }
}
// Map steamId -> full game data
const localizedGamesMap = new Map();
let initPromise = null;
const registryUpdateListeners = new Set();
function notifyRegistryUpdate() { registryUpdateListeners.forEach(cb => cb()); }
const installProgress = new Map();
const installProgressListeners = new Map();
const cancelFlags = new Map();
function setInstallProgress(steamId, progress) {
    if (progress === null)
        installProgress.delete(steamId);
    else
        installProgress.set(steamId, progress);
    installProgressListeners.get(steamId)?.forEach(cb => cb());
}
function subscribeInstall(steamId, cb) {
    if (!installProgressListeners.has(steamId))
        installProgressListeners.set(steamId, new Set());
    installProgressListeners.get(steamId).add(cb);
    return () => { installProgressListeners.get(steamId)?.delete(cb); };
}
function cancelInstall(steamId) {
    const jobId = installProgress.get(steamId)?.jobId;
    if (jobId)
        call("cancel_job", jobId);
    cancelFlags.set(steamId, true);
    setInstallProgress(steamId, null);
}
// Call after each await in startInstaller. If cancelled, also resets state to idle.
function checkCancelled(steamId) {
    if (!cancelFlags.get(steamId))
        return false;
    cancelFlags.delete(steamId);
    setInstallProgress(steamId, null);
    return true;
}
const COLLECTION_NAME = "Euskarazkoak";
function createOrUpdateCollection(steamIds) {
    try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const collectionStore = window.collectionStore;
        if (!collectionStore)
            return;
        const appIds = steamIds.map(id => parseInt(id, 10)).filter(id => !isNaN(id));
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const syncApps = (col) => {
            try {
                const currentApps = Array.from(col.allApps ?? []);
                const toAdd = appIds.filter(id => !currentApps.includes(id));
                const toRemove = currentApps.filter(id => !appIds.includes(id));
                if (toAdd.length === 0 && toRemove.length === 0)
                    return;
                if (toAdd.length > 0)
                    col.AddApps?.(toAdd);
                if (toRemove.length > 0)
                    col.RemoveApps?.(toRemove);
                col.Save?.();
            }
            catch { }
        };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const existing = collectionStore.userCollections?.find((c) => c.displayName === COLLECTION_NAME);
        if (existing) {
            syncApps(existing);
        }
        else {
            // CreateCollection typically creates an empty collection; add apps after a tick
            collectionStore.CreateCollection?.(COLLECTION_NAME);
            setTimeout(() => {
                try {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    const newCol = collectionStore.userCollections?.find((c) => c.displayName === COLLECTION_NAME);
                    if (newCol)
                        syncApps(newCol);
                }
                catch { }
            }, 1000);
        }
    }
    catch { }
}
function updateRegistryFromData(apiData) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const allApps = window.appStore?.allApps ?? [];
    const installedIds = new Set(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    allApps.filter((app) => app.installed).map((app) => String(app.appid)));
    const foundGames = apiData.filter(g => installedIds.has(g.steamId));
    const apiGameIds = new Set(apiData.map(g => g.steamId));
    const reg = loadRegistry();
    const newTitles = [];
    const updatedTitles = [];
    for (const game of foundGames) {
        const existing = reg.get(game.steamId);
        if (!existing) {
            reg.set(game.steamId, { id: game.id, steamId: game.steamId, lastUpdated: game.lastUpdated, state: 'discovered' });
            newTitles.push(game.title);
        }
        else if (existing.state === 'missing') {
            existing.lastUpdated = game.lastUpdated;
            if (!existing.lastInstalled) {
                existing.state = 'discovered';
                newTitles.push(game.title);
            }
            else if (new Date(game.lastUpdated) > new Date(existing.lastInstalled)) {
                existing.state = 'updateAvailable';
                updatedTitles.push(game.title);
            }
            else {
                existing.state = 'installed';
            }
        }
        else if (existing.lastInstalled && game.lastUpdated !== existing.lastUpdated && new Date(game.lastUpdated) > new Date(existing.lastInstalled)) {
            existing.lastUpdated = game.lastUpdated;
            existing.state = 'updateAvailable';
            updatedTitles.push(game.title);
        }
    }
    for (const [, entry] of reg) {
        if (!apiGameIds.has(entry.steamId) && entry.state !== 'missing')
            entry.state = 'missing';
    }
    saveRegistry(reg);
    notifyRegistryUpdate();
    createOrUpdateCollection(apiData.map(g => g.steamId));
    if (newTitles.length > 0 && toaster)
        toaster.toast({ title: "Euskarazko joko berriak daude!", body: newTitles.join(', '), duration: 7000 });
    if (updatedTitles.length > 0 && toaster)
        toaster.toast({ title: "Joko batzuen itzulpenak eguneratu dira", body: updatedTitles.join(', '), duration: 7000 });
    return foundGames;
}
function initPlugin() {
    if (!initPromise) {
        initPromise = (async () => {
            try {
                const resp = await fetch(`${API_BASE}/data/games`, { cache: 'no-store' });
                if (!resp.ok)
                    return;
                const json = await resp.json();
                if (!json.success)
                    return;
                localizedGamesMap.clear();
                for (const game of json.data)
                    localizedGamesMap.set(game.steamId, game);
                updateRegistryFromData(json.data);
            }
            catch { }
        })();
    }
    return initPromise;
}
function isGameInstalled(steamId) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const allApps = window.appStore?.allApps ?? [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return allApps.some((app) => String(app.appid) === steamId && app.installed);
}
// Shared state: module-level interval notifies the global badge component
let currentLocalizedSteamId = null;
let onGameChange = null;
// Global popup (sidebar-triggered): renders outside sidebar stacking context
let globalPopupGame = null;
let onGlobalPopupChange = null;
// --- Popup ---
const accent = "rgba(255, 155, 0, 1)";
const accentFaint = "rgba(255, 155, 0, 0.15)";
const accentBorder = "rgba(255, 155, 0, 0.45)";
const blueAccent = "rgb(0, 155, 255)";
const blueFaint = "rgba(0, 0, 55, 0.15)";
const blueBorder = "rgba(0, 255, 255, 0.45)";
function LoadingBar({ label }) {
    return (SP_JSX.jsxs("div", { style: { marginBottom: "8px" }, children: [SP_JSX.jsx("style", { children: `
        @keyframes ezdeck-bar {
          0%   { left: -50%; width: 50%; }
          100% { left: 110%; width: 50%; }
        }
      ` }), SP_JSX.jsx("p", { style: { margin: "0 0 8px", color: accent, fontSize: "0.85em" }, children: label }), SP_JSX.jsx("div", { style: {
                    height: "3px",
                    background: "rgba(255, 155, 0, 0.2)",
                    borderRadius: "2px",
                    overflow: "hidden",
                    position: "relative",
                }, children: SP_JSX.jsx("div", { style: {
                        position: "absolute",
                        height: "100%",
                        background: accent,
                        borderRadius: "2px",
                        animation: "ezdeck-bar 1.2s ease-in-out infinite",
                    } }) })] }));
}
async function startInstaller(installer, steamId) {
    const current = installProgress.get(steamId);
    if (current && current.phase !== 'done')
        return; // already in progress
    setInstallProgress(steamId, { phase: 'downloading' });
    try {
        const cacheBustedUrl = `${installer.url}?_t=${Date.now()}`;
        const fetchResp = await fetchNoCors(cacheBustedUrl);
        if (!fetchResp.ok) {
            setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[DESKARGA] HTTP ${fetchResp.status}\nURL: ${installer.url}` } });
            return;
        }
        const buffer = await fetchResp.arrayBuffer();
        if (checkCancelled(steamId))
            return;
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.length; i += 8192) {
            binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
        }
        const b64 = btoa(binary);
        const filename = installer.url.split("/").pop() ?? "installer.sh";
        const dlResult = await call("save_installer", filename, b64);
        if (checkCancelled(steamId))
            return;
        if (!dlResult.ok) {
            setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[GORDETZEA] ${dlResult.error}` } });
            return;
        }
        const localPath = dlResult.path;
        const gamePath = await call("get_game_install_path", steamId);
        if (checkCancelled(steamId))
            return;
        if (installer.command.includes('$(gamedir)') && !gamePath) {
            setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[BIDEA] Jokoaren karpeta ez da aurkitu (steamId: ${steamId})` } });
            return;
        }
        const cwd = localPath.substring(0, localPath.lastIndexOf('/'));
        const safeGamePath = (gamePath ?? '').replace(/([^a-zA-Z0-9_./-])/g, '\\$1');
        const command = installer.command.replace(/\$\(gamedir\)/g, safeGamePath);
        setInstallProgress(steamId, { phase: 'running', liveOutput: '' });
        const startResult = await call("start_command", command, cwd);
        if (checkCancelled(steamId))
            return;
        if (!startResult.ok) {
            setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[EXEKUZIOA] ${startResult.error}\nKomandoa: ${command}\nKarpeta: ${cwd}` } });
            return;
        }
        const jobId = startResult.job_id;
        // Poll until the job finishes
        while (true) {
            await new Promise(r => setTimeout(r, 1000));
            if (checkCancelled(steamId)) {
                call("cancel_job", jobId);
                break;
            }
            const status = await call("get_job_status", jobId);
            if (checkCancelled(steamId)) {
                call("cancel_job", jobId);
                break;
            }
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
            call("cleanup_job", jobId);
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
    }
    catch (e) {
        setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[EZEZAGUNA] ${e}` } });
    }
}
function InstallPopup({ game, steamId, onClose }) {
    const getPhase = () => installProgress.get(steamId)?.phase ?? 'idle';
    const [phase, setPhase] = SP_REACT.useState(getPhase);
    const [result, setResult] = SP_REACT.useState(() => installProgress.get(steamId)?.result ?? null);
    const [liveOutput, setLiveOutput] = SP_REACT.useState(() => installProgress.get(steamId)?.liveOutput ?? '');
    const [showSlowMsg, setShowSlowMsg] = SP_REACT.useState(() => {
        const p = installProgress.get(steamId)?.phase;
        return p === 'downloading' || p === 'running';
    });
    const [showDetails, setShowDetails] = SP_REACT.useState(false);
    const [cancelling, setCancelling] = SP_REACT.useState(false);
    const outputRef = SP_REACT.useRef(null);
    const [closeFocused, setCloseFocused] = SP_REACT.useState(false);
    const [focusedInstallerIdx, setFocusedInstallerIdx] = SP_REACT.useState(null);
    const [registryEntry, setRegistryEntry] = SP_REACT.useState(() => loadRegistry().get(steamId));
    const installed = isGameInstalled(steamId);
    // Sync with module-level install progress
    SP_REACT.useEffect(() => {
        return subscribeInstall(steamId, () => {
            const progress = installProgress.get(steamId);
            setPhase(progress?.phase ?? 'idle');
            setResult(progress?.result ?? null);
            setLiveOutput(progress?.liveOutput ?? '');
            if (!progress)
                setCancelling(false);
        });
    }, [steamId]);
    // Clear done state on unmount so next open starts fresh
    SP_REACT.useEffect(() => {
        return () => {
            if (installProgress.get(steamId)?.phase === 'done') {
                setInstallProgress(steamId, null);
            }
        };
    }, [steamId]);
    // Sync registry changes (e.g. install success updates state)
    SP_REACT.useEffect(() => {
        const refresh = () => setRegistryEntry(loadRegistry().get(steamId));
        registryUpdateListeners.add(refresh);
        return () => { registryUpdateListeners.delete(refresh); };
    }, [steamId]);
    SP_REACT.useEffect(() => {
        if (phase === 'downloading' || phase === 'running') {
            const t = setTimeout(() => setShowSlowMsg(true), 5000);
            return () => clearTimeout(t);
        }
        else {
            setShowSlowMsg(false);
            return;
        }
    }, [phase]);
    SP_REACT.useEffect(() => {
        if (outputRef.current) {
            outputRef.current.scrollTop = outputRef.current.scrollHeight;
        }
    }, [liveOutput]);
    return (SP_JSX.jsx("div", { onClick: onClose, style: {
            position: "fixed", inset: 0,
            background: "rgba(0, 0, 0, 0.75)",
            zIndex: 8000,
            display: "flex", alignItems: "center", justifyContent: "center",
        }, children: SP_JSX.jsxs("div", { onClick: e => e.stopPropagation(), style: {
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
            }, children: [SP_JSX.jsxs("div", { style: {
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "16px 24px 14px",
                        flexShrink: 0,
                    }, children: [SP_JSX.jsx("h3", { style: { color: accent, margin: 0, fontSize: "1.2em" }, children: game.title }), SP_JSX.jsx("button", { onClick: onClose, tabIndex: 0, onFocus: () => setCloseFocused(true), onBlur: () => setCloseFocused(false), style: {
                                background: "none", border: "none",
                                color: closeFocused ? accent : "rgba(255,255,255,0.5)",
                                cursor: "pointer", fontSize: "1.2em",
                                outline: closeFocused ? `2px solid ${accent}` : "none",
                                outlineOffset: "2px", borderRadius: "4px",
                                marginLeft: "0", flexShrink: 0, padding: 0,
                            }, children: "\u2715" })] }), SP_JSX.jsxs("div", { style: { overflowY: "auto", padding: "16px 24px 20px" }, children: [!installed && (SP_JSX.jsxs("p", { style: { margin: 0 }, children: ["Jokoa euskaraz jartzeko, ", SP_JSX.jsx("strong", { children: "lehenengo instalatu" }), " egin beharko duzu. Instala ezazu, eta sakatu berriro botoia."] })), installed && game.official && (SP_JSX.jsxs("p", { style: { margin: 0 }, children: ["Jokoaren euskarazko ", SP_JSX.jsx("strong", { children: "itzulpena ofizialki gehituta" }), " dago, ez daukazu beste ezer instalatu beharrik euskaraz erabiltzeko! Hizkuntza aldatzeko aukera izango duzu jokoaren ezarpenetan."] })), installed && !game.official && game.installers.length === 0 && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsxs("p", { style: { margin: "0 0 12px" }, children: ["Joko honek ez dauka automatikoki instalatzeko aukerarik. Hauek dira itzultzaileak emandako ", SP_JSX.jsx("strong", { children: "argibideak" }), ", zeure kabuz instala dezazun:"] }), SP_JSX.jsx("p", { style: { margin: 0, opacity: 0.8 }, children: game.instructions })] })), installed && !game.official && game.installers.length > 0 && (SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column" }, children: [registryEntry?.state === 'installed' && phase === 'idle' && (SP_JSX.jsxs("div", { style: {
                                        marginBottom: "16px",
                                        padding: "0",
                                    }, children: [SP_JSX.jsx("p", { style: { margin: "0 0 8px", fontWeight: "bold" }, children: "Dagoeneko instalatu duzu itzulpena" }), SP_JSX.jsxs("p", { style: { margin: "0 0 8px", opacity: 0.85, fontSize: "0.9em" }, children: ["Jokoa edo itzulpena ez badabil behar bezala, ", SP_JSX.jsx("strong", { children: "itzulpena berrinstala dezakezu" }), ". Halere ez bada arazoa konpontzen, leheneratu jokoaren fitxategiak Steam-ek eskaintzen dituen aukerak erabilita, eta jarri gurekin harremanetan arazoa konpontzen lagun zaitzagun."] })] })), registryEntry?.state === 'updateAvailable' && phase === 'idle' && (SP_JSX.jsxs("div", { style: {
                                        marginBottom: "16px",
                                        padding: "0",
                                    }, children: [SP_JSX.jsx("p", { style: { margin: "0 0 8px", fontWeight: "bold" }, children: "Itzulpenaren eguneratze bat eskuragarri dago." }), SP_JSX.jsx("p", { style: { margin: "0 0 8px", opacity: 0.85, fontSize: "0.9em" }, children: "Eguneratzea instalatzea gomendatzen dizugu. Baliteke jokoaren bertsio bat argitaratu delako beharrezkoa izatea, edo itzulpenak zituen akatsak zuzentzea." })] })), (phase === 'downloading' || phase === 'running') && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(LoadingBar, { label: phase === 'downloading' ? "Deskargatzen..." : "Instalatzen..." }), SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginTop: "8px", gap: "12px" }, children: [SP_JSX.jsx("div", { style: { flex: 1 }, children: showSlowMsg && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx("p", { style: { margin: "0 0 2px", fontSize: "0.8em", opacity: 0.6 }, children: "Honek bere denbora beharko du..." }), phase === 'running' && (SP_JSX.jsx("button", { onClick: () => setShowDetails(d => !d), style: {
                                                                    background: "none", border: "none",
                                                                    color: accent, cursor: "pointer",
                                                                    fontSize: "0.8em", padding: "0",
                                                                    textDecoration: "underline", textAlign: "left",
                                                                }, children: showDetails ? "Ezkutatu xehetasunak" : "Erakutsi xehetasunak" }))] })) }), SP_JSX.jsx("button", { onClick: () => { setCancelling(true); cancelInstall(steamId); }, disabled: cancelling, style: {
                                                        flexShrink: 0,
                                                        background: "none",
                                                        border: `1px solid rgba(255,255,255,0.25)`,
                                                        borderRadius: "4px",
                                                        color: cancelling ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.6)",
                                                        padding: "3px 12px",
                                                        cursor: cancelling ? "default" : "pointer",
                                                        fontSize: "0.85em",
                                                    }, children: cancelling ? "Uzten..." : "Utzi" })] }), showDetails && phase === 'running' && (SP_JSX.jsx("pre", { ref: outputRef, style: {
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
                                            }, children: liveOutput || "Ez dago irteerarik oraindik..." }))] })), phase === 'done' && result && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx("p", { style: {
                                                margin: "0 0 10px",
                                                fontSize: "1em",
                                                fontWeight: "bold",
                                                color: result.success ? "#4caf50" : "#f44336",
                                            }, children: result.success ? "Instalazioa behar bezala burutu da!" : "Huts egin du instalazioak!" }), SP_JSX.jsx("p", { style: { margin: 0, opacity: 0.8, fontSize: "0.9em" }, children: result.success
                                                ? (result.postInstallInstructions || "Orain jokoa euskaraz erabili ahalko duzu.")
                                                : "Saiatu berriro, edo jarri gurekin harremanetan, arazoa konpontzen lagundu ahal izateko." }), result.errorMsg && (SP_JSX.jsx("pre", { style: {
                                                margin: "12px 0 0",
                                                padding: "8px 10px",
                                                background: "rgba(255,255,255,0.05)",
                                                borderRadius: "0",
                                                fontSize: "0.75em",
                                                color: "#f44336",
                                                whiteSpace: "pre-wrap",
                                                wordBreak: "break-all",
                                            }, children: result.errorMsg }))] })), phase === 'idle' && (SP_JSX.jsx("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }, children: game.installers.map((installer, idx) => (SP_JSX.jsxs("div", { style: {
                                            display: "flex",
                                            flexDirection: "column",
                                            gap: "8px",
                                            padding: "14px 16px",
                                            borderTop: `1px solid ${blueBorder}`,
                                            borderRadius: "4px",
                                            boxShadow: `0 2px 12px rgba(0, 155, 255, 0.12)`,
                                            background: blueFaint,
                                        }, children: [SP_JSX.jsx("p", { style: { margin: 0, color: blueAccent, fontWeight: "bold", fontSize: "0.95em" }, children: installer.label }), installer.description && (SP_JSX.jsx("p", { style: { margin: 0, opacity: 0.8, fontSize: "0.85em" }, children: installer.description })), installer.instructions && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx("p", { style: { margin: "4px 0 0", color: accent, opacity: 0.8, fontSize: "0.85em" }, children: "Jarraibideak:" }), SP_JSX.jsx("p", { style: { margin: 0, opacity: 0.75, fontSize: "0.85em" }, children: installer.instructions })] })), SP_JSX.jsx("button", { onClick: () => startInstaller(installer, steamId), tabIndex: 0, onFocus: () => setFocusedInstallerIdx(idx), onBlur: () => setFocusedInstallerIdx(null), style: {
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
                                                }, children: "INSTALATU" })] }, idx))) }))] }))] })] }) }));
}
// --- Badge (addGlobalComponent) ---
function LocalizationBadge() {
    const [steamId, setSteamId] = SP_REACT.useState(currentLocalizedSteamId);
    const [ready, setReady] = SP_REACT.useState(false);
    const [popupOpen, setPopupOpen] = SP_REACT.useState(false);
    const [badgeFocused, setBadgeFocused] = SP_REACT.useState(false);
    const [badgeRegEntry, setBadgeRegEntry] = SP_REACT.useState(undefined);
    SP_REACT.useEffect(() => {
        onGameChange = (id) => {
            setSteamId(id);
            setPopupOpen(false);
            setReady(false);
            setBadgeRegEntry(undefined);
        };
        return () => { onGameChange = null; };
    }, []);
    SP_REACT.useEffect(() => {
        if (!steamId)
            return;
        initPlugin().then(() => {
            setBadgeRegEntry(loadRegistry().get(steamId));
            setReady(true);
        });
    }, [steamId]);
    SP_REACT.useEffect(() => {
        if (!steamId)
            return;
        const refresh = () => setBadgeRegEntry(loadRegistry().get(steamId));
        registryUpdateListeners.add(refresh);
        return () => { registryUpdateListeners.delete(refresh); };
    }, [steamId]);
    if (!steamId || !ready || badgeRegEntry?.state === 'missing')
        return null;
    const game = localizedGamesMap.get(steamId);
    if (!game)
        return null;
    const badgeLabel = badgeRegEntry?.state === 'installed' ? "Itzulpena instalatuta dago!" :
        badgeRegEntry?.state === 'updateAvailable' ? "Eguneratzea eskuragarri dago!" :
            "Joko hau euskaraz dago!";
    const buttonLabel = (badgeRegEntry?.state === 'installed' || badgeRegEntry?.state === 'updateAvailable')
        ? "Eguneratu / Desinstalatu"
        : "Jarri euskaraz";
    const closeBtn = (SP_JSX.jsx("button", { onClick: () => setSteamId(null), tabIndex: 0, style: {
            background: "none", border: "none",
            color: "rgba(255,255,255,0.4)",
            cursor: "pointer", fontSize: "0.85em",
            padding: 0, lineHeight: 1, flexShrink: 0,
        }, children: "\u2715" }));
    if (game.official) {
        return (SP_JSX.jsxs("div", { style: {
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
            }, children: [SP_JSX.jsxs("span", { style: { fontSize: "0.85em", color: "rgba(255,255,255,0.9)", fontWeight: 500, flex: 1 }, children: ["Joko hau ", SP_JSX.jsx("strong", { style: { color: accent }, children: "ofizialki euskaraz" }), " dago!"] }), closeBtn] }));
    }
    return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsxs("div", { style: {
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
                }, children: [SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }, children: [SP_JSX.jsx("span", { style: { fontSize: "0.85em", color: "rgba(255,255,255,0.9)", fontWeight: 500 }, children: badgeLabel }), closeBtn] }), SP_JSX.jsxs("button", { onClick: () => setPopupOpen(true), tabIndex: 0, onFocus: () => setBadgeFocused(true), onBlur: () => setBadgeFocused(false), style: {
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
                        }, children: [SP_JSX.jsx(ImEllo, {}), "\u00A0\u00A0\u00A0", buttonLabel] })] }), popupOpen && game && (SP_JSX.jsx(InstallPopup, { game: game, steamId: steamId, onClose: () => {
                    setPopupOpen(false);
                    setBadgeRegEntry(steamId ? loadRegistry().get(steamId) : undefined);
                } }))] }));
}
// --- Global popup (triggered from sidebar) ---
function GameInstallPopupGlobal() {
    const [game, setGame] = SP_REACT.useState(globalPopupGame);
    SP_REACT.useEffect(() => {
        onGlobalPopupChange = setGame;
        return () => { onGlobalPopupChange = null; };
    }, []);
    if (!game)
        return null;
    return (SP_JSX.jsx(InstallPopup, { game: game, steamId: game.steamId, onClose: () => {
            globalPopupGame = null;
            setGame(null);
        } }));
}
// --- Sidebar panel ---
function getInstalledFromCache() {
    if (localizedGamesMap.size === 0)
        return null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const allApps = window.appStore?.allApps ?? [];
    const installedIds = new Set(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    allApps.filter((app) => app.installed).map((app) => String(app.appid)));
    return Array.from(localizedGamesMap.values()).filter(g => installedIds.has(g.steamId));
}
function Content() {
    const [localizedGames, setLocalizedGames] = SP_REACT.useState(getInstalledFromCache);
    const [loading, setLoading] = SP_REACT.useState(false);
    const [error, setError] = SP_REACT.useState(null);
    const analyzeGames = async () => {
        setLoading(true);
        setError(null);
        try {
            const resp = await fetch(`${API_BASE}/data/games`, { cache: 'no-store' });
            if (!resp.ok)
                throw new Error(`APIko errorea: ${resp.status}`);
            const json = await resp.json();
            if (!json.success)
                throw new Error("APIak errore bat itzuli du");
            localizedGamesMap.clear();
            for (const game of json.data)
                localizedGamesMap.set(game.steamId, game);
            // Force re-run on next startup so fresh data is used next time
            initPromise = null;
            setLocalizedGames(updateRegistryFromData(json.data));
        }
        catch (e) {
            setError(e instanceof Error ? e.message : "Errore ezezaguna");
        }
        finally {
            setLoading(false);
        }
    };
    return (SP_JSX.jsxs(DFL.PanelSection, { title: "Euskarazko jokoak", children: [SP_JSX.jsxs(DFL.PanelSectionRow, { children: [SP_JSX.jsx("div", { style: { opacity: 0.7, fontSize: "0.85em" }, children: "Baliteke liburutegian instalatuta dituzun jokoek euskarazko itzulpena izatea." }), SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: analyzeGames, disabled: loading, children: loading ? "Aztertzen..." : localizedGames !== null ? "Berritu zerrenda" : "Aztertu instalatutako jokoak" })] }), error && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { color: "#ff6b6b", fontSize: "0.85em" }, children: error }) })), localizedGames !== null && localizedGames.length === 0 && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { opacity: 0.7, fontSize: "0.85em" }, children: "Ez da euskarazko itzulpenik aurkitu instalatuta dituzun jokoentzako." }) })), localizedGames !== null && localizedGames.length > 0 && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { opacity: 0.7, fontSize: "0.85em" }, children: [localizedGames.length, " jokok dute euskarazko itzulpena erabilgarri:"] }) })), localizedGames?.map((game) => (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => {
                        globalPopupGame = game;
                        onGlobalPopupChange?.(game);
                        DFL.Navigation.CloseSideMenus();
                    }, children: SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "2px" }, children: [SP_JSX.jsx("span", { style: { fontSize: "0.9em" }, children: game.title }), SP_JSX.jsxs("span", { style: { fontSize: "0.75em", opacity: 0.6 }, children: ["Azken eguneratzea: ", game.lastUpdated] })] }) }) }, game.id)))] }));
}
// --- Plugin entry ---
var index = definePlugin(() => {
    routerHook.addGlobalComponent("EzDeck13Badge", LocalizationBadge);
    routerHook.addGlobalComponent("EzDeck13GamePopup", GameInstallPopupGlobal);
    let initTriggered = false;
    let lastPath = '';
    const interval = setInterval(() => {
        // Delay init until appStore is populated so toasts render correctly
        if (!initTriggered) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const allApps = window.appStore?.allApps ?? [];
            if (allApps.length > 0) {
                initTriggered = true;
                initPlugin();
            }
        }
        const path = window.location.pathname;
        if (path === lastPath)
            return;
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
        titleView: SP_JSX.jsx("div", { className: DFL.staticClasses.Title, children: "Ez Deck 13" }),
        content: SP_JSX.jsx(Content, {}),
        icon: SP_JSX.jsx(ImEllo, {}),
        onDismount() {
            clearInterval(interval);
            routerHook.removeGlobalComponent("EzDeck13Badge");
            routerHook.removeGlobalComponent("EzDeck13GamePopup");
        },
    };
});

export { index as default };
//# sourceMappingURL=index.js.map
