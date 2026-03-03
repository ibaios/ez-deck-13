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
const routerHook = api.routerHook;
const toaster = api.toaster;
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
const localizedSteamIds = new Set();
let fetchPromise = null;
function ensureLocalizedIds() {
    if (!fetchPromise) {
        fetchPromise = (async () => {
            try {
                const resp = await fetch(`${API_BASE}/data/games`);
                if (!resp.ok)
                    return;
                const json = await resp.json();
                if (!json.success)
                    return;
                for (const game of json.data)
                    localizedSteamIds.add(game.steamId);
            }
            catch { }
        })();
    }
    return fetchPromise;
}
// Shared state: module-level interval notifies the global badge component
let currentLocalizedSteamId = null;
let onGameChange = null;
// Badge rendered by addGlobalComponent — lives in the main Steam UI, always mounted
function LocalizationBadge() {
    const [steamId, setSteamId] = SP_REACT.useState(currentLocalizedSteamId);
    SP_REACT.useEffect(() => {
        onGameChange = setSteamId;
        return () => { onGameChange = null; };
    }, []);
    if (!steamId)
        return null;
    return (SP_JSX.jsxs("div", { style: {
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
        }, children: [SP_JSX.jsx("span", { style: { fontSize: "0.85em", color: "rgba(255,255,255,0.9)", fontWeight: 500 }, children: "Joko hau euskaraz dago!" }), SP_JSX.jsxs("button", { onClick: () => {
                    toaster.toast({ title: "Laster!", body: "Instalazio aukera hemen egongo da.", duration: 4000 });
                }, style: {
                    background: "rgba(255,155,0,0.15)",
                    border: "1px solid rgba(255,255,255,0.3)",
                    borderRadius: "4px",
                    color: "rgba(255,155,0,1)",
                    padding: "6px 12px",
                    cursor: "pointer",
                    fontSize: "1em",
                    fontWeight: "bold",
                }, children: [SP_JSX.jsx(ImEllo, {}), "\u00A0\u00A0\u00A0Jarri euskaraz"] })] }));
}
// Sidebar panel content
function Content() {
    const [localizedGames, setLocalizedGames] = SP_REACT.useState(null);
    const [loading, setLoading] = SP_REACT.useState(false);
    const [error, setError] = SP_REACT.useState(null);
    const analyzeGames = async () => {
        setLoading(true);
        setError(null);
        setLocalizedGames(null);
        try {
            const resp = await fetch(`${API_BASE}/data/games`);
            if (!resp.ok)
                throw new Error(`APIko errorea: ${resp.status}`);
            const json = await resp.json();
            if (!json.success)
                throw new Error("APIak errore bat itzuli du");
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const allApps = window.appStore?.allApps ?? [];
            const installedIds = new Set(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            allApps.filter((app) => app.installed).map((app) => String(app.appid)));
            const results = json.data.filter((game) => installedIds.has(game.steamId));
            setLocalizedGames(results);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : "Errore ezezaguna");
        }
        finally {
            setLoading(false);
        }
    };
    return (SP_JSX.jsxs(DFL.PanelSection, { title: "Euskarazko jokoak", children: [SP_JSX.jsxs(DFL.PanelSectionRow, { children: [SP_JSX.jsx("div", { style: { opacity: 0.7, fontSize: "0.85em" }, children: "Baliteke liburutegian instalatuta dituzun jokoek euskarazko itzulpena izatea." }), SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: analyzeGames, disabled: loading, children: loading ? "Aztertzen..." : "Aztertu instalatutako jokoak" })] }), error && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { color: "#ff6b6b", fontSize: "0.85em" }, children: error }) })), localizedGames !== null && localizedGames.length === 0 && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { opacity: 0.7, fontSize: "0.85em" }, children: "Ez da euskarazko itzulpenik aurkitu instalatuta dituzun jokoentzako." }) })), localizedGames !== null && localizedGames.length > 0 && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { opacity: 0.7, fontSize: "0.85em" }, children: [localizedGames.length, " jokok dute euskarazko itzulpena erabilgarri:"] }) })), localizedGames?.map((game) => (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => { }, children: SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "2px" }, children: [SP_JSX.jsx("span", { style: { fontSize: "0.9em" }, children: game.title }), SP_JSX.jsxs("span", { style: { fontSize: "0.75em", opacity: 0.6 }, children: ["Azken eguneratzea: ", game.lastUpdated] })] }) }) }, game.id)))] }));
}
var index = definePlugin(() => {
    ensureLocalizedIds();
    routerHook.addGlobalComponent("EzDeck13Badge", LocalizationBadge);
    let lastPath = '';
    const interval = setInterval(() => {
        const path = window.location.pathname;
        if (path === lastPath)
            return;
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
        titleView: SP_JSX.jsx("div", { className: DFL.staticClasses.Title, children: "Ez Deck 13" }),
        content: SP_JSX.jsx(Content, {}),
        icon: SP_JSX.jsx(ImEllo, {}),
        onDismount() {
            clearInterval(interval);
            routerHook.removeGlobalComponent("EzDeck13Badge");
        },
    };
});

export { index as default };
//# sourceMappingURL=index.js.map
