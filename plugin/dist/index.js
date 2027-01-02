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

// THIS FILE IS AUTO GENERATED
function FaItchIo (props) {
  return GenIcon({"attr":{"viewBox":"0 0 512 512"},"child":[{"tag":"path","attr":{"d":"M71.92 34.77C50.2 47.67 7.4 96.84 7 109.73v21.34c0 27.06 25.29 50.84 48.25 50.84 27.57 0 50.54-22.85 50.54-50 0 27.12 22.18 50 49.76 50s49-22.85 49-50c0 27.12 23.59 50 51.16 50h.5c27.57 0 51.16-22.85 51.16-50 0 27.12 21.47 50 49 50s49.76-22.85 49.76-50c0 27.12 23 50 50.54 50 23 0 48.25-23.78 48.25-50.84v-21.34c-.4-12.9-43.2-62.07-64.92-75C372.56 32.4 325.76 32 256 32S91.14 33.1 71.92 34.77zm132.32 134.39c-22 38.4-77.9 38.71-99.85.25-13.17 23.14-43.17 32.07-56 27.66-3.87 40.15-13.67 237.13 17.73 269.15 80 18.67 302.08 18.12 379.76 0 31.65-32.27 21.32-232 17.75-269.15-12.92 4.44-42.88-4.6-56-27.66-22 38.52-77.85 38.1-99.85-.24-7.1 12.49-23.05 28.94-51.76 28.94a57.54 57.54 0 0 1-51.75-28.94zm-41.58 53.77c16.47 0 31.09 0 49.22 19.78a436.91 436.91 0 0 1 88.18 0C318.22 223 332.85 223 349.31 223c52.33 0 65.22 77.53 83.87 144.45 17.26 62.15-5.52 63.67-33.95 63.73-42.15-1.57-65.49-32.18-65.49-62.79-39.25 6.43-101.93 8.79-155.55 0 0 30.61-23.34 61.22-65.49 62.79-28.42-.06-51.2-1.58-33.94-63.73 18.67-67 31.56-144.45 83.88-144.45zM256 270.79s-44.38 40.77-52.35 55.21l29-1.17v25.32c0 1.55 21.34.16 23.33.16 11.65.54 23.31 1 23.31-.16v-25.28l29 1.17c-8-14.48-52.35-55.24-52.35-55.24z"},"child":[]}]})(props);
}function FaSteam (props) {
  return GenIcon({"attr":{"viewBox":"0 0 496 512"},"child":[{"tag":"path","attr":{"d":"M496 256c0 137-111.2 248-248.4 248-113.8 0-209.6-76.3-239-180.4l95.2 39.3c6.4 32.1 34.9 56.4 68.9 56.4 39.2 0 71.9-32.4 70.2-73.5l84.5-60.2c52.1 1.3 95.8-40.9 95.8-93.5 0-51.6-42-93.5-93.7-93.5s-93.7 42-93.7 93.5v1.2L176.6 279c-15.5-.9-30.7 3.4-43.5 12.1L0 236.1C10.2 108.4 117.1 8 247.6 8 384.8 8 496 119 496 256zM155.7 384.3l-30.5-12.6a52.79 52.79 0 0 0 27.2 25.8c26.9 11.2 57.8-1.6 69-28.4 5.4-13 5.5-27.3.1-40.3-5.4-13-15.5-23.2-28.5-28.6-12.9-5.4-26.7-5.2-38.9-.6l31.5 13c19.8 8.2 29.2 30.9 20.9 50.7-8.3 19.9-31 29.2-50.8 21zm173.8-129.9c-34.4 0-62.4-28-62.4-62.3s28-62.3 62.4-62.3 62.4 28 62.4 62.3-27.9 62.3-62.4 62.3zm.1-15.6c25.9 0 46.9-21 46.9-46.8 0-25.9-21-46.8-46.9-46.8s-46.9 21-46.9 46.8c.1 25.8 21.1 46.8 46.9 46.8z"},"child":[]}]})(props);
}function FaCog (props) {
  return GenIcon({"attr":{"viewBox":"0 0 512 512"},"child":[{"tag":"path","attr":{"d":"M487.4 315.7l-42.6-24.6c4.3-23.2 4.3-47 0-70.2l42.6-24.6c4.9-2.8 7.1-8.6 5.5-14-11.1-35.6-30-67.8-54.7-94.6-3.8-4.1-10-5.1-14.8-2.3L380.8 110c-17.9-15.4-38.5-27.3-60.8-35.1V25.8c0-5.6-3.9-10.5-9.4-11.7-36.7-8.2-74.3-7.8-109.2 0-5.5 1.2-9.4 6.1-9.4 11.7V75c-22.2 7.9-42.8 19.8-60.8 35.1L88.7 85.5c-4.9-2.8-11-1.9-14.8 2.3-24.7 26.7-43.6 58.9-54.7 94.6-1.7 5.4.6 11.2 5.5 14L67.3 221c-4.3 23.2-4.3 47 0 70.2l-42.6 24.6c-4.9 2.8-7.1 8.6-5.5 14 11.1 35.6 30 67.8 54.7 94.6 3.8 4.1 10 5.1 14.8 2.3l42.6-24.6c17.9 15.4 38.5 27.3 60.8 35.1v49.2c0 5.6 3.9 10.5 9.4 11.7 36.7 8.2 74.3 7.8 109.2 0 5.5-1.2 9.4-6.1 9.4-11.7v-49.2c22.2-7.9 42.8-19.8 60.8-35.1l42.6 24.6c4.9 2.8 11 1.9 14.8-2.3 24.7-26.7 43.6-58.9 54.7-94.6 1.5-5.5-.7-11.3-5.6-14.1zM256 336c-44.1 0-80-35.9-80-80s35.9-80 80-80 80 35.9 80 80-35.9 80-80 80z"},"child":[]}]})(props);
}function FaEye (props) {
  return GenIcon({"attr":{"viewBox":"0 0 576 512"},"child":[{"tag":"path","attr":{"d":"M572.52 241.4C518.29 135.59 410.93 64 288 64S57.68 135.64 3.48 241.41a32.35 32.35 0 0 0 0 29.19C57.71 376.41 165.07 448 288 448s230.32-71.64 284.52-177.41a32.35 32.35 0 0 0 0-29.19zM288 400a144 144 0 1 1 144-144 143.93 143.93 0 0 1-144 144zm0-240a95.31 95.31 0 0 0-25.31 3.79 47.85 47.85 0 0 1-66.9 66.9A95.78 95.78 0 1 0 288 160z"},"child":[]}]})(props);
}function FaSync (props) {
  return GenIcon({"attr":{"viewBox":"0 0 512 512"},"child":[{"tag":"path","attr":{"d":"M440.65 12.57l4 82.77A247.16 247.16 0 0 0 255.83 8C134.73 8 33.91 94.92 12.29 209.82A12 12 0 0 0 24.09 224h49.05a12 12 0 0 0 11.67-9.26 175.91 175.91 0 0 1 317-56.94l-101.46-4.86a12 12 0 0 0-12.57 12v47.41a12 12 0 0 0 12 12H500a12 12 0 0 0 12-12V12a12 12 0 0 0-12-12h-47.37a12 12 0 0 0-11.98 12.57zM255.83 432a175.61 175.61 0 0 1-146-77.8l101.8 4.87a12 12 0 0 0 12.57-12v-47.4a12 12 0 0 0-12-12H12a12 12 0 0 0-12 12V500a12 12 0 0 0 12 12h47.35a12 12 0 0 0 12-12.6l-4.15-82.57A247.17 247.17 0 0 0 255.83 504c121.11 0 221.93-86.92 243.55-201.82a12 12 0 0 0-11.8-14.18h-49.05a12 12 0 0 0-11.67 9.26A175.86 175.86 0 0 1 255.83 432z"},"child":[]}]})(props);
}

// THIS FILE IS AUTO GENERATED
function BiSolidOffer (props) {
  return GenIcon({"attr":{"viewBox":"0 0 24 24"},"child":[{"tag":"path","attr":{"d":"m20.749 12 1.104-1.908a1 1 0 0 0-.365-1.366l-1.91-1.104v-2.2a1 1 0 0 0-1-1h-2.199l-1.103-1.909a1.008 1.008 0 0 0-.607-.466.993.993 0 0 0-.759.1L12 3.251l-1.91-1.105a1 1 0 0 0-1.366.366L7.62 4.422H5.421a1 1 0 0 0-1 1v2.199l-1.91 1.104a.998.998 0 0 0-.365 1.367L3.25 12l-1.104 1.908a1.004 1.004 0 0 0 .364 1.367l1.91 1.104v2.199a1 1 0 0 0 1 1h2.2l1.104 1.91a1.01 1.01 0 0 0 .866.5c.174 0 .347-.046.501-.135l1.908-1.104 1.91 1.104a1.001 1.001 0 0 0 1.366-.365l1.103-1.91h2.199a1 1 0 0 0 1-1v-2.199l1.91-1.104a1 1 0 0 0 .365-1.367L20.749 12zM9.499 6.99a1.5 1.5 0 1 1-.001 3.001 1.5 1.5 0 0 1 .001-3.001zm.3 9.6-1.6-1.199 6-8 1.6 1.199-6 8zm4.7.4a1.5 1.5 0 1 1 .001-3.001 1.5 1.5 0 0 1-.001 3.001z"},"child":[]}]})(props);
}

// THIS FILE IS AUTO GENERATED
function SiEpicgames (props) {
  return GenIcon({"attr":{"role":"img","viewBox":"0 0 24 24"},"child":[{"tag":"path","attr":{"d":"M3.537 0C2.165 0 1.66.506 1.66 1.879V18.44a4.262 4.262 0 00.02.433c.031.3.037.59.316.92.027.033.311.245.311.245.153.075.258.13.43.2l8.335 3.491c.433.199.614.276.928.27h.002c.314.006.495-.071.928-.27l8.335-3.492c.172-.07.277-.124.43-.2 0 0 .284-.211.311-.243.28-.33.285-.621.316-.92a4.261 4.261 0 00.02-.434V1.879c0-1.373-.506-1.88-1.878-1.88zm13.366 3.11h.68c1.138 0 1.688.553 1.688 1.696v1.88h-1.374v-1.8c0-.369-.17-.54-.523-.54h-.235c-.367 0-.537.17-.537.539v5.81c0 .369.17.54.537.54h.262c.353 0 .523-.171.523-.54V8.619h1.373v2.143c0 1.144-.562 1.71-1.7 1.71h-.694c-1.138 0-1.7-.566-1.7-1.71V4.82c0-1.144.562-1.709 1.7-1.709zm-12.186.08h3.114v1.274H6.117v2.603h1.648v1.275H6.117v2.774h1.74v1.275h-3.14zm3.816 0h2.198c1.138 0 1.7.564 1.7 1.708v2.445c0 1.144-.562 1.71-1.7 1.71h-.799v3.338h-1.4zm4.53 0h1.4v9.201h-1.4zm-3.13 1.235v3.392h.575c.354 0 .523-.171.523-.54V4.965c0-.368-.17-.54-.523-.54zm-3.74 10.147a1.708 1.708 0 01.591.108 1.745 1.745 0 01.49.299l-.452.546a1.247 1.247 0 00-.308-.195.91.91 0 00-.363-.068.658.658 0 00-.28.06.703.703 0 00-.224.163.783.783 0 00-.151.243.799.799 0 00-.056.299v.008a.852.852 0 00.056.31.7.7 0 00.157.245.736.736 0 00.238.16.774.774 0 00.303.058.79.79 0 00.445-.116v-.339h-.548v-.565H7.37v1.255a2.019 2.019 0 01-.524.307 1.789 1.789 0 01-.683.123 1.642 1.642 0 01-.602-.107 1.46 1.46 0 01-.478-.3 1.371 1.371 0 01-.318-.455 1.438 1.438 0 01-.115-.58v-.008a1.426 1.426 0 01.113-.57 1.449 1.449 0 01.312-.46 1.418 1.418 0 01.474-.309 1.58 1.58 0 01.598-.111 1.708 1.708 0 01.045 0zm11.963.008a2.006 2.006 0 01.612.094 1.61 1.61 0 01.507.277l-.386.546a1.562 1.562 0 00-.39-.205 1.178 1.178 0 00-.388-.07.347.347 0 00-.208.052.154.154 0 00-.07.127v.008a.158.158 0 00.022.084.198.198 0 00.076.066.831.831 0 00.147.06c.062.02.14.04.236.061a3.389 3.389 0 01.43.122 1.292 1.292 0 01.328.17.678.678 0 01.207.24.739.739 0 01.071.337v.008a.865.865 0 01-.081.382.82.82 0 01-.229.285 1.032 1.032 0 01-.353.18 1.606 1.606 0 01-.46.061 2.16 2.16 0 01-.71-.116 1.718 1.718 0 01-.593-.346l.43-.514c.277.223.578.335.9.335a.457.457 0 00.236-.05.157.157 0 00.082-.142v-.008a.15.15 0 00-.02-.077.204.204 0 00-.073-.066.753.753 0 00-.143-.062 2.45 2.45 0 00-.233-.062 5.036 5.036 0 01-.413-.113 1.26 1.26 0 01-.331-.16.72.72 0 01-.222-.243.73.73 0 01-.082-.36v-.008a.863.863 0 01.074-.359.794.794 0 01.214-.283 1.007 1.007 0 01.34-.185 1.423 1.423 0 01.448-.066 2.006 2.006 0 01.025 0zm-9.358.025h.742l1.183 2.81h-.825l-.203-.499H8.623l-.198.498h-.81zm2.197.02h.814l.663 1.08.663-1.08h.814v2.79h-.766v-1.602l-.711 1.091h-.016l-.707-1.083v1.593h-.754zm3.469 0h2.235v.658h-1.473v.422h1.334v.61h-1.334v.442h1.493v.658h-2.255zm-5.3.897l-.315.793h.624zm-1.145 5.19h8.014l-4.09 1.348z"},"child":[]}]})(props);
}function SiGogdotcom (props) {
  return GenIcon({"attr":{"role":"img","viewBox":"0 0 24 24"},"child":[{"tag":"path","attr":{"d":"M7.15 15.24H4.36a.4.4 0 0 0-.4.4v2c0 .21.18.4.4.4h2.8v1.32h-3.5c-.56 0-1.02-.46-1.02-1.03v-3.39c0-.56.46-1.02 1.03-1.02h3.48v1.32zM8.16 11.54c0 .58-.47 1.05-1.05 1.05H2.63v-1.35h3.78a.4.4 0 0 0 .4-.4V6.39a.4.4 0 0 0-.4-.4H4.39a.4.4 0 0 0-.41.4v2.02c0 .23.18.4.4.4H6v1.35H3.68c-.58 0-1.05-.46-1.05-1.04V5.68c0-.57.47-1.04 1.05-1.04H7.1c.58 0 1.05.47 1.05 1.04v5.86zM21.36 19.36h-1.32v-4.12h-.93a.4.4 0 0 0-.4.4v3.72h-1.33v-4.12h-.93a.4.4 0 0 0-.4.4v3.72h-1.33v-4.42c0-.56.46-1.02 1.03-1.02h5.61v5.44zM21.37 11.54c0 .58-.47 1.05-1.05 1.05h-4.48v-1.35h3.78a.4.4 0 0 0 .4-.4V6.39a.4.4 0 0 0-.4-.4h-2.03a.4.4 0 0 0-.4.4v2.02c0 .23.18.4.4.4h1.62v1.35H16.9c-.58 0-1.05-.46-1.05-1.04V5.68c0-.57.47-1.04 1.05-1.04h3.43c.58 0 1.05.47 1.05 1.04v5.86zM13.72 4.64h-3.44c-.58 0-1.04.47-1.04 1.04v3.44c0 .58.46 1.04 1.04 1.04h3.44c.57 0 1.04-.46 1.04-1.04V5.68c0-.57-.47-1.04-1.04-1.04m-.3 1.75v2.02a.4.4 0 0 1-.4.4h-2.03a.4.4 0 0 1-.4-.4V6.4c0-.22.17-.4.4-.4H13c.23 0 .4.18.4.4zM12.63 13.92H9.24c-.57 0-1.03.46-1.03 1.02v3.39c0 .57.46 1.03 1.03 1.03h3.39c.57 0 1.03-.46 1.03-1.03v-3.39c0-.56-.46-1.02-1.03-1.02m-.3 1.72v2a.4.4 0 0 1-.4.4v-.01H9.94a.4.4 0 0 1-.4-.4v-1.99c0-.22.18-.4.4-.4h2c.22 0 .4.18.4.4zM23.49 1.1a1.74 1.74 0 0 0-1.24-.52H1.75A1.74 1.74 0 0 0 0 2.33v19.34a1.74 1.74 0 0 0 1.75 1.75h20.5A1.74 1.74 0 0 0 24 21.67V2.33c0-.48-.2-.92-.51-1.24m0 20.58a1.23 1.23 0 0 1-1.24 1.24H1.75A1.23 1.23 0 0 1 .5 21.67V2.33a1.23 1.23 0 0 1 1.24-1.24h20.5a1.24 1.24 0 0 1 1.24 1.24v19.34z"},"child":[]}]})(props);
}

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
const steamApps = () => window.SteamClient?.Apps;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const activeLaunches = new Set();
function canLaunchViaSteam() {
    const a = steamApps();
    return typeof a?.AddShortcut === "function" && typeof a?.RunGame === "function" && typeof a?.RemoveShortcut === "function";
}
function readGameId(appId) {
    try {
        const gid = window.appStore?.m_mapApps?.get?.(appId >>> 0)?.gameid;
        return typeof gid === "string" && gid.length > 0 ? gid : null;
    }
    catch {
        return null;
    }
}
function computedGameId(appId) {
    return ((BigInt(appId >>> 0) << 32n) | 0x02000000n).toString();
}
/** Picks a Proton compatibility tool name: Proton Experimental if available,
 *  otherwise the first Proton Steam offers for this app. */
async function pickProtonTool(appId) {
    const fallback = "proton_experimental";
    try {
        const tools = (await steamApps()?.GetAvailableCompatTools?.(appId)) ?? [];
        const names = tools.map(t => String(t?.strToolName ?? "")).filter(Boolean);
        if (names.includes(fallback))
            return fallback;
        return names.find(n => /proton/i.test(n)) ?? fallback;
    }
    catch {
        return fallback;
    }
}
/** Creates the shortcut and starts it. Throws if Steam refuses. */
async function launchViaSteam(name, exePath, startDir, opts = {}) {
    const a = steamApps();
    const appId = await a.AddShortcut(name, exePath, startDir, opts.launchOptions ?? "");
    if (typeof appId !== "number" || appId <= 0)
        throw new Error(`AddShortcut-ek ez du appId baliodunik itzuli (${appId})`);
    try {
        a.SetShortcutName?.(appId, name);
    }
    catch { }
    if (opts.launchOptions) {
        try {
            a.SetAppLaunchOptions?.(appId, opts.launchOptions);
        }
        catch { }
    }
    if (opts.proton) {
        if (typeof a.SpecifyCompatTool !== "function") {
            try {
                a.RemoveShortcut?.(appId);
            }
            catch { }
            throw new Error("Steam-ek ez du SpecifyCompatTool eskaintzen (Proton)");
        }
        a.SpecifyCompatTool(appId, await pickProtonTool(appId));
    }
    // Wait for Steam to register the shortcut's gameid (needed by RunGame)
    let gameId = null;
    for (let t = 0; t < 5000 && !gameId; t += 250) {
        await sleep(250);
        gameId = readGameId(appId);
    }
    const launch = {
        appId,
        gameId: gameId ?? computedGameId(appId),
        sawRunning: false,
        stopped: false,
        ended: false,
        unregister: () => { },
    };
    try {
        const sub = window.SteamClient?.GameSessions?.RegisterForAppLifetimeNotifications?.((n) => {
            try {
                if ((n?.unAppID >>> 0) !== (appId >>> 0))
                    return;
                if (n.bRunning)
                    launch.sawRunning = true;
                else if (launch.sawRunning)
                    launch.stopped = true;
            }
            catch { }
        });
        launch.unregister = () => { try {
            sub?.unregister?.();
        }
        catch { } };
    }
    catch { }
    activeLaunches.add(launch);
    try {
        a.RunGame(launch.gameId, "", -1, 100);
    }
    catch (e) {
        await endSteamLaunch(launch);
        throw e;
    }
    return launch;
}
const endPromises = new WeakMap();
/** Stops the app if still running, then removes the shortcut. Idempotent:
 *  later calls return the same promise, which settles when it is really over. */
function endSteamLaunch(launch, waitMs = 5000) {
    const pending = endPromises.get(launch);
    if (pending)
        return pending;
    launch.ended = true;
    const p = doEndSteamLaunch(launch, waitMs);
    endPromises.set(launch, p);
    return p;
}
async function doEndSteamLaunch(launch, waitMs) {
    const a = steamApps();
    try {
        for (let t = 0; t < waitMs && launch.sawRunning && !launch.stopped; t += 250)
            await sleep(250);
        if (!launch.stopped) {
            try {
                a?.TerminateApp?.(launch.gameId, false);
            }
            catch { }
            for (let t = 0; t < 5000 && launch.sawRunning && !launch.stopped; t += 250)
                await sleep(250);
        }
    }
    finally {
        try {
            a?.RemoveShortcut?.(launch.appId);
        }
        catch { }
        launch.unregister();
        activeLaunches.delete(launch);
    }
}
/** For plugin unload: remove every temporary shortcut immediately. */
function endAllSteamLaunches() {
    for (const l of Array.from(activeLaunches))
        endSteamLaunch(l, 0).catch(() => { });
}

const FEATURE_LABELS = {
    badge: "Jokoaren orriko burbuila",
    library: "Liburutegiko 'Euskaraz' atala",
    popup: "Instalazio leihoa",
    panel: "Alboko panela",
    core: "Hasieratzea",
    unifideck: "Unifideck-eko jokoekin integrazioa",
    heroic: "Heroic-eko jokoekin integrazioa",
    emudeck: "EmuDeck-eko jokoekin integrazioa",
};
const disabled = new Map();
const listeners$3 = new Set();
function notify$2() {
    listeners$3.forEach(cb => { try {
        cb();
    }
    catch { } });
}
function isDisabled(feature) {
    return disabled.has(feature);
}
function getDisabledFeatures() {
    return Array.from(disabled.entries());
}
function onSafetyChange(cb) {
    listeners$3.add(cb);
    return () => { listeners$3.delete(cb); };
}
function reportError(feature, error, where) {
    try {
        console.error(`[Ez Deck 13] Error in "${feature}"${where ? ` (${where})` : ""}:`, error);
    }
    catch { }
    if (disabled.has(feature))
        return;
    let msg = "Errore ezezaguna";
    try {
        msg = error instanceof Error ? error.message : String(error);
    }
    catch { }
    disabled.set(feature, msg);
    // Deferred: we may be in the middle of a Steam render right now.
    setTimeout(() => {
        notify$2();
        try {
            toaster.toast({
                title: "Ez Deck 13: errore bat gertatu da",
                body: `${FEATURE_LABELS[feature]} desgaitu egin da. Steam-ek normal jarraituko du.`,
                duration: 7000,
            });
        }
        catch { }
    }, 0);
}
function resetFeatures() {
    disabled.clear();
    setTimeout(notify$2, 0);
}
/**
 * Runs `fn` unless the feature is disabled. On error, disables the feature and
 * returns `fallback`. Use ONLY around code that does not call React hooks —
 * skipping hook calls on later renders would itself crash React.
 */
function guard(feature, where, fallback, fn) {
    if (disabled.has(feature))
        return fallback;
    try {
        return fn();
    }
    catch (e) {
        reportError(feature, e, where);
        return fallback;
    }
}
/**
 * Like `guard`, but always runs `fn` even if the feature is disabled. Use for
 * structural patch code whose execution must stay identical between renders.
 */
function attempt(feature, where, fallback, fn) {
    try {
        return fn();
    }
    catch (e) {
        reportError(feature, e, where);
        return fallback;
    }
}
/**
 * React error boundary: catches render errors from plugin components so they
 * never reach Steam's own boundary ("An error occurred while rendering this content").
 */
class SafeBoundary extends SP_REACT.Component {
    constructor() {
        super(...arguments);
        this.state = { failed: false };
        this.unsubscribe = null;
    }
    static getDerivedStateFromError() {
        return { failed: true };
    }
    componentDidCatch(error, info) {
        reportError(this.props.feature, error, "render");
        try {
            console.error("[Ez Deck 13] Component stack:", info?.componentStack);
        }
        catch { }
    }
    componentDidMount() {
        // Re-render when features are disabled / re-enabled
        this.unsubscribe = onSafetyChange(() => {
            try {
                if (!isDisabled(this.props.feature) && this.state.failed)
                    this.setState({ failed: false });
                else
                    this.forceUpdate();
            }
            catch { }
        });
    }
    componentWillUnmount() {
        this.unsubscribe?.();
    }
    render() {
        if (this.state.failed || isDisabled(this.props.feature))
            return this.props.fallback ?? null;
        return this.props.children ?? null;
    }
}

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

const FIRST_CHECK_DELAY_MS = 15000;
const TICK_MS = 5 * 60000;
const CHECK_INTERVAL_MS = 6 * 3600000;
const ERROR_RETRY_MS = 3600000;
const INSTALL_TYPE_UPDATE = 2; // Decky's InstallType.UPDATE
const PROMPT_EVENT = "loader/add_plugin_install_prompt";
const VERSION_KEY = "ezdeck13_version";
let state = { phase: "idle" };
const listeners$2 = new Set();
let running = null;
let disposed = false;
let nextCheckAt = 0;
const toastedErrors = new Set();
function setState(next) {
    state = next;
    listeners$2.forEach(cb => { try {
        cb();
    }
    catch { } });
}
function useUpdateState() {
    const [s, setS] = SP_REACT.useState(state);
    SP_REACT.useEffect(() => {
        const cb = () => setS(state);
        listeners$2.add(cb);
        return () => { listeners$2.delete(cb); };
    }, []);
    return s;
}
const deckyBackend = () => window.DeckyBackend;
/**
 * While installing, answer Decky's confirmation prompt for this exact
 * plugin+version ourselves; any other prompt goes to Decky's own listeners.
 * Returns the confirm call (null if the prompt could not be intercepted) and
 * a function that restores Decky's listeners.
 */
function interceptInstallPrompt(name, version) {
    const backend = deckyBackend();
    const map = backend?.eventListeners;
    if (!(map instanceof Map))
        return { confirmed: () => null, restore: () => { } };
    let confirm = null;
    const original = map.get(PROMPT_EVENT);
    const interceptor = (artifact, ver, requestId, ...rest) => {
        if (!confirm && artifact === name && ver === version) {
            confirm = backend.call("utilities/confirm_plugin_install", requestId);
            return;
        }
        original?.forEach(l => { try {
            l(artifact, ver, requestId, ...rest);
        }
        catch (e) {
            console.error(e);
        } });
    };
    map.set(PROMPT_EVENT, new Set([interceptor]));
    return {
        confirmed: () => confirm,
        restore: () => {
            if (!map.get(PROMPT_EVENT)?.has(interceptor))
                return;
            if (original)
                map.set(PROMPT_EVENT, original);
            else
                map.delete(PROMPT_EVENT);
        },
    };
}
async function installWithDecky(dl) {
    const backend = deckyBackend();
    if (typeof backend?.call !== "function")
        throw new Error("Decky Loaderren instalatzailea ez dago eskuragarri");
    const { confirmed, restore } = interceptInstallPrompt(dl.name, dl.version);
    try {
        // Decky emits the prompt before it replies, so it has been handled once this resolves
        await backend.call("utilities/install_plugin", `file://${dl.path}`, dl.name, dl.version, dl.sha256, INSTALL_TYPE_UPDATE);
    }
    finally {
        restore();
    }
    const confirm = confirmed();
    if (!confirm)
        return { phase: "awaitingConfirm", current: state.current, version: dl.version };
    setState({ phase: "installing", current: state.current, version: dl.version });
    await confirm;
    // On success Decky has already replaced (and dismounted) this instance.
    if (disposed)
        return state;
    throw new Error("Decky Loaderrek ez du eguneratzea instalatu (ikusi Deckyren erregistroak)");
}
/**
 * Check for a newer release and, if `install`, download, verify and install it.
 * Only one run at a time; a second call gets the running one.
 */
function runUpdate(opts) {
    if (running)
        return running;
    running = (async () => {
        let target;
        try {
            setState({ ...state, phase: "checking", error: undefined, busy: undefined });
            const res = await call("check_plugin_update");
            if (!res.ok)
                throw new Error(res.error || "Ezin izan da egiaztatu");
            const current = res.current;
            if (!res.update)
                return { phase: "upToDate", current };
            target = res.update.version;
            if (!opts.install)
                return { phase: "available", current, version: target };
            if (opts.isBusy())
                return { phase: "available", current, version: target, busy: true };
            setState({ phase: "downloading", current, version: target });
            const dl = await call("download_plugin_update", target);
            if (!dl.ok || !dl.path || !dl.sha256 || !dl.name || !dl.version)
                throw new Error(dl.error || "Deskargak huts egin du");
            if (opts.isBusy())
                return { phase: "available", current, version: target, busy: true };
            if (opts.auto) {
                toaster.toast({ title: "Ez Deck 13 eguneratzen", body: `${current} → ${target} bertsioa instalatzen...`, duration: 5000 });
            }
            return await installWithDecky({ path: dl.path, sha256: dl.sha256, name: dl.name, version: dl.version });
        }
        catch (e) {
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
        if (!disposed)
            setState(result);
        return result;
    });
    return running;
}
let wake = null;
/** Check now instead of at the next scheduled time (e.g. auto-update just turned on). */
function wakeUpdater() { wake?.(); }
/** Periodic automatic update: shortly after load, then every few hours. */
function startUpdater(opts) {
    disposed = false;
    nextCheckAt = Date.now() + FIRST_CHECK_DELAY_MS;
    const tick = async () => {
        if (disposed || running || !opts.isEnabled() || Date.now() < nextCheckAt)
            return;
        const result = await runUpdate({ install: true, isBusy: opts.isBusy, auto: true });
        if (result.phase === "available" && result.busy)
            nextCheckAt = Date.now() + TICK_MS;
        else if (result.phase === "error")
            nextCheckAt = Date.now() + ERROR_RETRY_MS;
        else
            nextCheckAt = Date.now() + CHECK_INTERVAL_MS;
    };
    const first = setTimeout(tick, FIRST_CHECK_DELAY_MS + 1000);
    const interval = setInterval(tick, TICK_MS);
    stopFns.push(() => { clearTimeout(first); clearInterval(interval); });
    wake = () => {
        nextCheckAt = Math.min(nextCheckAt, Date.now());
        tick();
    };
}
const stopFns = [];
function stopUpdater() {
    disposed = true;
    wake = null;
    stopFns.splice(0).forEach(f => { try {
        f();
    }
    catch { } });
    listeners$2.clear();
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
async function announceVersion() {
    try {
        let fallback = "";
        try {
            fallback = localStorage.getItem(VERSION_KEY) ?? "";
        }
        catch { }
        const info = await call("consume_version_change", fallback);
        const current = info?.version;
        if (!current)
            return false;
        if (state.phase === "idle")
            setState({ ...state, current });
        try {
            localStorage.setItem(VERSION_KEY, current);
        }
        catch { }
        return !!info.changed;
    }
    catch (e) {
        console.error("[Ez Deck 13] consume_version_change failed:", e);
        return false;
    }
}

// Integrations with the programs that add games from other stores (Epic, GOG,
// itch.io…) to Steam's library as non-Steam shortcuts:
//  - Unifideck, another Decky plugin: it adds the user's whole library.
//  - Heroic Games Launcher: only installed games, and only those the user
//    chose to add. Its library also has the games without a shortcut.
//
// Kept apart from the rest of the plugin and from each other: each one has its
// own setting and its own safety-net feature. If one fails, only that one is
// switched off; Steam games and the other keep working as before. Without the
// program installed, or with the setting off, it reports "no games".
const STORE_LABELS = {
    steam: "Steam",
    gog: "GOG",
    epic: "Epic Games",
    itchio: "itch.io",
};
const ALL_STORES = ["itchio", "gog", "epic"];
/** Non-Steam shortcuts have the top bit of their 32-bit app id set. */
function isShortcutAppId(appId) {
    const n = Number(appId);
    return Number.isFinite(n) && n >= 0x80000000;
}
function isLibraryGame(g) {
    const x = g;
    return !!x && typeof x.store === "string" && typeof x.storeGameId === "string" && typeof x.installed === "boolean";
}
function isStoreGame(g) {
    return isLibraryGame(g) && typeof g.appId === "string";
}
class StoreIntegration {
    /** `method`: the backend method that reads the program's games. */
    constructor(feature, name, method) {
        this.feature = feature;
        this.name = name;
        this.method = method;
        this.isEnabledCb = () => false;
        this.present = null; // null: not asked yet
        this.shortcutCount = 0;
        this.games = new Map();
        this.library = [];
        this.stores = ALL_STORES;
        this.snapshot = "";
        this.loadPromise = null;
        this.lastLoadAt = 0;
        this.listeners = new Set();
    }
    notify() {
        this.listeners.forEach(cb => { try {
            cb();
        }
        catch (e) {
            reportError(this.feature, e, "listener");
        } });
    }
    /** `isEnabled`: the user's setting for the integration. */
    configure(opts) {
        this.isEnabledCb = opts.isEnabled;
    }
    /** Called when the integration's data (or its on/off state) changes. */
    onChange(cb) {
        this.listeners.add(cb);
        return () => { this.listeners.delete(cb); };
    }
    isEnabled() {
        return this.isEnabledCb();
    }
    /** Is the program installed? null until known. */
    isPresent() {
        return this.present;
    }
    /** In use: program installed, setting on, and no error so far. */
    isActive() {
        return this.present === true && this.isUsable();
    }
    /** Like isActive, but also true while it isn't known if the program is installed. */
    isUsable() {
        return this.present !== false && this.isEnabledCb() && !isDisabled(this.feature);
    }
    /** Games with a shortcut, as the backend counts them, installed or not */
    getShortcutCount() {
        return this.shortcutCount;
    }
    /** Games by shortcut app id; empty when the integration is not active. */
    getGames() {
        return this.isActive() ? this.games : new Map();
    }
    /** Every game known to be owned, with a shortcut or not; empty when not active. */
    getLibrary() {
        return this.isActive() ? [...this.games.values(), ...this.library] : [];
    }
    /** Stores the proga1cd44ram can have games from; empty when not active. */
    getStores() {
        return this.isActive() ? this.stores : [];
    }
    /**
     * Read the program's games again (through our backend), unless the last read
     * is younger than `maxAgeMs`. Never rejects: a failure disables the
     * integration through the safety net.
     */
    load(maxAgeMs = 0) {
        if (isDisabled(this.feature))
            return Promise.resolve();
        if (this.loadPromise)
            return this.loadPromise;
        if (maxAgeMs > 0 && this.present !== null && Date.now() - this.lastLoadAt < maxAgeMs)
            return Promise.resolve();
        this.loadPromise = (async () => {
            try {
                const res = await call(this.method);
                if (!res?.ok)
                    throw new Error(res?.error || `${this.method}: erantzun okerra`);
                const nextPresent = res.present === true;
                const list = (Array.isArray(res.games) ? res.games : []).filter(isStoreGame);
                const library = (Array.isArray(res.library) ? res.library : []).filter(isLibraryGame);
                const stores = Array.isArray(res.stores) ? res.stores : ALL_STORES;
                const nextSnapshot = JSON.stringify([nextPresent, list, library, stores]);
                this.lastLoadAt = Date.now();
                this.shortcutCount = typeof res.shortcuts === "number" ? res.shortcuts : list.length;
                if (nextSnapshot === this.snapshot && this.present !== null)
                    return;
                this.snapshot = nextSnapshot;
                this.present = nextPresent;
                this.games = new Map(list.map(g => [g.appId, g]));
                this.library = library;
                this.stores = stores;
                this.notify();
            }
            catch (e) {
                reportError(this.feature, e, "load");
                this.notify(); // the integration just went off: drop its games everywhere
            }
            finally {
                this.loadPromise = null;
            }
        })();
        return this.loadPromise;
    }
    /** The setting was switched on or off: reload and tell everyone. */
    settingChanged() {
        if (this.isEnabledCb())
            this.load(0).then(() => this.notify());
        else
            this.notify();
    }
}
const storeIntegrations = [
    new StoreIntegration("unifideck", "Unifideck", "get_unifideck_library"),
    new StoreIntegration("heroic", "Heroic", "get_heroic_library"),
];
/** Read them all again (see StoreIntegration.load). Never rejects. */
async function loadStoreIntegrations(maxAgeMs = 0) {
    await Promise.all(storeIntegrations.map(i => i.load(maxAgeMs)));
}

// Integration with EmuDeck: console games (ROMs) that Steam ROM Manager added
// to Steam's library as non-Steam shortcuts, one per ROM.
//
// Kept apart from the rest of the plugin, like the Unifideck integration: it
// has its own safety-net feature ("emudeck"). If anything here fails, only
// the integration is switched off. Without EmuDeck installed, or with the
// setting off, everything here reports "no ROMs".
//
// A ROM is recognised by its CRC32 (No-Intro dumps; NES/SNES without the
// header, whatever header the file has), also
// inside a .zip/.7z. A translation is an IPS/BPS patch: placed next to the ROM
// when RetroArch can apply it (soft), or applied to the ROM keeping the
// original next to it (hard), whose CRC32 then identifies the game. What was
// installed is remembered here (romInstalls), for uninstalling it.
const SYSTEM_LABELS = {
    nes: "NES",
    snes: "SNES",
    gb: "Game Boy",
    gbc: "Game Boy Color",
    gba: "Game Boy Advance",
    mastersystem: "Master System",
    gamegear: "Game Gear",
    megadrive: "Mega Drive",
    n64: "Nintendo 64",
    nds: "Nintendo DS",
};
let isEnabledCb = () => false;
let present = null; // null: not asked yet
let roms = new Map();
let snapshot = "";
let loadPromise = null;
let lastLoadAt = 0;
let freshPromise = null;
let dataReadAt = 0;
let romsRead = false; // the last read was with the setting on
const listeners$1 = new Set();
function notify$1() {
    listeners$1.forEach(cb => { try {
        cb();
    }
    catch (e) {
        reportError("emudeck", e, "listener");
    } });
}
/** `isEnabled`: the user's setting for the integration. */
function configureEmudeck(opts) {
    isEnabledCb = opts.isEnabled;
}
/** Called when the integration's data (or its on/off state) changes. */
function onEmudeckChange(cb) {
    listeners$1.add(cb);
    return () => { listeners$1.delete(cb); };
}
/** Is EmuDeck installed? null until known. */
function isEmudeckPresent() {
    return present;
}
/** Integration in use: EmuDeck installed, setting on, and no error so far. */
function isEmudeckActive() {
    return present === true && isEnabledCb() && !isDisabled("emudeck");
}
/** ROM shortcuts by app id; empty when the integration is not active. */
function getEmudeckRoms() {
    return isEmudeckActive() ? roms : new Map();
}
function isValidRom(r) {
    const x = r;
    return !!x && typeof x.appId === "string" && typeof x.system === "string" &&
        typeof x.romPath === "string" && typeof x.crc32 === "string" &&
        Array.isArray(x.patchFiles);
}
/**
 * Read the ROM shortcuts again (through our backend), unless the last read is
 * younger than `maxAgeMs`. With 0, the data is read after the call (a read
 * already running may predate a change just made: one more is queued). The
 * first read can be slow (every ROM is hashed once). Never rejects: a failure
 * disables the integration through the safety net.
 */
function loadEmudeck(maxAgeMs = 0) {
    if (isDisabled("emudeck"))
        return Promise.resolve();
    if (loadPromise) {
        if (maxAgeMs > 0)
            return loadPromise;
        if (!freshPromise)
            freshPromise = loadPromise.then(() => { freshPromise = null; return loadEmudeck(0); });
        return freshPromise;
    }
    if (maxAgeMs > 0 && present !== null && Date.now() - lastLoadAt < maxAgeMs)
        return Promise.resolve();
    const startedAt = Date.now();
    loadPromise = (async () => {
        try {
            // Setting off: only ask whether EmuDeck is installed (no ROM is hashed)
            const enabled = isEnabledCb();
            const res = await call("get_emudeck_library", enabled);
            if (!res?.ok)
                throw new Error(res?.error || "get_emudeck_library: erantzun okerra");
            const nextPresent = res.present === true;
            const list = (Array.isArray(res.roms) ? res.roms : []).filter(isValidRom);
            const nextSnapshot = JSON.stringify([nextPresent, list]);
            lastLoadAt = Date.now();
            dataReadAt = startedAt;
            romsRead = enabled;
            if (nextSnapshot === snapshot && present !== null)
                return;
            snapshot = nextSnapshot;
            present = nextPresent;
            roms = new Map(list.map(r => [r.appId, r]));
            notify$1();
        }
        catch (e) {
            reportError("emudeck", e, "load");
            notify$1(); // the integration just went off: drop its games everywhere
        }
        finally {
            loadPromise = null;
        }
    })();
    return loadPromise;
}
/** When the current data started being read (ms): changes made later may be missing from it. */
function emudeckDataReadAt() {
    return dataReadAt;
}
/** Have the ROMs been read? If not, an empty list says nothing about what the user has. */
function areEmudeckRomsRead() {
    return isEmudeckActive() && romsRead;
}
/** The setting was switched on or off: reload and tell everyone. */
function emudeckSettingChanged() {
    if (isEnabledCb())
        loadEmudeck(0).then(notify$1);
    else
        notify$1();
}
const ROM_INSTALLS_KEY = "ezdeck13_rom_installs";
/** Installed translations by shortcut app id. */
function loadRomInstalls() {
    try {
        const data = JSON.parse(localStorage.getItem(ROM_INSTALLS_KEY) || "{}");
        return data && typeof data === "object" ? data : {};
    }
    catch {
        return {};
    }
}
function saveRomInstalls(all) {
    try {
        localStorage.setItem(ROM_INSTALLS_KEY, JSON.stringify(all));
    }
    catch { }
}
function saveRomInstall(appId, install) {
    const all = loadRomInstalls();
    all[appId] = install;
    saveRomInstalls(all);
}
function forgetRomInstall(appId) {
    const all = loadRomInstalls();
    if (!(appId in all))
        return;
    delete all[appId];
    saveRomInstalls(all);
}
/** Is our translation still there? (a soft patch can be deleted by hand,
 *  a hard one undone by restoring the ROM). Script installs can't be checked. */
function romInstallPresent(install, rom) {
    if (install.method === "soft")
        return rom.patchFiles.includes(install.patchFile);
    if (install.method === "hard")
        return rom.original !== null;
    return true;
}
/** Can the plugin undo this translation? */
function canUninstallRom(install, rom) {
    if (rom.original)
        return true; // we patched it: the original is kept
    return !!install && install.method === "soft" && rom.patchFiles.includes(install.patchFile);
}
/** Forget every installed translation ("Garbitu datuak"). */
function clearRomInstalls() {
    try {
        localStorage.removeItem(ROM_INSTALLS_KEY);
    }
    catch { }
}

// The extra games list: a games JSON file (same format as the hub's lists) that
// the user adds by its URL in the settings. Its games are merged with the hub's.
const TIMEOUT_MS = 30000;
/** The URL written by the user, cleaned up ("https://" added if there is no
 *  scheme), or null if it isn't a valid http(s) URL. */
function parseListUrl(text) {
    const trimmed = text.trim();
    if (!trimmed || /\s/.test(trimmed))
        return null;
    try {
        const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
        return (url.protocol === "https:" || url.protocol === "http:") && url.hostname ? url.href : null;
    }
    catch {
        return null;
    }
}
// It isn't our data: fix or leave out what the rest of the plugin couldn't handle
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function cleanGame(g) {
    if (!g || typeof g !== "object" || typeof g.id !== "string" || !g.id || typeof g.title !== "string")
        return null;
    const storeIds = {};
    for (const [store, id] of Object.entries(g.storeIds ?? {})) {
        if (id !== null && id !== "")
            storeIds[store] = String(id);
    }
    const game = {
        ...g,
        storeIds,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        installers: Array.isArray(g.installers) ? g.installers.filter((i) => typeof i?.url === "string")
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .map((i) => ({ ...i, altUrl: typeof i.altUrl === "string" ? i.altUrl : undefined })) : [],
        lastUpdated: typeof g.lastUpdated === "string" ? g.lastUpdated : "",
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (Array.isArray(g.roms))
        game.roms = g.roms.filter((r) => typeof r?.system === "string" && typeof r?.crc32 === "string");
    else
        delete game.roms;
    const un = g.uninstaller;
    if (typeof un?.url === "string") {
        game.uninstaller = { ...un, altUrl: typeof un.altUrl === "string" ? un.altUrl : undefined,
            command: typeof un.command === "string" ? un.command : "" };
    }
    else
        delete game.uninstaller;
    return game;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function readList(url) {
    // Through Decky: the server may not send CORS headers
    const resp = await fetchNoCors(url, { method: "GET", cache: "no-store" });
    if (!resp.ok)
        throw new Error(`Zerbitzariaren errorea: ${resp.status}`);
    let json;
    try {
        json = await resp.json();
    }
    catch {
        throw new Error("Fitxategia ez da JSON baliozkoa.");
    }
    // A plain list, or our API's response for a file ({success, data: [...]})
    const list = Array.isArray(json) ? json : json?.data;
    if (!Array.isArray(list))
        throw new Error("Fitxategia ez da joko-zerrenda bat.");
    const games = list.map(cleanGame).filter(g => g !== null);
    if (list.length > 0 && games.length === 0)
        throw new Error("Zerrendako jokoek ez dute formatu egokia.");
    return games;
}
/** The games of the list at `url`. Throws (with a message for the user) if it can't be read. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function fetchExtraList(url) {
    let timer;
    try {
        return await Promise.race([
            readList(url),
            new Promise((_, reject) => {
                timer = setTimeout(() => reject(new Error("Zerbitzariak ez du erantzun.")), TIMEOUT_MS);
            }),
        ]);
    }
    finally {
        clearTimeout(timer);
    }
}

// Steam store discounts for translated games the user hasn't bought.
//
// Prices come from the store's public appdetails API: with
// filters=price_overview it answers for many App IDs in one request. Steam's
// UI can't call the store itself (CORS), so the request goes through Decky
// (fetchNoCors). The price is in the currency of the country Steam sees the
// request coming from: the Deck's own connection.
const SEEN_KEY = "ezdeck13_discounts_seen";
// App IDs per request: keeps the URL short
const CHUNK = 100;
// Steam App ID -> its current discount (only discounted games)
let discounts = new Map();
const listeners = new Set();
function notify() {
    listeners.forEach(cb => { try {
        cb();
    }
    catch (e) {
        console.error("[Ez Deck 13] discounts listener:", e);
    } });
}
function getDiscount(steamId) {
    return discounts.get(steamId);
}
function onDiscountsChange(cb) {
    listeners.add(cb);
    return () => { listeners.delete(cb); };
}
/** Forget the discounts (setting switched off): the badges go away. */
function clearDiscounts() {
    if (discounts.size === 0)
        return;
    discounts = new Map();
    notify();
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function formatPrice(p) {
    if (p.currency === "EUR" && Number.isFinite(p.final)) {
        return `${(p.final / 100).toFixed(2).replace(".", ",")} €`;
    }
    return String(p.final_formatted ?? "");
}
/**
 * Asks the store for the discounts of these games and keeps them. Returns
 * them, or null if any request failed (the previous discounts are kept).
 */
async function loadDiscounts(steamIds) {
    const ids = Array.from(new Set(steamIds.filter(id => /^\d+$/.test(id))));
    const found = new Map();
    try {
        for (let i = 0; i < ids.length; i += CHUNK) {
            const chunk = ids.slice(i, i + CHUNK);
            const url = `https://store.steampowered.com/api/appdetails?appids=${chunk.join(",")}&filters=price_overview`;
            const resp = await fetchNoCors(url, { method: "GET" });
            if (!resp.ok)
                throw new Error(`HTTP ${resp.status}`);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const json = await resp.json();
            for (const id of chunk) {
                // Free and unreleased games have no price_overview (data is [])
                const p = json?.[id]?.success ? json[id].data?.price_overview : undefined;
                const percent = Number(p?.discount_percent);
                if (!p || !(percent > 0))
                    continue;
                found.set(id, { percent, price: formatPrice(p) });
            }
        }
    }
    catch (e) {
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
function takeNewDiscounts(current) {
    let seen = {};
    try {
        seen = JSON.parse(localStorage.getItem(SEEN_KEY) || "{}") ?? {};
    }
    catch { }
    const fresh = [];
    const next = {};
    for (const [id, d] of current) {
        next[id] = d.percent;
        if (!(Number(seen[id]) >= d.percent))
            fresh.push(id);
    }
    try {
        localStorage.setItem(SEEN_KEY, JSON.stringify(next));
    }
    catch { }
    return fresh;
}
/** "Garbitu datuak": every current discount will count as new again. */
function forgetSeenDiscounts() {
    try {
        localStorage.removeItem(SEEN_KEY);
    }
    catch { }
}

const API_BASE = "https://ibaios.eus/ez-deck-13/api";
const REGISTRY_KEY = 'ezdeck13_registry';
const CONFIG_KEY = 'ezdeck13_config';
const defaultConfig = { showNotifications: true, badgeOnRight: true, showEuskarazSection: true, euskarazShowNotInstalled: true, euskarazShowUnowned: false, autoUpdate: true, unifideckIntegration: true, heroicIntegration: true, emudeckIntegration: true, showDiscounts: true, extraListUrl: "" };
function loadConfig() {
    try {
        const raw = localStorage.getItem(CONFIG_KEY);
        if (!raw)
            return { ...defaultConfig };
        return { ...defaultConfig, ...JSON.parse(raw) };
    }
    catch {
        return { ...defaultConfig };
    }
}
function saveConfig(cfg) {
    try {
        localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
    }
    catch { }
}
let pluginConfig = loadConfig();
const configListeners = new Set();
function notifyConfigUpdate() { configListeners.forEach(cb => { try {
    cb();
}
catch (e) {
    reportError("core", e, "configListener");
} }); }
// Parsed registry, reused while the stored text is unchanged (the library
// tabs read it on every render). Callers get copies, so they may mutate them.
let registryCache = null;
function loadRegistry() {
    try {
        const raw = localStorage.getItem(REGISTRY_KEY);
        if (!raw)
            return new Map();
        if (registryCache?.raw !== raw)
            registryCache = { raw, entries: JSON.parse(raw) };
        return new Map(registryCache.entries.map((e) => [e.steamId, { ...e }]));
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
// --- Platform: which installers can run on this device ---
// "<os>-<arch>" from the backend (e.g. linux-x64, linux-arm64 on DroidDeck);
// null until known, or if the backend could not say.
let hostPlatform = null;
let hostPlatformPromise = null;
function loadHostPlatform() {
    if (!hostPlatformPromise) {
        hostPlatformPromise = call("get_platform")
            .then(p => (hostPlatform = typeof p === 'string' && p ? p : null))
            .catch(e => { reportError("core", e, "get_platform"); hostPlatformPromise = null; return null; });
    }
    return hostPlatformPromise;
}
function installerFits(installer, host) {
    if (!host)
        return true; // unknown device: show everything, as old versions did
    const platforms = Array.isArray(installer.platforms) && installer.platforms.length > 0
        ? installer.platforms
        : ['linux-any'];
    const os = host.split('-')[0];
    const accepted = new Set([host, `${os}-any`]);
    if (host === 'windows-arm64')
        accepted.add('windows-x64'); // Windows on ARM runs x64 programs
    return platforms.some(p => accepted.has(p));
}
// Map steamId -> full game data (only games with a Steam App ID)
const localizedGamesMap = new Map();
// Every game of the hub, with or without a Steam App ID
let allGames = [];
// Where allGames comes from: the official hub, and the user's extra list
let hubGames = [];
let extraGames = [];
let initPromise = null;
function steamIdOf(game) {
    return game.storeIds.steam ?? "";
}
// Games from the API. Older data (and hubs not migrated yet) only have
// "steamId" instead of "storeIds": read it as storeIds.steam.
function normalizeGame(raw) {
    const storeIds = { ...(raw.storeIds ?? {}) };
    if (!storeIds.steam && raw.steamId)
        storeIds.steam = String(raw.steamId);
    return { ...raw, storeIds };
}
// Keep the hub's games: all of them in allGames, and those a Steam library
// can have (with a Steam App ID) in localizedGamesMap.
function setGamesData(data) {
    allGames = (Array.isArray(data) ? data : []).map(normalizeGame);
    localizedGamesMap.clear();
    for (const game of allGames)
        if (steamIdOf(game) !== "")
            localizedGamesMap.set(steamIdOf(game), game);
    rebuildAllStoreMatches();
    rebuildEmudeckMatches();
}
// What identifies a game across lists: its id, store ids and ROMs
function gameKeys(game) {
    return [
        game.id,
        ...Object.entries(game.storeIds).map(([store, id]) => `${store}:${id}`),
        ...(game.roms ?? []).map(r => `${r.system}:${r.crc32.toLowerCase()}`),
    ];
}
// The hub's games plus the extra list's; a game in both is taken from the extra list
function mergeGames() {
    const extra = new Set(extraGames.flatMap(gameKeys));
    setGamesData([...hubGames.filter(g => !gameKeys(g).some(k => extra.has(k))), ...extraGames]);
}
// Read the official hub (throws if it can't) and the extra list, if there is one
async function loadGames() {
    const extraUrl = pluginConfig.extraListUrl;
    let extraError;
    const extraRead = !extraUrl ? Promise.resolve([]) : fetchExtraList(extraUrl).catch(e => {
        extraError = `Ezin izan da zerrenda gehigarria irakurri. ${e instanceof Error ? e.message : String(e)}`;
        return null;
    });
    const resp = await fetch(`${API_BASE}/hub/hub-ofiziala`, { cache: 'no-store' });
    if (!resp.ok)
        throw new Error(`APIko errorea: ${resp.status}`);
    const json = await resp.json();
    if (!json.success)
        throw new Error("APIak errore bat itzuli du");
    const extra = await extraRead;
    return { hub: json.data, extraUrl, extra, extraError };
}
function applyLoadedGames(loaded) {
    hubGames = (Array.isArray(loaded.hub) ? loaded.hub : []).map(normalizeGame);
    // Not if it failed (the games read before are kept), or if the user changed
    // the list meanwhile (setExtraList has already put the new one)
    if (loaded.extra && loaded.extraUrl === pluginConfig.extraListUrl)
        extraGames = loaded.extra.map(normalizeGame);
    mergeGames();
}
// Use another extra list, already read ("" and no games: none)
function setExtraList(url, games) {
    pluginConfig = { ...pluginConfig, extraListUrl: url };
    saveConfig(pluginConfig);
    extraGames = games.map(normalizeGame);
    // Hub not loaded (yet): the games are merged when it is
    if (hubGames.length > 0) {
        mergeGames();
        updateRegistryFromData();
        // A check already running doesn't know the new games
        (discountCheck ?? Promise.resolve()).then(() => refreshDiscounts());
    }
    notifyConfigUpdate(); // settings, library tabs
}
const storeMatches = new Map();
const noStoreMatches = () => ({ byAppId: new Map(), ownedIds: new Set(), notInSteam: [] });
const NO_STORE_MATCHES = noStoreMatches(); // shared: never changed
const storeKey = (store, id) => `${store}:${id.trim().toLowerCase()}`;
function rebuildStoreMatches(integration) {
    const result = guard(integration.feature, "match", noStoreMatches(), () => {
        const matches = noStoreMatches();
        const library = integration.getLibrary();
        if (library.length === 0 || allGames.length === 0)
            return matches;
        const byStoreId = new Map();
        for (const game of allGames) {
            for (const [store, id] of Object.entries(game.storeIds ?? {})) {
                if (store !== "steam" && id)
                    byStoreId.set(storeKey(store, String(id)), game);
            }
        }
        const withShortcut = new Set();
        for (const sg of integration.getGames().values()) {
            withShortcut.add(storeKey(sg.store, sg.storeGameId));
            const game = byStoreId.get(storeKey(sg.store, sg.storeGameId));
            if (game)
                matches.byAppId.set(sg.appId, { game, sg, integration });
        }
        for (const g of library) {
            const key = storeKey(g.store, g.storeGameId);
            const game = byStoreId.get(key);
            if (!game)
                continue;
            matches.ownedIds.add(game.id);
            if (g.installed && !withShortcut.has(key))
                matches.notInSteam.push(game);
        }
        return matches;
    });
    storeMatches.set(integration.feature, result);
}
function rebuildAllStoreMatches() {
    storeIntegrations.forEach(rebuildStoreMatches);
}
/** An integration's matches (none if it isn't active). */
function matchesOf(integration) {
    return guard(integration.feature, "matches", NO_STORE_MATCHES, () => (integration.isActive() ? storeMatches.get(integration.feature) : undefined) ?? NO_STORE_MATCHES);
}
/** The Unifideck or Heroic game behind this app id, if its integration is active. */
function storeMatchFor(appId) {
    if (!isShortcutAppId(appId))
        return undefined;
    for (const integration of storeIntegrations) {
        const match = matchesOf(integration).byAppId.get(appId);
        if (match)
            return match;
    }
    return undefined;
}
/** Every shortcut of the active integrations that has a translation. */
function allStoreMatches() {
    return storeIntegrations.flatMap(i => Array.from(matchesOf(i).byAppId.values()));
}
/** Hub game ids owned in other stores (empty if the integrations are off). */
function getOwnedElsewhereIds() {
    return new Set(storeIntegrations.flatMap(i => Array.from(matchesOf(i).ownedIds)));
}
// Shortcut app id -> translated game, for every ROM shortcut with a translation
let emudeckMatches = new Map();
function rebuildEmudeckMatches() {
    const matches = new Map();
    guard("emudeck", "match", undefined, () => {
        const roms = getEmudeckRoms();
        if (roms.size === 0 || allGames.length === 0)
            return;
        const byCrc = new Map();
        const byId = new Map();
        for (const game of allGames) {
            byId.set(game.id, game);
            for (const dump of Array.isArray(game.roms) ? game.roms : []) {
                const crc = String(dump?.crc32 ?? "").trim().toLowerCase();
                if (!crc)
                    continue;
                if (!byCrc.has(crc))
                    byCrc.set(crc, []);
                byCrc.get(crc).push({ game, dump });
            }
        }
        const installs = loadRomInstalls();
        for (const rom of roms.values()) {
            // The original ROM: a dump the translation is made for
            const orig = rom.original ?? rom;
            const hit = (byCrc.get(orig.crc32) ?? []).find(c => c.dump.system === rom.system);
            if (hit) {
                matches.set(rom.appId, { game: hit.game, rom });
                continue;
            }
            // Translated by a script: the ROM has the CRC32 it had right after the install
            const rec = installs[rom.appId];
            const game = rec && rec.romPath === rom.romPath && rec.crc32 === rom.crc32
                ? byId.get(rec.gameId) : undefined;
            if (game)
                matches.set(rom.appId, { game, rom });
        }
    });
    emudeckMatches = matches;
}
/** The EmuDeck ROM behind this app id, if it has a translation and the integration is active. */
function emudeckMatchFor(appId) {
    if (!isShortcutAppId(appId))
        return undefined;
    return guard("emudeck", "matchFor", undefined, () => isEmudeckActive() ? emudeckMatches.get(appId) : undefined);
}
/** ROM shortcuts with a translation (empty if the integration is off). */
function emudeckMatchList() {
    return guard("emudeck", "matchList", [], () => isEmudeckActive() ? Array.from(emudeckMatches.values()) : []);
}
/** The integration (safety feature) a non-Steam shortcut belongs to. */
function shortcutFeature(appId) {
    if (guard("emudeck", "owner", false, () => isEmudeckActive() && getEmudeckRoms().has(appId)))
        return "emudeck";
    const owner = storeIntegrations.find(i => guard(i.feature, "owner", false, () => i.getGames().has(appId)))
        // Not known (yet): the integration that can still claim it
        ?? storeIntegrations.find(i => i.isUsable());
    return owner?.feature ?? "emudeck";
}
/** The translated game for an app of Steam's library (Steam game, or an integration's shortcut). */
function localizedForApp(appId) {
    return localizedGamesMap.get(appId) ?? storeMatchFor(appId)?.game ?? emudeckMatchFor(appId)?.game;
}
const registryUpdateListeners = new Set();
function notifyRegistryUpdate() { registryUpdateListeners.forEach(cb => { try {
    cb();
}
catch (e) {
    reportError("core", e, "registryListener");
} }); }
// Basque number formatting: comma as decimal separator, "%" before the number
function formatDecimal(n, digits) {
    return n.toFixed(digits).replace('.', ',');
}
function formatPercent(n) {
    return `%${Math.floor(n)}`;
}
function formatDownload(d) {
    if (!d)
        return "Deskargatzen...";
    const mb = (n) => formatDecimal(n / 1048576, 1);
    if (d.total)
        return `Deskargatzen... ${formatPercent((d.bytes / d.total) * 100)} (${mb(d.bytes)} / ${mb(d.total)} MB)`;
    return `Deskargatzen... ${mb(d.bytes)} MB`;
}
const installProgress = new Map();
const installProgressListeners = new Map();
// Games whose run in installProgress is (or was) their uninstaller's, by steamId
const uninstallRuns = new Set();
const cancelFlags = new Map();
// Installers of type "app" launched through Steam (temporary shortcut), by steamId
const steamLaunches = new Map();
const checksumDecisions = new Map();
function answerChecksum(steamId, decision) {
    const resolve = checksumDecisions.get(steamId);
    checksumDecisions.delete(steamId);
    resolve?.(decision);
}
function waitForChecksumDecision(steamId) {
    return new Promise(resolve => {
        answerChecksum(steamId, 'cancel'); // drop any stale prompt
        checksumDecisions.set(steamId, resolve);
    });
}
function setInstallProgress(steamId, progress) {
    if (progress === null)
        installProgress.delete(steamId);
    else
        installProgress.set(steamId, progress);
    installProgressListeners.get(steamId)?.forEach(cb => { try {
        cb();
    }
    catch (e) {
        reportError("popup", e, "installListener");
    } });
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
        call("cancel_job", jobId).catch(() => { });
    const launch = steamLaunches.get(steamId);
    if (launch) {
        steamLaunches.delete(steamId);
        endSteamLaunch(launch).catch(() => { });
    }
    cancelFlags.set(steamId, true);
    answerChecksum(steamId, 'cancel');
    setInstallProgress(steamId, null);
}
// Call after each await in startInstaller. If cancelled, also resets state to idle.
// A translation is being installed: a plugin update (which reloads the plugin) must wait
function isInstallBusy() {
    if (steamLaunches.size > 0)
        return true;
    for (const p of installProgress.values())
        if (p.phase !== 'done')
            return true;
    return false;
}
function checkCancelled(steamId) {
    if (!cancelFlags.get(steamId))
        return false;
    cancelFlags.delete(steamId);
    setInstallProgress(steamId, null);
    return true;
}
// Steam sets `installed` as soon as a download starts. Treat a game as
// installed only once its first download is complete (not downloading,
// queued, paused or failed). Updates of an already installed game don't count.
const NOT_YET_INSTALLED_STATUSES = new Set([
    3, // Installing
    7, // Downloading
    9, // ReadyToInstall
    22, // DownloadPaused
    23, // DownloadQueued
    24, // DownloadRequired
    38, // DownloadFailed
]);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function isAppFullyInstalled(app) {
    if (!app?.installed)
        return false;
    const local = app.local_per_client_data;
    if (!local)
        return true;
    return !NOT_YET_INSTALLED_STATUSES.has(local.display_status);
}
// Sync the registry with the installed games that have a translation (Steam
// games, and other stores' installed through Unifideck or Heroic). Returns them.
function updateRegistryFromData(silent = false) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const allApps = window.appStore?.allApps ?? [];
    const installedIds = new Set(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    allApps.filter(isAppFullyInstalled).map((app) => String(app.appid)));
    // Installed app id -> its translated game
    const found = new Map();
    for (const game of localizedGamesMap.values()) {
        const steamId = steamIdOf(game);
        if (installedIds.has(steamId))
            found.set(steamId, { appId: steamId, game });
    }
    // Other stores: shortcuts always look installed to Steam; Unifideck and
    // Heroic say which really are
    const storeKnown = new Set();
    const storeInstalled = new Set();
    for (const integration of storeIntegrations) {
        guard(integration.feature, "registry", undefined, () => {
            for (const sg of integration.getGames().values()) {
                storeKnown.add(sg.appId);
                if (sg.installed)
                    storeInstalled.add(sg.appId);
            }
            for (const { game, sg } of matchesOf(integration).byAppId.values()) {
                if (sg.installed)
                    found.set(sg.appId, { appId: sg.appId, game, store: sg.store });
            }
        });
    }
    // EmuDeck: a ROM shortcut is installed while the ROM file it launches is there
    const edActive = guard("emudeck", "registryActive", false, isEmudeckActive);
    const edRoms = new Set();
    // Translations removed outside the plugin (patch file deleted, ROM restored)
    const edRemoved = new Set();
    if (edActive) {
        guard("emudeck", "registry", undefined, () => {
            for (const rom of getEmudeckRoms().values())
                edRoms.add(rom.appId);
            const installs = loadRomInstalls();
            const readAt = emudeckDataReadAt();
            for (const m of emudeckMatchList()) {
                found.set(m.rom.appId, { appId: m.rom.appId, game: m.game, system: m.rom.system });
                const rec = installs[m.rom.appId];
                // Only data read after the install can tell
                if (rec && readAt > (rec.at ?? 0) && !installProgress.has(m.rom.appId) && !romInstallPresent(rec, m.rom)) {
                    forgetRomInstall(m.rom.appId);
                    edRemoved.add(m.rom.appId);
                }
            }
        });
    }
    const reg = loadRegistry();
    const newTitles = [];
    const updatedTitles = [];
    for (const { appId: steamId, game } of found.values()) {
        const existing = reg.get(steamId);
        if (!existing) {
            reg.set(steamId, { steamId, lastUpdated: game.lastUpdated, state: 'discovered' });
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
    for (const steamId of edRemoved) {
        const entry = reg.get(steamId);
        if (entry && entry.lastInstalled) {
            entry.state = 'discovered';
            delete entry.lastInstalled;
        }
    }
    for (const [steamId, entry] of reg) {
        let installed;
        if (!isShortcutAppId(steamId))
            installed = installedIds.has(steamId);
        else if (edRoms.has(steamId))
            installed = true;
        else if (storeKnown.has(steamId))
            installed = storeInstalled.has(steamId);
        else {
            // A shortcut no integration knows now. An integration that is off or
            // failed may still own it: keep its records as they are for next time.
            const storesSettled = storeIntegrations.every(i => i.isActive() || i.isPresent() === false);
            const edSettled = edActive || isEmudeckPresent() === false;
            if (!storesSettled || !edSettled)
                continue;
            installed = false;
        }
        if (!installed) {
            reg.delete(steamId);
            continue;
        }
        if (!found.has(steamId) && entry.state !== 'missing')
            entry.state = 'missing';
    }
    saveRegistry(reg);
    notifyRegistryUpdate();
    const foundGames = Array.from(found.values());
    if (silent)
        return foundGames;
    if (newTitles.length > 0 && toaster && pluginConfig.showNotifications)
        toaster.toast({ title: "Euskarazko joko berriak daude!", body: newTitles.join(', '), duration: 7000 });
    if (updatedTitles.length > 0 && toaster && pluginConfig.showNotifications)
        toaster.toast({ title: "Joko batzuen itzulpenak eguneratu dira", body: updatedTitles.join(', '), duration: 7000 });
    return foundGames;
}
// Forget everything the plugin knows: install records and the cached games
// list. Afterwards the plugin is as freshly installed: the list is empty until
// the user analyses the games again (or a game page triggers initPlugin).
// Settings (CONFIG_KEY) are kept.
function clearPluginData() {
    try {
        localStorage.removeItem(REGISTRY_KEY);
    }
    catch { }
    // Drop finished/failed install results; running installs keep going
    for (const [steamId, p] of Array.from(installProgress)) {
        if (p.phase === 'done')
            setInstallProgress(steamId, null);
    }
    localizedGamesMap.clear();
    allGames = [];
    hubGames = [];
    extraGames = [];
    clearRomInstalls();
    forgetSeenDiscounts();
    rebuildAllStoreMatches();
    rebuildEmudeckMatches();
    initPromise = null;
    notifyRegistryUpdate(); // sidebar list, badges, popup
    notifyConfigUpdate(); // library "Euskaraz" tab
}
// The translation was installed: the registry says so (badge, popup, list)
function markTranslationInstalled(steamId) {
    const reg = loadRegistry();
    const entry = reg.get(steamId);
    if (!entry)
        return;
    entry.state = 'installed';
    entry.lastInstalled = new Date().toISOString().split('T')[0];
    saveRegistry(reg);
    notifyRegistryUpdate();
}
// Uninstall an EmuDeck game's translation: our backend deletes the patch we
// placed next to the ROM, or restores the original ROM we kept.
// Returns an error message, or null when done.
async function uninstallRomTranslation(steamId) {
    try {
        await loadEmudeck(0);
        const ed = emudeckMatchFor(steamId);
        if (!ed)
            return "ROMa ez da aurkitu.";
        const rec = loadRomInstalls()[steamId];
        const patchFile = rec?.method === 'soft' ? rec.patchFile : '';
        const res = await withTimeout(call("uninstall_rom_patch", ed.rom.romPath, patchFile), 600000, "DESINSTALAZIOA backend (main.py)");
        if (!res?.ok)
            return res?.error || "Errore ezezaguna";
        forgetRomInstall(steamId);
        uninstallTranslation(steamId); // registry: no longer installed
        return null;
    }
    catch (e) {
        return String(e);
    }
    finally {
        loadEmudeck(0); // its change rematches the games (onEmudeckData)
    }
}
// The translation was taken out: the registry no longer says it's installed
function markTranslationUninstalled(steamId) {
    const reg = loadRegistry();
    const entry = reg.get(steamId);
    if (!entry)
        return;
    entry.state = 'discovered';
    delete entry.lastInstalled;
    saveRegistry(reg);
    notifyRegistryUpdate();
}
// "Uninstall" a translation that has no uninstaller: ask Steam to verify the game's files (which
// restores the original ones) and forget that the translation was installed.
// Returns false if Steam's verify API isn't available, or the game isn't a
// Steam game (Unifideck, Heroic: the user must verify or reinstall it there).
function uninstallTranslation(steamId) {
    markTranslationUninstalled(steamId);
    if (isShortcutAppId(steamId))
        return false; // Steam can't verify a non-Steam game
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const apps = window.SteamClient?.Apps;
    if (typeof apps?.VerifyApp !== "function")
        return false;
    try {
        Promise.resolve(apps.VerifyApp(Number(steamId))).catch((e) => reportError("popup", e, "VerifyApp"));
        return true;
    }
    catch (e) {
        reportError("popup", e, "VerifyApp");
        return false;
    }
}
function initPlugin() {
    if (!initPromise) {
        initPromise = (async () => {
            try {
                // Not awaited: the first read hashes every ROM. Its data syncs the
                // registry when it arrives (onEmudeckData).
                loadEmudeck(0); // never rejects
                const games = await loadGames();
                await withRegistrySyncHeld(() => loadStoreIntegrations(0)); // never rejects
                applyLoadedGames(games);
                updateRegistryFromData();
                if (games.extraError && pluginConfig.showNotifications)
                    toaster.toast({ title: "Ez Deck 13", body: games.extraError, duration: 7000 });
            }
            catch { }
        })();
    }
    return initPromise;
}
// While > 0, a change in the integrations' data doesn't sync the registry by itself:
// the caller (startup, "Berritu zerrenda") does it right after, with toasts.
let registrySyncHold = 0;
async function withRegistrySyncHeld(fn) {
    registrySyncHold++;
    try {
        return await fn();
    }
    finally {
        registrySyncHold--;
    }
}
// Unifideck's or Heroic's data changed (game installed/removed there, setting
// toggled, integration failed): rematch, resync the registry quietly, redraw the library.
function onStoreData(integration) {
    rebuildStoreMatches(integration);
    if (allGames.length > 0 && registrySyncHold === 0)
        updateRegistryFromData(true);
    else
        notifyRegistryUpdate();
    notifyConfigUpdate(); // library tabs
}
// EmuDeck's data changed (ROMs read for the first time, ROM added, removed or
// patched, setting toggled, integration failed): rematch, resync the registry,
// redraw the library. The first sync after startup shows the usual toast for
// ROM games found (the ROMs are usually read after the games list).
let emudeckSyncedOnce = false;
function onEmudeckData() {
    rebuildEmudeckMatches();
    if (allGames.length > 0 && registrySyncHold === 0) {
        updateRegistryFromData(emudeckSyncedOnce);
        emudeckSyncedOnce = true;
    }
    else
        notifyRegistryUpdate();
    notifyConfigUpdate(); // library tabs
}
function isGameInstalled(steamId) {
    // EmuDeck: the shortcut's ROM file is there
    if (emudeckMatchFor(steamId))
        return true;
    const storeMatch = storeMatchFor(steamId);
    if (storeMatch)
        return storeMatch.sg.installed;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const allApps = window.appStore?.allApps ?? [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return allApps.some((app) => String(app.appid) === steamId && isAppFullyInstalled(app));
}
// --- Install modal (opened through Steam's own modal manager) ---
// showModal gives the popup its own gamepad navigation tree: focus is trapped
// inside, the first button gets focus, and B closes it restoring focus.
let openModalHandle = null;
function closeInstallPopup() {
    const h = openModalHandle;
    openModalHandle = null;
    try {
        h?.Close();
    }
    catch { }
}
function openInstallPopup(game, steamId) {
    closeInstallPopup();
    attempt("popup", "showModal", undefined, () => {
        openModalHandle = DFL.showModal(SP_JSX.jsx(InstallModal, { game: game, steamId: steamId }));
    });
}
function InstallModal({ game, steamId, closeModal }) {
    const close = () => {
        openModalHandle = null;
        closeModal?.();
    };
    return (SP_JSX.jsx(DFL.ModalRoot, { closeModal: close, onCancel: close, bAllowFullSize: true, children: SP_JSX.jsx(SafeBoundary, { feature: isShortcutAppId(steamId) ? shortcutFeature(steamId) : "popup", children: SP_JSX.jsx(InstallPopup, { game: game, steamId: steamId, onClose: close }) }) }));
}
// Gamepad direction values (GamepadButton enum in @decky/ui)
const DIR_UP = 9, DIR_DOWN = 10, DIR_LEFT = 11, DIR_RIGHT = 12;
// Minimum time between two focus moves. A held stick (or a quick flick) sends
// direction events faster than this; without the wait, focus raced to the end.
const NAV_REPEAT_MS = 100;
// Time of the last focus change inside the popup (set by onFocusCapture)
let lastNavFocusAt = 0;
function markNavFocus() { lastNavFocusAt = Date.now(); }
/** Visible, enabled `.ez13-nav` items (and `.ez13-nav-input` text fields) inside the popup, in DOM order */
function navItems(root) {
    return Array.from(root.querySelectorAll(".ez13-nav, .ez13-nav-input input"))
        .filter(el => el.offsetParent !== null && !el.hasAttribute("disabled"));
}
/** Scroll the popup body (`.ez13-scroll`) all the way up or down. */
function scrollPopupEdge(root, toTop) {
    const body = root.querySelector(".ez13-scroll");
    if (body)
        body.scrollTop = toTop ? 0 : body.scrollHeight;
}
/**
 * Steam only scrolls enough to make the focused button visible, so the text
 * above the first button (and the bottom of the last box) could stay hidden.
 * When the focused button is in the top row of buttons, show the top of the
 * popup; when it is in the bottom row, show the bottom.
 */
function scrollEdgeForFocus(root) {
    if (!root)
        return;
    const items = navItems(root);
    const active = root.ownerDocument.activeElement;
    const el = active ? items.find(i => i === active || i.contains(active)) : undefined;
    if (!el)
        return;
    const r = el.getBoundingClientRect();
    const others = items.filter(o => o !== el).map(o => o.getBoundingClientRect());
    if (!others.some(o => o.bottom <= r.top + 1))
        scrollPopupEdge(root, true);
    else if (!others.some(o => o.top >= r.bottom - 1))
        scrollPopupEdge(root, false);
}
/** Run scrollEdgeForFocus after Steam's own scroll-into-view (now and once more later). */
function scheduleEdgeScroll(root) {
    setTimeout(() => { try {
        scrollEdgeForFocus(root);
    }
    catch { } }, 0);
    setTimeout(() => { try {
        scrollEdgeForFocus(root);
    }
    catch { } }, 250);
}
/**
 * Linear fallback for D-pad navigation inside a container. Steam's own
 * navigation runs first; if focus did not move (e.g. pressing down with no
 * button below), down/right go to the next `.ez13-nav` element in DOM order,
 * and up/left to the previous one. At most one move every NAV_REPEAT_MS.
 * With no item further in that direction, the popup body scrolls to its
 * top/bottom edge instead, so the hidden text there can still be reached.
 */
function linearNavFallback(root, evt) {
    const btn = evt?.detail?.button;
    const forward = btn === DIR_DOWN || btn === DIR_RIGHT;
    const backward = btn === DIR_UP || btn === DIR_LEFT;
    if (!root || (!forward && !backward))
        return;
    const t0 = Date.now();
    if (t0 - lastNavFocusAt < NAV_REPEAT_MS)
        return; // too soon after the last move
    const doc = root.ownerDocument;
    const before = doc.activeElement;
    setTimeout(() => {
        try {
            if (doc.activeElement !== before || lastNavFocusAt >= t0)
                return; // Steam already moved focus
            const items = navItems(root);
            const idx = before ? items.findIndex(el => el === before || el.contains(before)) : -1;
            if (idx === -1)
                return;
            const next = items[idx + (forward ? 1 : -1)];
            if (next)
                next.focus();
            else
                scrollPopupEdge(root, backward);
        }
        catch { }
    }, 50);
}
// --- Popup ---
const accent = "rgba(255, 155, 0, 1)";
const accentFaint = "rgba(255, 155, 0, 0.15)";
const blueAccent = "rgb(0, 155, 255)";
const blueFaint = "rgba(0, 0, 55, 0.15)";
const blueBorder = "rgba(0, 255, 255, 0.45)";
const redAccent = "rgb(244, 67, 54)";
const redFaint = "rgba(55, 0, 0, 0.25)";
const redBorder = "rgba(255, 110, 100, 0.5)";
/** Install/uninstall buttons: grey with white text like Steam's unselected
 *  Play button; their colour (and black text) only when focused. */
const actionBtnStyle = {
    background: "#3d4450",
    border: "none",
    borderRadius: "2px",
    color: "#fff",
    padding: "8px 16px",
    fontSize: "0.9em",
    fontWeight: "bold",
    width: "100%",
};
const actionBtnCss = `
  .ez13-install-btn:focus, .ez13-install-btn.gpfocus { background: ${blueAccent} !important; color: #000 !important; box-shadow: rgba(0, 155, 255, 0.55) 0px 2px 12px !important; }
  .ez13-uninstall-btn:focus, .ez13-uninstall-btn.gpfocus { background: ${redAccent} !important; color: #000 !important; box-shadow: rgba(255, 120, 120, 0.55) 0px 2px 12px !important; }
`;
/** Installer and uninstall boxes: always half the popup wide (two per row) */
const optionBoxStyle = {
    flex: "0 0 calc(50% - 8px)",
    width: "calc(50% - 8px)",
    minWidth: 0,
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    padding: "14px 16px",
    borderRadius: "4px",
};
function resultTitle(success, uninstall) {
    if (uninstall)
        return success ? "Desinstalazioa behar bezala burutu da!" : "Huts egin du desinstalazioak!";
    return success ? "Instalazioa behar bezala burutu da!" : "Huts egin du instalazioak!";
}
// Installer output, in arrival order: stderr lines dimmed in amber, so the
// script's own messages (stdout) stand out
const STDOUT_COLOR = "rgba(255,255,255,0.85)";
const STDERR_COLOR = "rgba(255,183,77,0.55)";
function OutputText({ lines }) {
    // Consecutive lines from the same stream go in one span
    const groups = [];
    for (const [stream, text] of lines) {
        const last = groups[groups.length - 1];
        if (last && last[0] === stream)
            last[1] += text;
        else
            groups.push([stream, text]);
    }
    return SP_JSX.jsx(SP_JSX.Fragment, { children: groups.map(([stream, text], i) => (SP_JSX.jsx("span", { style: stream === 'e' ? { color: STDERR_COLOR } : undefined, children: text }, i))) });
}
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
/** Rejects with `[label] ...` if `p` doesn't settle within `ms`. */
function withTimeout(p, ms, label) {
    return new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error(`[${label}] Ez du erantzun ${Math.round(ms / 1000)} segundotan`)), ms);
        p.then(v => { clearTimeout(t); resolve(v); }, e => { clearTimeout(t); reject(e); });
    });
}
/** Tell the API one of the game's installers was downloaded (it counts
 *  downloads per game). Best effort: never waited for, errors ignored.
 *  Sent as a form, not JSON, so the browser needs no CORS preflight. */
function reportDownload(gameId) {
    // Only the hub's games are counted, not the extra list's
    if (!gameId || extraGames.some(g => g.id === gameId))
        return;
    fetch(`${API_BASE}/stats/download`, {
        method: "POST",
        body: new URLSearchParams({ hub: "hub-ofiziala", id: gameId }),
    }).catch(() => { });
}
/** "patch" installer: apply the downloaded IPS/BPS to the EmuDeck game's ROM.
 *  Our backend places it next to the ROM, named after it, when RetroArch
 *  applies it at launch (soft patching), or else patches the ROM keeping the
 *  original (also inside a .zip/.7z). */
async function installRomPatch(steamId, gameId, installer, patchPath) {
    await loadEmudeck(0); // the ROM as it is now
    if (checkCancelled(steamId))
        return;
    const ed = emudeckMatchFor(steamId);
    if (!ed) {
        setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[BIDEA] Ez da jokoaren ROMa aurkitu. Adabakiak EmuDeck-eko ROMetan bakarrik instala daitezke.` } });
        return;
    }
    setInstallProgress(steamId, { phase: 'running', liveOutput: [] });
    const prev = loadRomInstalls()[steamId];
    let res;
    try {
        res = await withTimeout(call("install_rom_patch", ed.rom.romPath, patchPath, ed.rom.softpatch, prev?.method === 'soft' ? prev.patchFile : '', installer.byteOrder ?? ''), 600000, "ADABAKIA backend (main.py)");
    }
    finally {
        loadEmudeck(0); // its change rematches the games (onEmudeckData)
    }
    // Too late to cancel: the ROM is already changed, record what happened
    if (cancelFlags.get(steamId))
        cancelFlags.delete(steamId);
    const log = res?.log ? [['o', res.log]] : [];
    if (!res?.ok) {
        if (res?.undone) {
            // The previous translation was removed before the new one failed
            forgetRomInstall(steamId);
            uninstallTranslation(steamId);
        }
        setInstallProgress(steamId, { phase: 'done', liveOutput: log, result: { success: false,
                errorMsg: `[ADABAKIA] ${res?.error || 'Errore ezezaguna'}${res?.undone ? '\nAurreko itzulpena kendu da.' : ''}\nROMa: ${ed.rom.romPath}` } });
        return;
    }
    saveRomInstall(steamId, { gameId, romPath: ed.rom.romPath, method: res.method === 'hard' ? 'hard' : 'soft',
        patchFile: res.patchFile ?? '', crc32: res.crc32 ?? '', at: Date.now() });
    markTranslationInstalled(steamId);
    setInstallProgress(steamId, { phase: 'done', liveOutput: log, result: { success: true, postInstallInstructions: installer.postInstallInstructions } });
}
/** Download an installer, showing the progress. Gives up if no data arrives
 *  for `stallSeconds`. Null if the user cancelled the install. */
async function downloadInstaller(steamId, url, filename, stallSeconds) {
    setInstallProgress(steamId, { phase: 'downloading' });
    const cacheBustedUrl = `${url}${url.includes('?') ? '&' : '?'}_t=${Date.now()}`;
    // The backend downloads straight to disk (large .exe files can't go through the frontend)
    const start = await withTimeout(call("start_download", cacheBustedUrl, filename), 30000, "DESKARGA backend (main.py)");
    if (checkCancelled(steamId)) {
        if (start.job_id)
            call("cancel_job", start.job_id).catch(() => { });
        return null;
    }
    if (!start.ok)
        return { ok: false, error: start.error ?? "Errore ezezaguna" };
    const jobId = start.job_id;
    setInstallProgress(steamId, { phase: 'downloading', jobId });
    let lastBytes = 0, lastChange = Date.now();
    while (true) {
        await new Promise(r => setTimeout(r, 500));
        if (checkCancelled(steamId))
            return null; // cancelInstall already cancelled the job
        const dl = await withTimeout(call("get_download_status", jobId), 30000, "DESKARGA backend (main.py)");
        if (checkCancelled(steamId))
            return null;
        if (!dl.ok || dl.done) {
            return dl.ok && dl.success ? { ok: true, path: dl.path, sha256: dl.sha256 ?? '' } : { ok: false, error: dl.error ?? "Errore ezezaguna" };
        }
        const bytes = dl.bytes ?? 0;
        if (bytes !== lastBytes) {
            lastBytes = bytes;
            lastChange = Date.now();
        }
        else if (Date.now() - lastChange > stallSeconds * 1000) {
            call("cancel_job", jobId).catch(() => { });
            return { ok: false, error: `Deskarga geldituta dago ${stallSeconds} segundoz` };
        }
        setInstallProgress(steamId, { phase: 'downloading', jobId, downloaded: { bytes, total: dl.total ?? null } });
    }
}
/** Download and run one of the game's installers, or (`uninstall`) its uninstaller. */
async function startInstaller(installer, steamId, gameId, uninstall = false) {
    const current = installProgress.get(steamId);
    if (current && current.phase !== 'done')
        return; // already in progress
    if (uninstall)
        uninstallRuns.add(steamId);
    else
        uninstallRuns.delete(steamId);
    // For the messages
    const program = uninstall ? "desinstalatzailea" : "instalatzailea";
    const Program = uninstall ? "Desinstalatzailea" : "Instalatzailea";
    let launch = null;
    let isProton = false;
    setInstallProgress(steamId, { phase: 'downloading' });
    try {
        const altUrl = installer.altUrl?.trim();
        const urls = altUrl ? [installer.url, altUrl] : [installer.url];
        // The main URL's name for the alternative too: the command uses it
        const filename = (installer.url.split("?")[0].split("/").pop() || "installer.sh");
        const expected = (installer.checksum ?? '').trim().toLowerCase();
        let localPath;
        // Download (again, if the user asks to retry after a checksum mismatch)
        while (true) {
            let dl = null;
            const errors = [];
            for (const [i, url] of urls.entries()) {
                // Don't wait long for a server that doesn't answer if there is another one to try
                dl = await downloadInstaller(steamId, url, filename, i < urls.length - 1 ? 30 : 120);
                if (!dl)
                    return; // cancelled
                if (dl.ok)
                    break;
                errors.push(`[DESKARGA] ${dl.error}\nURL: ${url}`);
            }
            if (!dl?.ok) {
                setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: errors.join('\n\n') } });
                return;
            }
            localPath = dl.path;
            // No checksum in the API (old entry): nothing to verify
            const actual = dl.sha256.toLowerCase();
            if (!expected || actual === expected)
                break;
            setInstallProgress(steamId, { phase: 'checksum', checksum: { expected, actual } });
            const decision = await waitForChecksumDecision(steamId);
            if (checkCancelled(steamId))
                return;
            if (decision === 'continue')
                break;
            if (decision === 'cancel') {
                setInstallProgress(steamId, null);
                return;
            }
            // 'retry': loop and download again
        }
        if (!uninstall)
            reportDownload(gameId);
        if (installer.type === 'patch') {
            await installRomPatch(steamId, gameId, installer, localPath);
            return;
        }
        const cwd = localPath.substring(0, localPath.lastIndexOf('/'));
        const kind = installer.type === 'app' ? 'app' : 'shell';
        let command;
        // EmuDeck game: the ROM file the translation patches (its new hashes are saved after the install)
        let patchedRomPath = null;
        if (kind === 'shell') {
            let gamePath = null;
            let romPath = null;
            // Store key the game was bought in, as storeIds names it (for $(store))
            let store = null;
            let gameRef = `steamId: ${steamId}`;
            if (isShortcutAppId(steamId) && shortcutFeature(steamId) === "emudeck") {
                // EmuDeck game: the ROM file its shortcut launches (read it fresh)
                await loadEmudeck(0);
                const ed = emudeckMatchFor(steamId);
                romPath = ed?.rom.romPath ?? null;
                if (ed)
                    gameRef = `${SYSTEM_LABELS[ed.rom.system] ?? ed.rom.system} ROMa, EmuDeck`;
                if (ed?.rom.archive && installer.command.includes('$(rompath)')) {
                    setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[BIDEA] ROMa ${ed.rom.archive} fitxategi baten barruan dago (${romPath}). Script-ek ezin dute aldatu: erabili adabaki motako instalatzailea.` } });
                    return;
                }
            }
            else if (isShortcutAppId(steamId)) {
                // Unifideck or Heroic game: it knows the install folder (read it fresh)
                await loadStoreIntegrations(0);
                const match = storeMatchFor(steamId);
                gamePath = match?.sg.installPath ?? null;
                store = match?.sg.store ?? null;
                // GOG's Linux builds have the game's files in a "game" subfolder
                if (gamePath && store)
                    gamePath = await call("get_store_game_dir", store, gamePath);
                if (match)
                    gameRef = `${STORE_LABELS[match.sg.store] ?? match.sg.store}: ${match.sg.storeGameId}, ${match.integration.name}`;
            }
            else {
                gamePath = await call("get_game_install_path", steamId);
                store = 'steam';
            }
            if (checkCancelled(steamId))
                return;
            if (installer.command.includes('$(gamedir)') && !gamePath) {
                setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: romPath
                            ? `[BIDEA] ${Program}k $(gamedir) erabiltzen du, baina emulatutako jokoetan $(rompath) erabili behar da (ROM fitxategia).`
                            : `[BIDEA] Jokoaren karpeta ez da aurkitu (${gameRef})` } });
                return;
            }
            if (installer.command.includes('$(rompath)') && !romPath) {
                setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[BIDEA] ROM fitxategia ez da aurkitu (${gameRef}). $(rompath) emulatutako jokoetan bakarrik erabil daiteke.` } });
                return;
            }
            if (installer.command.includes('$(store)') && !store) {
                setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[BIDEA] Ez da jakin zein dendatakoa den jokoa (${gameRef}). $(store) Steam-eko, Unifideck-eko eta Heroic-eko jokoetan bakarrik erabil daiteke.` } });
                return;
            }
            const shellEscape = (p) => p.replace(/([^a-zA-Z0-9_./-])/g, '\\$1');
            command = installer.command
                .replace(/\$\(store\)/g, shellEscape(store ?? ''))
                .replace(/\$\(gamedir\)/g, shellEscape(gamePath ?? ''))
                .replace(/\$\(rompath\)/g, shellEscape(romPath ?? ''));
            patchedRomPath = romPath;
        }
        else {
            // "app": the command field is ignored, the downloaded file itself is run
            command = `'${localPath.replace(/'/g, `'\\''`)}'`; // shell-quoted, for start_command
            isProton = /\.exe$/i.test(filename);
        }
        setInstallProgress(steamId, { phase: 'running', liveOutput: [] });
        // GUI installers go through Steam so gamescope shows their window in Gaming Mode
        const viaSteam = kind === 'app' && canLaunchViaSteam();
        let jobId;
        if (isProton && !viaSteam) {
            setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[PROTON] Windows-eko ${program}k (.exe) Steam bidez bakarrik exekuta daitezke, eta Steam-en APIa ez dago eskuragarri.` } });
            return;
        }
        if (viaSteam) {
            const prep = await call("prepare_app", localPath, cwd, isProton);
            if (checkCancelled(steamId)) {
                if (prep.job_id)
                    call("cleanup_job", prep.job_id).catch(() => { });
                return;
            }
            if (!prep.ok) {
                setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[EXEKUZIOA] ${prep.error}\nFitxategia: ${localPath}\nKarpeta: ${cwd}` } });
                return;
            }
            jobId = prep.job_id;
            setInstallProgress(steamId, { phase: 'running', liveOutput: [], jobId });
            try {
                launch = isProton
                    // Steam runs the .exe through Proton; our wrapper wraps Steam's command line
                    ? await launchViaSteam(`Ez Deck 13 ${program}`, localPath, prep.start_dir, { proton: true, launchOptions: `"${prep.script}" %command%` })
                    : await launchViaSteam(`Ez Deck 13 ${program}`, prep.script, prep.start_dir);
                steamLaunches.set(steamId, launch);
                // The installer window takes over: get the popup out of its way.
                // The result is reported by toast when the installer exits.
                closeInstallPopup();
            }
            catch (e) {
                call("cleanup_job", jobId).catch(() => { });
                setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[STEAM] Ezin izan da ${program} Steam bidez abiarazi: ${e}` } });
                return;
            }
            if (checkCancelled(steamId))
                return; // cancelInstall already ended the launch
        }
        else {
            const startResult = await call("start_command", command, cwd, kind);
            if (checkCancelled(steamId))
                return;
            if (!startResult.ok) {
                setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[EXEKUZIOA] ${startResult.error}\nKomandoa: ${command}\nKarpeta: ${cwd}` } });
                return;
            }
            jobId = startResult.job_id;
        }
        const startedAt = Date.now();
        let stoppedPolls = 0;
        // Poll until the job finishes
        while (true) {
            await new Promise(r => setTimeout(r, 1000));
            if (checkCancelled(steamId)) {
                call("cancel_job", jobId).catch(() => { });
                break;
            }
            const status = await call("get_job_status", jobId);
            if (checkCancelled(steamId)) {
                call("cancel_job", jobId).catch(() => { });
                break;
            }
            if (!status.ok) {
                setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[EXEKUZIOA] ${status.error}` } });
                break;
            }
            const MAX_OUTPUT_LINES = 2000;
            const output = status.output ?? [];
            const liveOutput = output.length > MAX_OUTPUT_LINES
                ? [['o', '(...)\n'], ...output.slice(-MAX_OUTPUT_LINES)]
                : output;
            if (launch && !status.done) {
                // Steam never ran the wrapper script
                // (Proton may first need to be downloaded / set up by Steam: allow longer)
                const startLimit = isProton ? 180000 : 30000;
                if (!status.started && Date.now() - startedAt > startLimit) {
                    call("cancel_job", jobId).catch(() => { });
                    setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[STEAM] Steam-ek ez du ${program} abiarazi ${startLimit / 1000} segundotan.` } });
                    break;
                }
                // Steam says it stopped, but no exit code was written (killed / crashed)
                if (launch.stopped && ++stoppedPolls >= 3) {
                    call("cancel_job", jobId).catch(() => { });
                    setInstallProgress(steamId, { phase: 'done', liveOutput, result: { success: false, errorMsg: `[EXEKUZIOA] ${Program} itxi egin da emaitzarik eman gabe.` } });
                    break;
                }
            }
            if (!status.done) {
                setInstallProgress(steamId, { phase: 'running', liveOutput, jobId });
                continue;
            }
            // Job finished
            call("cleanup_job", jobId).catch(() => { });
            const returnCode = status.returncode ?? -1;
            if (returnCode === 0) {
                if (uninstall)
                    markTranslationUninstalled(steamId);
                else
                    markTranslationInstalled(steamId);
                if (patchedRomPath) {
                    // The script may have changed the ROM's CRC32: remember the new
                    // ones, or the game would no longer be recognised
                    await loadEmudeck(0);
                    const rom = getEmudeckRoms().get(steamId);
                    if (rom && rom.romPath === patchedRomPath) {
                        saveRomInstall(steamId, { gameId, romPath: rom.romPath, method: 'script', patchFile: '', crc32: rom.crc32, at: Date.now() });
                        attempt("emudeck", "onData", undefined, onEmudeckData);
                    }
                }
            }
            setInstallProgress(steamId, {
                phase: 'done',
                liveOutput,
                result: {
                    success: returnCode === 0,
                    postInstallInstructions: installer.postInstallInstructions,
                    errorMsg: returnCode !== 0 ? `[EXEKUZIOA] Komandoak ${returnCode} itzuli du.\nKomandoa: ${command}` : undefined,
                },
            });
            break;
        }
    }
    catch (e) {
        setInstallProgress(steamId, { phase: 'done', result: { success: false, errorMsg: `[EZEZAGUNA] ${e}` } });
    }
    finally {
        if (launch) {
            // Remove the temporary shortcut (after Steam sees the app stop)
            if (steamLaunches.get(steamId) === launch)
                steamLaunches.delete(steamId);
            const ended = endSteamLaunch(launch).catch(() => { });
            if (isProton) {
                // Drop the Proton prefix Steam created for the temporary shortcut
                const appId = launch.appId;
                ended.then(() => call("remove_compat_prefix", appId)).catch(() => { });
            }
            // The user was inside the installer, not looking at the popup: report by toast
            const res = installProgress.get(steamId)?.result;
            if (res) {
                try {
                    toaster.toast({
                        title: resultTitle(res.success, uninstall),
                        body: localizedForApp(steamId)?.title ?? "",
                        duration: 7000,
                    });
                }
                catch { }
            }
            // The toast is the result: don't show a stale result in the popup next time
            setInstallProgress(steamId, null);
        }
    }
}
const smallBtnStyle = {
    width: "auto",
    minWidth: "unset",
    background: "none",
    border: "1px solid rgba(255,255,255,0.25)",
    borderRadius: "4px",
    color: "rgba(255,255,255,0.6)",
    padding: "3px 12px",
    fontSize: "0.85em",
    lineHeight: "1.6",
};
function InstallPopup({ game, steamId, onClose }) {
    const getPhase = () => installProgress.get(steamId)?.phase ?? 'idle';
    const [phase, setPhase] = SP_REACT.useState(getPhase);
    const [result, setResult] = SP_REACT.useState(() => installProgress.get(steamId)?.result ?? null);
    const [liveOutput, setLiveOutput] = SP_REACT.useState(() => installProgress.get(steamId)?.liveOutput ?? []);
    const [showSlowMsg, setShowSlowMsg] = SP_REACT.useState(() => {
        const p = installProgress.get(steamId)?.phase;
        return p === 'downloading' || p === 'running';
    });
    const [showDetails, setShowDetails] = SP_REACT.useState(false);
    const [cancelling, setCancelling] = SP_REACT.useState(false);
    const [checksumInfo, setChecksumInfo] = SP_REACT.useState(() => installProgress.get(steamId)?.checksum ?? null);
    const [downloaded, setDownloaded] = SP_REACT.useState(() => installProgress.get(steamId)?.downloaded);
    const outputRef = SP_REACT.useRef(null);
    const navRootRef = SP_REACT.useRef(null);
    const [registryEntry, setRegistryEntry] = SP_REACT.useState(() => loadRegistry().get(steamId));
    const installed = isGameInstalled(steamId);
    // What is running (or has just finished) is the uninstaller
    const uninstalling = uninstallRuns.has(steamId);
    // Uninstalling: EmuDeck game, our backend undoes its patch; game with an
    // uninstaller, it is run; else Steam game, Steam restores its files. Unifideck
    // or Heroic game without an uninstaller: no uninstall option.
    const nonSteam = isShortcutAppId(steamId);
    const edMatch = nonSteam ? emudeckMatchFor(steamId) : undefined;
    const [platform, setPlatform] = SP_REACT.useState(hostPlatform);
    SP_REACT.useEffect(() => { loadHostPlatform().then(setPlatform); }, []);
    // Patches are for EmuDeck games only (and their platforms don't matter)
    const installers = game.installers.filter(i => i.type === 'patch'
        ? !!edMatch
        : installerFits(i, platform) && !(edMatch && i.type === 'app'));
    // One that can't run on this device is as good as none
    const uninstaller = !edMatch && game.uninstaller?.url && game.uninstaller.type !== 'patch' && installerFits(game.uninstaller, platform)
        ? game.uninstaller : undefined;
    const canUninstall = edMatch
        ? guard("emudeck", "canUninstall", false, () => canUninstallRom(loadRomInstalls()[steamId], edMatch.rom))
        : (!nonSteam || !!uninstaller) && (registryEntry?.state === 'installed' || registryEntry?.state === 'updateAvailable');
    // Sync with module-level install progress
    SP_REACT.useEffect(() => {
        return subscribeInstall(steamId, () => {
            const progress = installProgress.get(steamId);
            setPhase(progress?.phase ?? 'idle');
            setResult(progress?.result ?? null);
            setLiveOutput(progress?.liveOutput ?? []);
            setChecksumInfo(progress?.checksum ?? null);
            setDownloaded(progress?.downloaded);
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
    // On a checksum mismatch, focus "try again" so the gamepad lands on the prompt
    const retryBtnRef = SP_REACT.useRef(null);
    SP_REACT.useEffect(() => {
        if (phase !== 'checksum')
            return;
        const r = requestAnimationFrame(() => { try {
            retryBtnRef.current?.focus();
        }
        catch { } });
        return () => cancelAnimationFrame(r);
    }, [phase]);
    // Uninstall: inline confirmation, focused when shown
    const [confirmUninstall, setConfirmUninstall] = SP_REACT.useState(false);
    const uninstallConfirmRef = SP_REACT.useRef(null);
    SP_REACT.useEffect(() => {
        if (!confirmUninstall)
            return;
        const r = requestAnimationFrame(() => { try {
            uninstallConfirmRef.current?.focus();
        }
        catch { } });
        return () => cancelAnimationFrame(r);
    }, [confirmUninstall]);
    // When the install finishes (success or failure), focus the close button
    const closeBtnRef = SP_REACT.useRef(null);
    SP_REACT.useEffect(() => {
        if (phase !== 'done')
            return;
        const r = requestAnimationFrame(() => { try {
            closeBtnRef.current?.focus();
        }
        catch { } });
        return () => cancelAnimationFrame(r);
    }, [phase]);
    return (SP_JSX.jsxs(DFL.Focusable, { ref: navRootRef, onGamepadDirection: (evt) => linearNavFallback(navRootRef.current, evt), onFocusCapture: () => { markNavFocus(); scheduleEdgeScroll(navRootRef.current); }, style: {
            display: "flex",
            flexDirection: "column",
            maxHeight: "65vh",
            color: "rgba(255, 255, 255, 0.9)",
            fontSize: "0.9em",
            lineHeight: "1.6",
        }, children: [SP_JSX.jsx("style", { children: `.ez13-small-btn:focus { background: rgba(255,255,255,0.15) !important; color: #fff !important; border-color: rgba(255,255,255,0.6) !important; }` }), SP_JSX.jsxs("div", { style: { padding: "0 0 14px", flexShrink: 0, display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "16px" }, children: [SP_JSX.jsx("h3", { style: { color: accent, margin: 0, fontSize: "1.2em" }, children: game.title }), game.author && (SP_JSX.jsxs("span", { style: { flexShrink: 0, fontSize: "0.85em", opacity: 0.7, textAlign: "right" }, children: ["Itzulpena: ", SP_JSX.jsx("strong", { children: game.author })] }))] }), SP_JSX.jsxs("div", { className: "ez13-scroll", style: { overflowY: "auto", padding: "0 0 4px" }, children: [!installed && (SP_JSX.jsxs("p", { style: { margin: 0 }, children: ["Jokoa euskaraz jartzeko, ", SP_JSX.jsx("strong", { children: "lehenengo instalatu" }), " egin beharko duzu. Instala ezazu, eta sakatu berriro botoia."] })), installed && game.official && (SP_JSX.jsxs("p", { style: { margin: 0 }, children: ["Jokoaren euskarazko ", SP_JSX.jsx("strong", { children: "itzulpena ofizialki gehituta" }), " dago, ez daukazu beste ezer instalatu beharrik euskaraz erabiltzeko! Hizkuntza aldatzeko aukera izango duzu jokoaren ezarpenetan."] })), installed && !game.official && game.installers.length === 0 && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsxs("p", { style: { margin: "0 0 12px" }, children: ["Joko honek ez dauka automatikoki instalatzeko aukerarik. Hauek dira itzultzaileak emandako ", SP_JSX.jsx("strong", { children: "argibideak" }), ", zeure kabuz instala dezazun:"] }), SP_JSX.jsx("p", { style: { margin: 0, opacity: 0.8 }, children: game.instructions })] })), installed && !game.official && game.installers.length > 0 && installers.length === 0 && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsxs("p", { style: { margin: "0 0 12px" }, children: ["Itzulpen honen instalatzaileak ez dira gailu honetan (", platform, ") ibiltzen.", game.instructions && SP_JSX.jsxs(SP_JSX.Fragment, { children: [" Hauek dira itzultzaileak emandako ", SP_JSX.jsx("strong", { children: "argibideak" }), ", zeure kabuz instala dezazun:"] })] }), game.instructions && SP_JSX.jsx("p", { style: { margin: 0, opacity: 0.8 }, children: game.instructions })] })), installed && !game.official && installers.length > 0 && (SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column" }, children: [registryEntry?.state === 'installed' && phase === 'idle' && (SP_JSX.jsxs("div", { style: {
                                    marginBottom: "16px",
                                    padding: "0",
                                }, children: [SP_JSX.jsx("p", { style: { margin: "0 0 8px", fontWeight: "bold" }, children: "Dagoeneko instalatu duzu itzulpena" }), SP_JSX.jsx("p", { style: { margin: "0 0 8px", opacity: 0.85, fontSize: "0.9em" }, children: nonSteam && !uninstaller ? (SP_JSX.jsxs(SP_JSX.Fragment, { children: ["Jokoa edo itzulpena ez badabiltza behar bezala, ", SP_JSX.jsx("strong", { children: "itzulpena berrinstala dezakezu" }), " behean dituzun aukerekin. Halere arazoa konpontzen ez bada, jarri gurekin harremanetan lagun zaitzagun."] })) : (SP_JSX.jsxs(SP_JSX.Fragment, { children: ["Jokoa edo itzulpena ez badabiltza behar bezala, ", SP_JSX.jsx("strong", { children: "itzulpena desinstala dezakezu" }), " hasierako egoerara itzultzeko. Edo bestela, ", SP_JSX.jsx("strong", { children: "itzulpena berrinstala dezakezu" }), " behean dituzun aukerekin. Halere arazoa konpontzen ez bada, jarri gurekin harremanetan lagun zaitzagun."] })) })] })), registryEntry?.state === 'updateAvailable' && phase === 'idle' && (SP_JSX.jsxs("div", { style: {
                                    marginBottom: "16px",
                                    padding: "0",
                                }, children: [SP_JSX.jsx("p", { style: { margin: "0 0 8px", fontWeight: "bold" }, children: "Itzulpenaren eguneratze bat eskuragarri dago." }), SP_JSX.jsx("p", { style: { margin: "0 0 8px", opacity: 0.85, fontSize: "0.9em" }, children: "Eguneratze hau instalatzea gomendatzen dizugu. Baliteke jokoaren bertsio bat argitaratu delako beharrezkoa izatea, edo itzulpenak zituen akatsak zuzentzea." })] })), (phase === 'downloading' || phase === 'running') && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(LoadingBar, { label: phase === 'downloading' ? formatDownload(downloaded) : uninstalling ? "Desinstalatzen..." : "Instalatzen..." }), SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginTop: "8px", gap: "12px" }, children: [SP_JSX.jsx("div", { style: { flex: 1 }, children: showSlowMsg && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx("p", { style: { margin: "0 0 2px", fontSize: "0.8em", opacity: 0.6 }, children: "Honek bere denbora beharko du..." }), phase === 'running' && (SP_JSX.jsx(DFL.DialogButton, { className: "ez13-nav ez13-small-btn", onClick: () => setShowDetails(d => !d), style: { ...smallBtnStyle, color: accent, fontSize: "0.8em", padding: "0 8px" }, children: showDetails ? "Ezkutatu xehetasunak" : "Erakutsi xehetasunak" }))] })) }), SP_JSX.jsx(DFL.DialogButton, { className: "ez13-nav ez13-small-btn", preferredFocus: true, onClick: () => { setCancelling(true); cancelInstall(steamId); }, disabled: cancelling, style: {
                                                    ...smallBtnStyle,
                                                    flexShrink: 0,
                                                    color: cancelling ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.6)",
                                                }, children: cancelling ? "Uzten..." : "Utzi" })] }), showDetails && phase === 'running' && (SP_JSX.jsx("pre", { ref: outputRef, style: {
                                            margin: "6px 0 0",
                                            padding: "8px 10px",
                                            background: "rgba(255,255,255,0.05)",
                                            borderRadius: "4px",
                                            fontSize: "0.72em",
                                            color: STDOUT_COLOR,
                                            whiteSpace: "pre-wrap",
                                            wordBreak: "break-all",
                                            maxHeight: "180px",
                                            overflowY: "auto",
                                        }, children: liveOutput.length ? SP_JSX.jsx(OutputText, { lines: liveOutput }) : "Ez dago irteerarik oraindik..." }))] })), phase === 'checksum' && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx("p", { style: { margin: "0 0 10px", fontSize: "1em", fontWeight: "bold", color: "#ff9800" }, children: "Deskargatutako fitxategia ez dator bat espero zenarekin" }), SP_JSX.jsxs("p", { style: { margin: "0 0 10px", opacity: 0.85, fontSize: "0.9em" }, children: ["Baliteke deskarga hondatuta egotea, edo fitxategia zerbitzarian aldatu izana. Berriro saia zaitezke, edo ", uninstalling ? "desinstalazioarekin" : "instalazioarekin", " jarraitu hala ere (zure ardurapean)."] }), checksumInfo && (SP_JSX.jsx("pre", { style: {
                                            margin: "0 0 12px",
                                            padding: "8px 10px",
                                            background: "rgba(255,255,255,0.05)",
                                            borderRadius: "4px",
                                            fontSize: "0.72em",
                                            color: "rgba(255,255,255,0.7)",
                                            whiteSpace: "pre-wrap",
                                            wordBreak: "break-all",
                                        }, children: `Espero zena: ${checksumInfo.expected}\nJasotakoa:   ${checksumInfo.actual}` })), SP_JSX.jsx("div", { style: { display: "flex", justifyContent: "flex-end", gap: "10px", flexWrap: "wrap" }, children: [
                                            { label: "Saiatu berriro", onClick: () => answerChecksum(steamId, 'retry'), ref: retryBtnRef },
                                            { label: "Jarraitu hala ere", onClick: () => answerChecksum(steamId, 'continue') },
                                            { label: "Utzi", onClick: () => { setCancelling(true); cancelInstall(steamId); } },
                                        ].map(b => (SP_JSX.jsx(DFL.DialogButton, { ref: b.ref, className: "ez13-nav ez13-small-btn", preferredFocus: !!b.ref, onClick: b.onClick, style: { ...smallBtnStyle, color: "rgba(255,255,255,0.75)" }, children: b.label }, b.label))) })] })), phase === 'done' && result && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx("p", { style: {
                                            margin: "0 0 10px",
                                            fontSize: "1em",
                                            fontWeight: "bold",
                                            color: result.success ? "#4caf50" : "#f44336",
                                        }, children: resultTitle(result.success, uninstalling) }), SP_JSX.jsx("p", { style: { margin: 0, opacity: 0.8, fontSize: "0.9em" }, children: result.success
                                            ? (result.postInstallInstructions || (uninstalling
                                                ? "Itzulpena kendu da, eta jokoa ez dago jada euskaraz."
                                                : "Orain jokoa euskaraz erabili ahalko duzu."))
                                            : "Saiatu berriro, edo jarri gurekin harremanetan, arazoa konpontzen lagundu ahal izateko." }), result.errorMsg && (SP_JSX.jsx("pre", { style: {
                                            margin: "12px 0 0",
                                            padding: "8px 10px",
                                            background: "rgba(255,255,255,0.05)",
                                            borderRadius: "4px",
                                            fontSize: "0.75em",
                                            color: "#f44336",
                                            whiteSpace: "pre-wrap",
                                            wordBreak: "break-all",
                                        }, children: result.errorMsg })), !result.success && liveOutput.length > 0 && (SP_JSX.jsx("pre", { style: {
                                            margin: "8px 0 0",
                                            padding: "8px 10px",
                                            background: "rgba(255,255,255,0.05)",
                                            borderRadius: "4px",
                                            fontSize: "0.72em",
                                            color: STDOUT_COLOR,
                                            whiteSpace: "pre-wrap",
                                            wordBreak: "break-all",
                                        }, children: SP_JSX.jsx(OutputText, { lines: liveOutput }) })), SP_JSX.jsx("div", { style: { marginTop: "12px", display: "flex", justifyContent: "flex-end" }, children: SP_JSX.jsx(DFL.DialogButton, { ref: closeBtnRef, className: "ez13-nav ez13-small-btn", preferredFocus: true, onClick: onClose, style: smallBtnStyle, children: "Itxi" }) })] })), phase === 'idle' && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [registryEntry?.state !== 'installed' && registryEntry?.state !== 'updateAvailable' && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx("p", { style: { margin: "0 0 10px" }, children: "Instalatu itzulpena jokoa euskaraz erabili ahal izateko." }), SP_JSX.jsx("p", { style: { margin: "0 0 16px", opacity: 0.8, fontSize: "0.9em" }, children: "Itzulpena automatikoki instala dezakezu ondorengo instalazio aukeren bitartez." })] })), SP_JSX.jsx("style", { children: actionBtnCss }), canUninstall && (SP_JSX.jsx("div", { style: { display: "flex", justifyContent: "center", marginBottom: "16px" }, children: SP_JSX.jsxs("div", { style: {
                                                ...optionBoxStyle,
                                                borderTop: `1px solid ${redBorder}`,
                                                boxShadow: "0 2px 12px rgba(244, 67, 54, 0.12)",
                                                background: redFaint,
                                            }, children: [SP_JSX.jsx("p", { style: { margin: 0, color: redAccent, fontWeight: "bold", fontSize: "0.95em" }, children: "Desinstalatu euskarazko itzulpena" }), !confirmUninstall ? (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx("p", { style: { margin: 0, opacity: 0.8, fontSize: "0.85em" }, children: "Jokoaren fitxategiak leheneratuko dira, eta ezingo da euskaraz erabili." }), SP_JSX.jsx(DFL.DialogButton, { className: "ez13-nav ez13-uninstall-btn", onClick: () => setConfirmUninstall(true), style: { ...actionBtnStyle, marginTop: "auto" }, children: "DESINSTALATU" })] })) : (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx("p", { style: { margin: 0, opacity: 0.8, fontSize: "0.85em" }, children: edMatch
                                                                ? "Itzulpena kendu eta jatorrizko ROMa berreskuratuko da. Jarraitu nahi duzu?"
                                                                : uninstaller
                                                                    ? "Itzulpenaren desinstalatzailea deskargatu eta exekutatuko da. Jarraitu nahi duzu?"
                                                                    : "Steam-ek jokoaren fitxategiak egiaztatu eta jatorrizkoak berreskuratuko ditu. Baliteke zerbait deskargatu behar izatea. Jarraitu nahi duzu?" }), SP_JSX.jsxs(DFL.Focusable, { "flow-children": "row", style: { display: "flex", gap: "10px", marginTop: "auto" }, children: [SP_JSX.jsx(DFL.DialogButton, { ref: uninstallConfirmRef, className: "ez13-nav ez13-uninstall-btn", onClick: () => {
                                                                        setConfirmUninstall(false);
                                                                        if (edMatch) {
                                                                            onClose();
                                                                            uninstallRomTranslation(steamId).then(error => {
                                                                                try {
                                                                                    toaster.toast(error
                                                                                        ? { title: "Ezin izan da itzulpena desinstalatu", body: `${game.title}: ${error}`, duration: 10000 }
                                                                                        : { title: "Itzulpena desinstalatuta", body: `${game.title}: jatorrizko ROMa berreskuratu da`, duration: 7000 });
                                                                                }
                                                                                catch { }
                                                                            });
                                                                            return;
                                                                        }
                                                                        if (uninstaller) {
                                                                            // The popup stays open and shows its progress
                                                                            startInstaller(uninstaller, steamId, game.id, true);
                                                                            return;
                                                                        }
                                                                        const verifying = uninstallTranslation(steamId);
                                                                        onClose();
                                                                        try {
                                                                            toaster.toast({
                                                                                title: verifying ? "Itzulpena desinstalatzen" : "Itzulpena ahaztuta",
                                                                                body: verifying
                                                                                    ? `${game.title}: Steam jokoaren fitxategiak egiaztatzen ari da`
                                                                                    : `${game.title}: egiaztatu jokoaren fitxategiak eskuz (Propietateak > Instalatutako fitxategiak)`,
                                                                                duration: 7000,
                                                                            });
                                                                        }
                                                                        catch { }
                                                                    }, style: { ...actionBtnStyle, flex: 1, minWidth: 0 }, children: "BAI, DESINSTALATU" }), SP_JSX.jsx(DFL.DialogButton, { className: "ez13-nav ez13-small-btn", onClick: () => setConfirmUninstall(false), style: { ...smallBtnStyle, flexShrink: 0 }, children: "Utzi" })] })] }))] }) })), SP_JSX.jsx("div", { style: { display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "16px" }, children: installers.map((installer, idx) => (SP_JSX.jsxs("div", { style: {
                                                ...optionBoxStyle,
                                                borderTop: `1px solid ${blueBorder}`,
                                                boxShadow: `0 2px 12px rgba(0, 155, 255, 0.12)`,
                                                background: blueFaint,
                                            }, children: [SP_JSX.jsx("p", { style: { margin: 0, color: blueAccent, fontWeight: "bold", fontSize: "0.95em" }, children: installer.label }), installer.description && (SP_JSX.jsx("p", { style: { margin: 0, opacity: 0.8, fontSize: "0.85em" }, children: installer.description })), SP_JSX.jsx(DFL.DialogButton, { className: "ez13-nav ez13-install-btn", preferredFocus: idx === 0, onClick: () => startInstaller(installer, steamId, game.id), style: { ...actionBtnStyle, marginTop: "auto", cursor: "pointer" }, children: "INSTALATU" })] }, idx))) })] }))] }))] })] }));
}
// --- Badge (injected into game header via route patch) ---
function InlineGameBadge({ steamId }) {
    const [ready, setReady] = SP_REACT.useState(false);
    const [regEntry, setRegEntry] = SP_REACT.useState(undefined);
    const [badgeOnRight, setBadgeOnRight] = SP_REACT.useState(() => pluginConfig.badgeOnRight);
    // Non-Steam shortcut: a Unifideck, Heroic or EmuDeck game, its data comes from there
    const nonSteam = isShortcutAppId(steamId);
    const [, setDataVersion] = SP_REACT.useState(0);
    SP_REACT.useEffect(() => {
        Promise.all([
            initPlugin(),
            nonSteam ? loadStoreIntegrations(5000) : undefined,
            nonSteam ? loadEmudeck(60000) : undefined,
        ]).then(() => {
            setRegEntry(loadRegistry().get(steamId));
            setReady(true);
        }).catch(e => reportError(nonSteam ? shortcutFeature(steamId) : "badge", e, "init"));
    }, [steamId]);
    SP_REACT.useEffect(() => {
        if (!nonSteam)
            return;
        const refresh = () => setDataVersion(v => v + 1);
        const offs = [...storeIntegrations.map(i => i.onChange(refresh)), onEmudeckChange(refresh)];
        return () => offs.forEach(off => off());
    }, [steamId]);
    SP_REACT.useEffect(() => {
        const refresh = () => setRegEntry(loadRegistry().get(steamId));
        registryUpdateListeners.add(refresh);
        return () => { registryUpdateListeners.delete(refresh); };
    }, [steamId]);
    // The registry only holds installed games and is otherwise rebuilt only at
    // startup or when the list is refreshed. While this game page is open, watch
    // Steam's install state and resync when it no longer matches the registry
    // (game finished installing, or was uninstalled), so the button follows.
    SP_REACT.useEffect(() => {
        if (!ready)
            return;
        const check = () => attempt(nonSteam ? shortcutFeature(steamId) : "badge", "installWatch", undefined, () => {
            // No translation for this game: nothing to follow (its install state
            // never matches the registry, which would resync on every tick)
            if (!localizedForApp(steamId))
                return;
            // Installed/uninstalled in Unifideck or Heroic, ROM removed: their data must
            // be read again (a change resyncs the registry through onStoreData /
            // onEmudeckData). Not while a translation patches a ROM.
            if (nonSteam) {
                loadStoreIntegrations(5000);
                if (!isInstallBusy())
                    loadEmudeck(30000);
            }
            const installed = isGameInstalled(steamId);
            const known = loadRegistry().has(steamId);
            if (installed === known || allGames.length === 0)
                return;
            updateRegistryFromData(true);
        });
        check();
        const id = setInterval(check, 1500);
        return () => clearInterval(id);
    }, [steamId, ready]);
    SP_REACT.useEffect(() => {
        const refresh = () => setBadgeOnRight(pluginConfig.badgeOnRight);
        configListeners.add(refresh);
        return () => { configListeners.delete(refresh); };
    }, []);
    if (!ready || regEntry?.state === 'missing')
        return null;
    const game = localizedForApp(steamId);
    if (!game)
        return null;
    const badgeLabel = regEntry?.state === 'installed' ? "Itzulpena instalatuta dago!" :
        regEntry?.state === 'updateAvailable' ? "Eguneratzea eskuragarri dago!" :
            "Joko hau euskaraz jar daiteke";
    const buttonLabel = (regEntry?.state === 'installed' || regEntry?.state === 'updateAvailable')
        ? "Kudeatu"
        : "Jarri euskaraz";
    const badgeSide = badgeOnRight ? { right: "24px" } : { left: "24px" };
    if (game.official) {
        return (SP_JSX.jsx("div", { style: {
                position: "absolute",
                top: "46px",
                ...badgeSide,
                zIndex: 7999,
                background: "rgba(10, 10, 10, 0.9)",
                border: "1px solid rgba(255, 255, 255, 0.2)",
                borderRadius: "8px",
                padding: "10px 14px",
                display: "flex",
                alignItems: "center",
                minWidth: "180px",
            }, children: SP_JSX.jsxs("span", { style: { fontSize: "0.85em", color: "rgba(255,255,255,0.9)", fontWeight: 500 }, children: ["Joko hau ", SP_JSX.jsx("strong", { style: { color: accent }, children: "ofizialki euskaraz" }), " dago!"] }) }));
    }
    return (SP_JSX.jsx(SP_JSX.Fragment, { children: SP_JSX.jsxs("div", { style: {
                position: "absolute",
                top: "46px",
                ...badgeSide,
                zIndex: 7999,
                background: "rgba(10, 10, 10, 0.9)",
                borderTop: `1px solid ${blueBorder}`,
                borderRadius: "8px",
                boxShadow: `${blueBorder} 0 2px 12px`,
                padding: "10px 14px",
                display: "flex",
                flexDirection: "column",
                alignItems: "stretch",
                gap: "8px",
                minWidth: "180px",
            }, children: [SP_JSX.jsx("style", { children: `.ez13-badge-btn:focus, .ez13-badge-btn.gpfocus { background: ${accent} !important; color: #000 !important; outline: none !important; border-color: transparent !important; }` }), SP_JSX.jsx("span", { style: { fontSize: "0.85em", color: "rgba(255,255,255,0.9)", fontWeight: 500 }, children: badgeLabel }), regEntry && (SP_JSX.jsx(DFL.Focusable, { "flow-children": "row", children: SP_JSX.jsxs(DFL.DialogButton, { className: "ez13-badge-btn", onClick: () => openInstallPopup(game, steamId), style: {
                            background: accentFaint,
                            borderTop: `1px solid rgba(255, 155, 0, 0.45)`,
                            boxShadow: "rgba(255, 155, 0, 0.45) 0 2px 12px",
                            color: accent,
                            fontSize: "1em",
                            fontWeight: "bold",
                            textTransform: "uppercase",
                        }, children: [SP_JSX.jsx(ImEllo, { style: { position: "relative", top: "2px" } }), "\u00A0\u00A0\u00A0", buttonLabel] }) }))] }) }));
}
// --- Route patch: inject InlineGameBadge into game header ---
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function patchGameDetailsRoute() {
    // Every callback below runs inside Steam's render: any error is caught, the
    // "badge" feature is disabled, and Steam gets its original tree back.
    return routerHook.addPatch("/library/app/:appid", (routerTree) => guard("badge", "routePatch", routerTree, () => {
        const routeProps = DFL.findInReactTree(routerTree, (x) => x?.renderFunc);
        if (!routeProps || routeProps.renderFunc.__ezdeck13Patched)
            return routerTree;
        const patchHandler = DFL.createReactTreePatcher([
            (tree) => guard("badge", "treeFinder", undefined, () => DFL.findInReactTree(tree, (x) => x?.props?.children?.props?.overview)?.props?.children),
        ], (_args, ret) => guard("badge", "renderPatch", ret, () => {
            const overview = DFL.findInReactTree(ret, (x) => x?.props?.children?.props?.overview)?.props?.children?.props?.overview;
            const steamIdStr = overview?.appid?.toString();
            if (!steamIdStr)
                return ret;
            const innerContainer = DFL.findInReactTree(ret, (x) => Array.isArray(x?.props?.children) &&
                x?.props?.className?.includes?.(DFL.appDetailsClasses?.InnerContainer));
            const headerContainer = DFL.findInReactTree(ret, (x) => Array.isArray(x?.props?.children) &&
                (x?.props?.className?.includes?.(DFL.appDetailsClasses?.Header) ||
                    x?.props?.className?.includes?.(DFL.appDetailsHeaderClasses?.TopCapsule)));
            const container = innerContainer || headerContainer;
            if (!container)
                return ret;
            if (!Array.isArray(container.props.children)) {
                container.props.children = [container.props.children];
            }
            // Non-Steam game: only the integrations' are ours, and only with one on
            const nonSteam = isShortcutAppId(steamIdStr);
            const storesUsable = storeIntegrations.some(i => i.isUsable());
            const edUsable = pluginConfig.emudeckIntegration && isEmudeckPresent() !== false && !isDisabled("emudeck");
            if (nonSteam && !storesUsable && !edUsable)
                return ret;
            const key = `ezdeck13-badge-${steamIdStr}`;
            const alreadyHas = container.props.children.some((c) => c?.key === key);
            if (!alreadyHas) {
                container.props.children.splice(0, 0, SP_JSX.jsx(SafeBoundary, { feature: nonSteam ? shortcutFeature(steamIdStr) : "badge", children: SP_JSX.jsx(InlineGameBadge, { steamId: steamIdStr }) }, key));
            }
            return ret;
        }));
        DFL.afterPatch(routeProps, "renderFunc", patchHandler);
        routeProps.renderFunc.__ezdeck13Patched = true;
        return routerTree;
    }));
}
// --- Sidebar panel ---
function updateStatusText(u) {
    switch (u.phase) {
        case "checking": return "Eguneratzeak bilatzen...";
        case "upToDate": return `Azken bertsioa duzu (${u.current}).`;
        case "available": return `${u.version} bertsioa eskuragarri dago.` +
            (u.busy ? " Itzulpen bat instalatzen ari denez, gero eguneratuko da." : "");
        case "downloading": return `${u.version} bertsioa deskargatzen eta egiaztatzen...`;
        case "installing": return `${u.version} bertsioa instalatzen... Plugina berrabiaraziko da.`;
        case "awaitingConfirm": return `Onartu ${u.version} bertsioaren instalazioa Decky Loaderren leihoan.`;
        case "error": return `Ezin izan da eguneratu: ${u.error}`;
        default: return u.current ? `Bertsioa: ${u.current}` : "";
    }
}
function UpdateSection({ cfg, updateCfg }) {
    const u = useUpdateState();
    const working = u.phase === "checking" || u.phase === "downloading" || u.phase === "installing";
    const canInstall = u.phase === "available" && !u.busy;
    return (SP_JSX.jsxs(DFL.PanelSection, { title: "Eguneratzeak", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Eguneratu plugina automatikoki", description: u.current ? `Bertsioa: ${u.current}` : undefined, checked: cfg.autoUpdate, onChange: (v) => { updateCfg({ autoUpdate: v }); if (v)
                        wakeUpdater(); } }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: working, description: updateStatusText(u) || undefined, onClick: () => { runUpdate({ install: canInstall, isBusy: isInstallBusy }); }, children: canInstall ? `Instalatu ${u.version} bertsioa` : "Bilatu eguneratzeak" }) })] }));
}
// "12 joko aurkitu dira, eta horietatik 5k dute euskarazko bertsioa". In Basque
// "1" goes after the noun, with a singular verb.
function foundWithBasque(total, translated, noun) {
    if (total === 1) {
        return `${noun} 1 aurkitu da, ${translated ? "eta euskarazko bertsioa du" : "baina ez du euskarazko bertsiorik"}`;
    }
    const having = translated === 1 ? "horietatik batek du" : `horietatik ${translated}k dute`;
    return `${total} ${noun} aurkitu dira, eta ${having} euskarazko bertsioa`;
}
const STORE_INTEGRATION_SETTINGS = {
    unifideck: "unifideckIntegration",
    heroic: "heroicIntegration",
};
// What the integration found, under its setting
function storeIntegrationDescription(integration) {
    if (integration.isPresent() === false)
        return `${integration.name} ez dago instalatuta.`;
    if (isDisabled(integration.feature))
        return "Errore bat gertatu da eta desgaituta dago (ikus 'Erroreak' atala).";
    if (!integration.isActive())
        return undefined;
    const { byAppId, notInSteam } = matchesOf(integration);
    const found = foundWithBasque(integration.getShortcutCount(), byAppId.size, "joko");
    if (integration.feature === "unifideck")
        return `Unifideck-en ${found} (Epic Games, GOG eta itch.io).`;
    // Heroic only adds to Steam the games the user chooses
    const stores = integration.getStores().includes("itchio") ? "Epic Games, GOG eta itch.io" : "Epic Games eta GOG";
    const titles = Array.from(new Set(notInSteam.map(g => g.title))).sort((a, b) => a.localeCompare(b));
    const shown = titles.length > 5 ? `${titles.slice(0, 5).join(", ")}...` : titles.join(", ");
    const missing = titles.length === 0 ? ""
        : ` Heroic-en instalatutako euskarazko ${titles.length === 1 ? "joko 1 ez dago" : `${titles.length} joko ez daude`} Steam-en: ${shown}.`
            + " Hemen erabiltzeko, sakatu 'Gehitu Steam-era' jokoaren menuan, Heroic-en.";
    return `Heroic-etik Steam-era gehitutako ${found} (${stores}).${missing}`;
}
function StoreIntegrationToggle({ integration, cfg, updateCfg }) {
    const [, setVersion] = SP_REACT.useState(0);
    SP_REACT.useEffect(() => {
        let alive = true;
        const refresh = () => { if (alive)
            setVersion(v => v + 1); };
        const offData = integration.onChange(refresh);
        const offSafety = onSafetyChange(refresh);
        integration.load(5000).then(refresh); // is the program (still) installed?
        return () => { alive = false; offData(); offSafety(); };
    }, [integration]);
    const setting = STORE_INTEGRATION_SETTINGS[integration.feature];
    return (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: FEATURE_LABELS[integration.feature], description: storeIntegrationDescription(integration), checked: cfg[setting] && integration.isPresent() !== false, disabled: integration.isPresent() !== true, onChange: (v) => {
                updateCfg({ [setting]: v });
                attempt(integration.feature, "settingChanged", undefined, () => integration.settingChanged());
            } }) }));
}
function IntegrationsSection({ cfg, updateCfg }) {
    const [edPresent, setEdPresent] = SP_REACT.useState(isEmudeckPresent);
    const [edFailed, setEdFailed] = SP_REACT.useState(() => isDisabled("emudeck"));
    const [edLoading, setEdLoading] = SP_REACT.useState(false);
    const [, setVersion] = SP_REACT.useState(0);
    SP_REACT.useEffect(() => {
        let alive = true;
        const refresh = () => {
            if (!alive)
                return;
            setEdPresent(isEmudeckPresent());
            setEdFailed(isDisabled("emudeck"));
            setVersion(v => v + 1);
        };
        const offEdData = onEmudeckChange(refresh);
        const offSafety = onSafetyChange(refresh);
        // Is EmuDeck (still) installed? The first read of its ROMs can be slow
        setEdLoading(true);
        loadEmudeck(60000).then(() => { if (alive)
            setEdLoading(false); refresh(); });
        return () => { alive = false; offEdData(); offSafety(); };
    }, []);
    let edDescription;
    if (edPresent === false)
        edDescription = "EmuDeck ez dago instalatuta.";
    else if (edFailed)
        edDescription = "Errore bat gertatu da eta desgaituta dago (ikus 'Erroreak' atala).";
    else if (cfg.emudeckIntegration && (edPresent === null || edLoading))
        edDescription = "ROMak aztertzen...";
    else if (edPresent && cfg.emudeckIntegration) {
        const total = getEmudeckRoms().size;
        const translated = emudeckMatches.size;
        edDescription = `Steam ROM Manager-ek gehitutako ${foundWithBasque(total, translated, "ROM-lasterbide")}.`;
    }
    return (SP_JSX.jsxs(DFL.PanelSection, { title: "Integrazioak", children: [storeIntegrations.map(i => SP_JSX.jsx(StoreIntegrationToggle, { integration: i, cfg: cfg, updateCfg: updateCfg }, i.feature)), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "EmuDeck-eko jokoekin integrazioa", description: edDescription, checked: cfg.emudeckIntegration && edPresent !== false, disabled: edPresent !== true, onChange: (v) => {
                        updateCfg({ emudeckIntegration: v });
                        attempt("emudeck", "settingChanged", undefined, emudeckSettingChanged);
                        if (v) {
                            setEdLoading(true);
                            loadEmudeck(0).then(() => setEdLoading(false));
                        }
                    } }) })] }));
}
// --- Extra games list window (opened from the settings) ---
function ExtraListModal({ closeModal }) {
    const close = () => closeModal?.();
    return (SP_JSX.jsx(DFL.ModalRoot, { closeModal: close, onCancel: close, children: SP_JSX.jsx(SafeBoundary, { feature: "panel", children: SP_JSX.jsx(ExtraListForm, { onClose: close }) }) }));
}
function ExtraListForm({ onClose }) {
    const [url, setUrl] = SP_REACT.useState(() => pluginConfig.extraListUrl);
    const [loading, setLoading] = SP_REACT.useState(false);
    const [error, setError] = SP_REACT.useState(null);
    const rootRef = SP_REACT.useRef(null);
    // Closed while the list was being read: nothing is changed
    const closedRef = SP_REACT.useRef(false);
    SP_REACT.useEffect(() => {
        closedRef.current = false;
        return () => { closedRef.current = true; };
    }, []);
    const accept = async () => {
        const listUrl = parseListUrl(url);
        if (!listUrl) {
            setError("Idatzi baliozko helbide bat (https://...).");
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const games = await fetchExtraList(listUrl);
            if (closedRef.current)
                return;
            setExtraList(listUrl, games);
            toaster.toast({ title: "Ez Deck 13", body: `Zerrenda gehitu da. Joko kopurua: ${games.length}`, duration: 4000 });
            onClose();
        }
        catch (e) {
            if (closedRef.current)
                return;
            setError(`Ezin izan da zerrenda gehitu. ${e instanceof Error ? e.message : String(e)}`);
            setLoading(false);
        }
    };
    return (SP_JSX.jsxs(DFL.Focusable, { ref: rootRef, onGamepadDirection: (evt) => linearNavFallback(rootRef.current, evt), onFocusCapture: markNavFocus, style: { display: "flex", flexDirection: "column", gap: "10px" }, children: [SP_JSX.jsx("h3", { style: { margin: 0 }, children: "Zerrenda gehigarria" }), SP_JSX.jsx("div", { className: "ez13-nav-input", children: SP_JSX.jsx(DFL.TextField, { label: "Joko-zerrendaren URLa (JSON)", value: url, disabled: loading, description: "Kontuz: zerrendako instalatzaileek programak exekutatzen dituzte zure gailuan. Gehitu fidagarriak diren zerrendak bakarrik.", onChange: e => { setUrl(e.target.value); setError(null); } }) }), error && SP_JSX.jsx("div", { style: { color: "#ff6b6b", fontSize: "0.9em", overflowWrap: "anywhere" }, children: error }), SP_JSX.jsxs(DFL.Focusable, { "flow-children": "row", style: { display: "flex", gap: "10px", marginTop: "6px" }, children: [SP_JSX.jsx(DFL.DialogButton, { className: "ez13-nav", disabled: loading, onClick: accept, style: { flex: 1 }, children: loading ? "Kargatzen..." : "Onartu" }), SP_JSX.jsx(DFL.DialogButton, { className: "ez13-nav", onClick: onClose, style: { flex: 1 }, children: "Utzi" })] })] }));
}
function ConfigView({ onClose }) {
    const [cfg, setCfg] = SP_REACT.useState(loadConfig);
    const updateCfg = (partial) => {
        const next = { ...pluginConfig, ...partial };
        setCfg(next);
        pluginConfig = next;
        saveConfig(next);
        notifyConfigUpdate();
    };
    // The extra list is changed from its own window
    SP_REACT.useEffect(() => {
        const refresh = () => setCfg(pluginConfig);
        refresh();
        configListeners.add(refresh);
        return () => { configListeners.delete(refresh); };
    }, []);
    return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsxs(DFL.PanelSection, { title: "Ezarpenak", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "Burbuilaren posizioa", childrenLayout: "below", children: SP_JSX.jsxs(DFL.Focusable, { "flow-children": "row", style: { display: "flex", gap: "6px" }, children: [SP_JSX.jsx("style", { children: `.ez13-badge-position-btn:focus { background: #fff !important; color: #23262e !important; }` }), SP_JSX.jsx(DFL.DialogButton, { className: "ez13-badge-position-btn", onClick: () => updateCfg({ badgeOnRight: false }), style: {
                                            flex: 1, fontSize: "0.75em", padding: "6px 4px", minWidth: 0,
                                            background: !cfg.badgeOnRight ? "#1a9fff" : "rgba(255,255,255,0.05)",
                                            borderTop: !cfg.badgeOnRight ? `1px solid rgba(255,255,255,0.45)` : "1px solid rgba(255,255,255,0.1)",
                                            color: !cfg.badgeOnRight ? "#23262e" : "#fff",
                                        }, children: "Ezkerrean" }), SP_JSX.jsx(DFL.DialogButton, { className: "ez13-badge-position-btn", onClick: () => updateCfg({ badgeOnRight: true }), style: {
                                            flex: 1, fontSize: "0.75em", padding: "6px 4px", minWidth: 0,
                                            background: cfg.badgeOnRight ? "#1a9fff" : "rgba(255,255,255,0.05)",
                                            borderTop: cfg.badgeOnRight ? `1px solid rgba(255,255,255,0.45)` : "1px solid rgba(255,255,255,0.1)",
                                            color: cfg.badgeOnRight ? "#23262e" : "#fff",
                                        }, children: "Eskuinean" })] }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Erakutsi jakinarazpenak", checked: cfg.showNotifications, onChange: (v) => updateCfg({ showNotifications: v }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Erakutsi beherapenak", description: "Steam dendakoak soilik", checked: cfg.showDiscounts, onChange: (v) => {
                                updateCfg({ showDiscounts: v });
                                if (v)
                                    refreshDiscounts();
                                else
                                    clearDiscounts();
                            } }) })] }), SP_JSX.jsxs(DFL.PanelSection, { title: "Liburutegia", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Erakutsi 'Euskaraz' atala", checked: cfg.showEuskarazSection, onChange: (v) => updateCfg({ showEuskarazSection: v }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: 'Erakutsi instalatu gabeak', checked: cfg.euskarazShowNotInstalled, disabled: !cfg.showEuskarazSection, onChange: (v) => updateCfg({ euskarazShowNotInstalled: v }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: 'Erakutsi erosi gabeak', checked: cfg.euskarazShowUnowned, disabled: !cfg.showEuskarazSection, onChange: (v) => updateCfg({ euskarazShowUnowned: v }) }) })] }), SP_JSX.jsx(IntegrationsSection, { cfg: cfg, updateCfg: updateCfg }), SP_JSX.jsxs(DFL.PanelSection, { title: "Zerrenda gehigarria", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", label: SP_JSX.jsx("span", { style: { overflowWrap: "anywhere" }, children: cfg.extraListUrl || "Bat ere ez" }), description: "Beste joko-zerrenda bat (JSON), ofizialari gehitzeko.", onClick: () => DFL.showModal(SP_JSX.jsx(ExtraListModal, {})), children: cfg.extraListUrl ? "Aldatu" : "Gehitu" }) }), cfg.extraListUrl && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: "Kendu zerrenda gehigarria", strDescription: "Zerrenda horretako jokoak ez dira gehiago agertuko. Instalatutako itzulpenak ez dira ukituko.", strOKButtonText: "Kendu", strCancelButtonText: "Utzi", onOK: () => attempt("core", "removeExtraList", undefined, () => setExtraList("", [])) })), children: "Kendu" }) }))] }), SP_JSX.jsx(UpdateSection, { cfg: cfg, updateCfg: updateCfg }), SP_JSX.jsx(DFL.PanelSection, { title: "Garbitu datuak", children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", description: "Jokoen zerrenda eta itzulpenen instalazioei buruzko datu guztiak ezabatzen ditu. Ezarpenak ez dira aldatzen.", onClick: () => DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: "Garbitu datuak", strDescription: "Ez Deck 13-k gordetako datu guztiak ezabatuko dira, eta joko guztiak itzulpena instalatu gabe balego bezala agertuko dira. Ziur zaude?", strOKButtonText: "Garbitu", strCancelButtonText: "Utzi", bDestructiveWarning: true, onOK: () => {
                                attempt("core", "clearPluginData", undefined, clearPluginData);
                                toaster.toast({ title: "Ez Deck 13", body: "Datuak garbitu dira", duration: 4000 });
                            } })), children: "Garbitu datuak" }) }) }), SP_JSX.jsx(DFL.PanelSection, { children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: onClose, children: "\u2190 Itzuli" }) }) })] }));
}
const storeSubtitle = (owned, unowned) => `${owned.length} liburutegian, ${unowned.length} erosi gabe`;
const STORE_CATEGORIES = [
    ["itchio", "Itch.io-ko jokoak"],
    ["gog", "GOG-eko jokoak"],
    ["epic", "EPIC-eko jokoak"],
];
// A console cartridge: grip lines on top, the label, and the contacts below
// (react-icons has none). The label and the gaps are holes in the shape.
function CartridgeIcon() {
    return (SP_JSX.jsx("svg", { viewBox: "0 0 24 24", width: "1em", height: "1em", fill: "currentColor", fillRule: "evenodd", children: SP_JSX.jsx("path", { d: "M4 1H20A2 2 0 0 1 22 3V18A1 1 0 0 1 21 19H19V23H5V19H3A1 1 0 0 1 2 18V3A2 2 0 0 1 4 1Z\n        M7 3V4.5H17V3Z M5.5 7V15.5H18.5V7Z M7.5 19.5V23H9V19.5Z M11.25 19.5V23H12.75V19.5Z M15 19.5V23H16.5V19.5Z" }) }));
}
const CATEGORY_ICONS = {
    // Bigger: this icon has an empty margin, the logos do not
    discounts: SP_JSX.jsx(BiSolidOffer, { style: { fontSize: "1.15em", flexShrink: 0 } }),
    steam: SP_JSX.jsx(FaSteam, {}),
    itchio: SP_JSX.jsx(FaItchIo, {}),
    gog: SP_JSX.jsx(SiGogdotcom, {}),
    epic: SP_JSX.jsx(SiEpicgames, {}),
    roms: SP_JSX.jsx(CartridgeIcon, {}),
};
function buildPanelCategories() {
    const byTitle = (a, b) => a.game.title.localeCompare(b.game.title);
    const unownedEntry = (g, key) => ({ key, game: g, installed: false });
    const ownedSteam = getOwnedSteamIds();
    const installedIds = getInstalledIds();
    const unownedSteam = findUnownedGames().map(g => unownedEntry(g, steamIdOf(g))).sort(byTitle);
    const categories = [];
    if (pluginConfig.showDiscounts) {
        const discounted = unownedSteam.filter(pg => getDiscount(steamIdOf(pg.game)));
        // No block when nothing is discounted
        if (discounted.length > 0)
            categories.push({
                id: "discounts", title: "Beherapendun jokoak", owned: [], unowned: discounted,
                subtitle: discounted.length === 1 ? "Joko 1 beherapenarekin" : `${discounted.length} joko beherapenekin`,
            });
    }
    const steamGames = Array.from(localizedGamesMap.values())
        .filter(g => ownedSteam.has(steamIdOf(g)))
        .map(g => ({ key: steamIdOf(g), game: g, appId: steamIdOf(g), installed: installedIds.has(steamIdOf(g)) }))
        .sort(byTitle);
    categories.push({ id: "steam", title: "Steam-eko jokoak", owned: steamGames, unowned: unownedSteam, subtitle: storeSubtitle(steamGames, unownedSteam) });
    const stores = new Set(storeIntegrations.flatMap(i => guard(i.feature, "panelStores", [], () => i.getStores())));
    if (stores.size > 0) {
        const matches = allStoreMatches();
        const ownedElsewhere = getOwnedElsewhereIds();
        for (const [store, title] of STORE_CATEGORIES) {
            if (!stores.has(store))
                continue;
            const owned = matches
                .filter(m => m.sg.store === store)
                .map(m => ({ key: m.sg.appId, game: m.game, appId: m.sg.appId, installed: m.sg.installed }))
                .sort(byTitle);
            // Not owned in any store. Unknown until Steam's library has loaded.
            const unowned = ownedSteam.size === 0 ? [] : allGames
                .filter(g => g.storeIds[store] && !ownedSteam.has(steamIdOf(g)) && !ownedElsewhere.has(g.id))
                .map(g => unownedEntry(g, `${store}:${g.storeIds[store]}`))
                .sort(byTitle);
            categories.push({ id: store, title, owned, unowned, subtitle: storeSubtitle(owned, unowned) });
        }
    }
    if (guard("emudeck", "panelActive", false, isEmudeckActive)) {
        const roms = emudeckMatchList()
            .map(m => ({ key: m.rom.appId, game: m.game, appId: m.rom.appId, installed: true, system: m.rom.system, romName: romNameOf(m.rom) }))
            .sort(byTitle);
        // Not among Steam ROM Manager's shortcuts (or another dump is). Unknown
        // until the ROMs have been read.
        const found = new Set(roms.map(pg => pg.game.id));
        const missing = !areEmudeckRomsRead() ? [] : allGames
            .filter(g => Array.isArray(g.roms) && g.roms.length > 0 && !found.has(g.id))
            .map(g => ({ ...unownedEntry(g, `rom:${g.id}`), system: g.roms?.[0]?.system, romName: g.roms?.map(d => d.name).filter(Boolean).join(" / ") }))
            .sort(byTitle);
        categories.push({
            id: "roms", title: "Kontsoletarako ROMak", owned: roms, unowned: missing,
            subtitle: `${roms.length} liburutegian` + (missing.length > 0 ? `, ${missing.length} faltan` : ""),
        });
    }
    return categories;
}
// The ROM's file name (the one inside a .zip/.7z), without folder and extension
function romNameOf(rom) {
    const file = (rom.inner || rom.romPath || "").split("/").pop() ?? "";
    return file.replace(/\.[a-z0-9]{1,5}$/i, "");
}
// Steam's portrait covers for a ROM shortcut, best first: the custom one (set
// by Steam ROM Manager; Steam gives a URL per possible file type), then its own
function romCoverUrls(appId) {
    try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const store = window.appStore;
        const overview = store?.GetAppOverviewByAppID?.(Number(appId));
        if (!overview)
            return [];
        const urls = [
            ...(store.GetCustomVerticalCapsuleURLs?.(overview) ?? []),
            store.GetVerticalCapsuleURLForApp?.(overview),
        ].filter((u) => typeof u === "string" && u !== "");
        return Array.from(new Set(urls));
    }
    catch {
        return [];
    }
}
// Steam's landscape image of a library app (its custom one for a shortcut),
// else the store's header image (same shape) of a game with a Steam App ID.
function panelImageUrl(pg) {
    if (pg.appId) {
        try {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const store = window.appStore;
            const overview = store?.GetAppOverviewByAppID?.(Number(pg.appId));
            const url = overview ? store.GetLandscapeImageURLForApp?.(overview) : null;
            if (typeof url === "string" && url)
                return url;
        }
        catch { }
    }
    const steamId = steamIdOf(pg.game);
    return steamId ? `https://cdn.cloudflare.steamstatic.com/steam/apps/${steamId}/header.jpg` : null;
}
// A game as its landscape image filling the whole button, with the library's
// labels on it (top left) and the discount badge (bottom right); its title
// only when there is no image.
function PanelGameRow({ pg, category }) {
    const steamId = steamIdOf(pg.game);
    const discount = useDiscount(steamId);
    const img = panelImageUrl(pg);
    const [imgFailed, setImgFailed] = SP_REACT.useState(false);
    SP_REACT.useEffect(() => setImgFailed(false), [img]);
    const storePage = !pg.appId && (category === "steam" || category === "discounts") && steamId !== "";
    const onClick = pg.appId
        ? () => openGamePage(pg.appId)
        : storePage
            ? () => attempt("panel", "openStore", undefined, () => { DFL.Navigation.CloseSideMenus(); openStorePage(steamId); })
            : undefined;
    const labels = pg.appId ? tileLabelsFor(pg.appId, getInstalledIds()) : [];
    return (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { className: "ez13-panel-game", "data-ez13-key": `game:${pg.key}`, children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: onClick, children: SP_JSX.jsxs("div", { style: {
                        position: "relative", width: "100%", aspectRatio: "460 / 215",
                        display: "flex", alignItems: "center", justifyContent: "center",
                    }, children: [img && !imgFailed ? (SP_JSX.jsx("img", { className: "ez13-panel-img", src: img, loading: "lazy", decoding: "async", onError: () => setImgFailed(true) })) : (SP_JSX.jsx("span", { style: { padding: "8px", textAlign: "center", fontSize: "0.9em" }, children: pg.game.title })), labels.length > 0 && (SP_JSX.jsx("div", { style: tileLabelBoxStyle, children: labels.map(l => SP_JSX.jsx("span", { style: { ...tileLabelStyle, color: l.color }, children: l.text }, l.text)) })), storePage && discount && SP_JSX.jsx(DiscountBadge, { discount: discount })] }) }) }) }));
}
// ButtonItem takes no className: these style the button inside a wrapper.
// A game's image is the button's whole background; when focused it shrinks
// a little, so Steam's focus colour shows around it. The discounts block is
// green until focused (then Steam's own focus look). The blocks' icons are
// white, but take the text's dark colour on Steam's light focus background.
// A function: the colours are declared further down the file.
const panelCss = () => `
  .ez13-panel-game .DialogButton { padding: 0 !important; overflow: hidden; }
  .ez13-panel-rom .DialogButton { padding: 4px 8px 4px 4px !important; }
  .ez13-panel-img {
    position: absolute; top: 0; left: 0; width: 100%; height: 100%;
    object-fit: cover; display: block; transition: all 0.1s ease-out;
  }
  .ez13-panel-game .DialogButton.gpfocus .ez13-panel-img, .ez13-panel-game .DialogButton:focus .ez13-panel-img {
    top: 3px; left: 3px; width: calc(100% - 6px); height: calc(100% - 6px);
  }
  .ez13-panel-discounts .DialogButton:not(.gpfocus):not(:focus) { background: ${DISCOUNT_BLOCK_BG} !important; color: #fff !important; }
  .ez13-panel-icon { display: flex; flex-shrink: 0; justify-content: center; width: 28px; font-size: 26px; }
  .DialogButton:not(.gpfocus):not(:focus) .ez13-panel-icon { color: #fff; }
`;
// A library game's page in Steam (its badge opens the install popup there)
function openGamePage(appId) {
    attempt("panel", "openGamePage", undefined, () => {
        DFL.Navigation.CloseSideMenus();
        DFL.Navigation.Navigate(`/library/app/${appId}`);
    });
}
// "EROSI GABEAK", "NINTENDO 64"…: a heading between the games of a category
// `section`: above other headings (the consoles), so bigger and with a line
function PanelHeading({ text, first, section = false }) {
    return (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: {
                fontSize: "0.85em", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.04em",
                opacity: 0.85, marginTop: first ? "4px" : "16px", marginBottom: "4px",
                ...(section ? { fontSize: "1em", opacity: 1, paddingBottom: "4px", borderBottom: "1px solid rgba(255,255,255,0.25)" } : {}),
            }, children: text }) }));
}
// ROM games grouped by console, in SYSTEM_LABELS' order (unknown ones last)
function romsBySystem(roms) {
    const groups = new Map();
    for (const pg of roms) {
        const system = pg.system ?? "";
        groups.set(system, [...(groups.get(system) ?? []), pg]);
    }
    const order = Object.keys(SYSTEM_LABELS);
    const rank = (system) => { const i = order.indexOf(system); return i < 0 ? order.length : i; };
    return Array.from(groups.entries()).sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b));
}
const twoLines = {
    display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2, overflow: "hidden", overflowWrap: "anywhere",
};
// A ROM game: Steam has no landscape image for these shortcuts, so its portrait
// cover, small, on the left, and the title, ROM name and labels on the right.
// Not in the library: a cartridge instead of the cover, and nothing to open.
function PanelRomRow({ pg }) {
    const labels = pg.appId ? tileLabelsFor(pg.appId, getInstalledIds()) : [];
    const covers = pg.appId ? romCoverUrls(pg.appId) : [];
    // Covers that failed to load: the next one is tried
    const [failed, setFailed] = SP_REACT.useState([]);
    const cover = covers.find(u => !failed.includes(u));
    return (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { className: "ez13-panel-rom", "data-ez13-key": `game:${pg.key}`, children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => { if (pg.appId)
                    openGamePage(pg.appId); }, children: SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "center", gap: "10px", textAlign: "left" }, children: [SP_JSX.jsxs("div", { style: {
                                width: "48px", height: "72px", flexShrink: 0, background: "rgba(0,0,0,0.25)",
                                display: "flex", alignItems: "center", justifyContent: "center",
                            }, children: [!pg.appId && SP_JSX.jsx("span", { style: { display: "flex", fontSize: "26px", opacity: 0.6 }, children: SP_JSX.jsx(CartridgeIcon, {}) }), cover && (SP_JSX.jsx("img", { src: cover, loading: "lazy", decoding: "async", onError: () => setFailed(f => [...f, cover]), style: { width: "100%", height: "100%", objectFit: "cover", display: "block" } }))] }), SP_JSX.jsxs("div", { style: { flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "3px", lineHeight: 1.25 }, children: [SP_JSX.jsx("span", { style: { ...twoLines, fontSize: "0.9em" }, children: pg.game.title }), pg.romName && SP_JSX.jsx("span", { style: { ...twoLines, fontSize: "0.7em", opacity: 0.7 }, children: pg.romName }), labels.map(l => SP_JSX.jsx("span", { style: { ...tileLabelStyle, color: l.color }, children: l.text }, l.text))] })] }) }) }) }));
}
// ROM games under a heading per console
function PanelRomGroups({ roms }) {
    return (SP_JSX.jsx(SP_JSX.Fragment, { children: romsBySystem(roms).map(([system, games], i) => (SP_JSX.jsxs(SP_REACT.Fragment, { children: [SP_JSX.jsx(PanelHeading, { text: SYSTEM_LABELS[system] ?? system, first: i === 0 }), games.map(pg => SP_JSX.jsx(PanelRomRow, { pg: pg }, pg.key))] }, system))) }));
}
function PanelCategoryView({ category, onBack }) {
    const empty = category.owned.length === 0 && category.unowned.length === 0;
    const rootRef = SP_REACT.useRef(null);
    // Steam keeps the focus at the same position as in the blocks list (the
    // 4th block → the 3rd game): start on the first game (or "Itzuli" if none)
    SP_REACT.useEffect(() => {
        const r = requestAnimationFrame(() => {
            try {
                const buttons = rootRef.current?.querySelectorAll(".DialogButton");
                (buttons?.[1] ?? buttons?.[0])?.focus();
            }
            catch { }
        });
        return () => cancelAnimationFrame(r);
    }, [category.id]);
    return (SP_JSX.jsx(DFL.PanelSection, { title: category.title, children: SP_JSX.jsxs("div", { ref: rootRef, children: [SP_JSX.jsx("style", { children: panelCss() }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: onBack, children: "\u2190 Itzuli" }) }), empty && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { opacity: 0.7, fontSize: "0.85em" }, children: "Ez dago jokorik." }) })), category.id === "roms"
                    ? SP_JSX.jsx(PanelRomGroups, { roms: category.owned })
                    : category.owned.map(pg => SP_JSX.jsx(PanelGameRow, { pg: pg, category: category.id }, pg.key)), category.id !== "discounts" && category.unowned.length > 0 && (SP_JSX.jsx(PanelHeading, { text: category.id === "roms" ? "Liburutegian ez dituzunak" : "Erosi gabeak", first: category.owned.length === 0, section: category.id === "roms" })), category.id === "roms"
                    ? SP_JSX.jsx(PanelRomGroups, { roms: category.unowned })
                    : category.unowned.map(pg => SP_JSX.jsx(PanelGameRow, { pg: pg, category: category.id }, pg.key))] }) }));
}
// --- Where the panel was when the sidebar closed ---
// Closing the sidebar unmounts the panel. The open screen and the focused item
// are kept here, so reopening it continues in the same place (until the plugin
// reloads).
const panelPlace = { showConfig: false, openCategory: null, focusKey: null };
// Goes back to the initial screen; null when already there
let panelBack = null;
// One press must not go back twice (our screen, then Decky's plugin list)
const PANEL_BACK_GUARD_MS = 300;
const PANEL_FOCUSABLE = "button, [tabindex]";
// Steam may set its own focus while the sidebar opens: check again after it
const PANEL_RESTORE_RECHECK_MS = 250;
// An item's data-ez13-key, or its position ("#2") for the fixed buttons
function panelFocusKeyOf(root, target) {
    const key = target.closest("[data-ez13-key]")?.getAttribute("data-ez13-key");
    if (key)
        return key;
    const i = Array.from(root.querySelectorAll(PANEL_FOCUSABLE)).indexOf(target);
    return i < 0 ? null : `#${i}`;
}
function findPanelItem(root, key) {
    if (key.startsWith("#")) {
        return root.querySelectorAll(PANEL_FOCUSABLE)[Number(key.slice(1))] ?? null;
    }
    const item = Array.from(root.querySelectorAll("[data-ez13-key]")).find(e => e.getAttribute("data-ez13-key") === key);
    return item?.querySelector(".DialogButton") ?? null;
}
/**
 * Remembers the panel's focused item, and focuses it again on mount. Also makes
 * B go back to the initial screen before leaving the plugin.
 */
function PanelPlaceKeeper({ children }) {
    const rootRef = SP_REACT.useRef(null);
    // Until the old focus is back, Steam's own initial focus must not replace it
    const restoring = SP_REACT.useRef(panelPlace.focusKey !== null);
    SP_REACT.useEffect(() => {
        const key = panelPlace.focusKey;
        if (key === null)
            return;
        const restore = () => {
            try {
                const root = rootRef.current;
                if (!root)
                    return;
                // Item gone: a category has already focused its first game by itself
                const target = findPanelItem(root, key)
                    ?? (panelPlace.openCategory ? null : root.querySelector(PANEL_FOCUSABLE));
                // The sidebar is another window: ask its own document
                if (target && target.ownerDocument.activeElement !== target)
                    target.focus();
            }
            catch { }
        };
        const r = requestAnimationFrame(restore);
        const t = setTimeout(() => {
            // Not if the user has already gone to another screen
            if (restoring.current && panelPlace.focusKey === key)
                restore();
            restoring.current = false;
        }, PANEL_RESTORE_RECHECK_MS);
        return () => { cancelAnimationFrame(r); clearTimeout(t); };
    }, []);
    // Steam sends B to the node it thinks is focused, which may be outside our
    // content (Decky's title bar), so a handler on our own screens can miss it.
    // Listen on Decky's whole plugin view (view > padding div > our root), in the
    // capture phase: before Decky's handler there, which closes the plugin.
    SP_REACT.useEffect(() => {
        const root = rootRef.current;
        const view = root?.parentElement?.parentElement ?? root;
        if (!view)
            return;
        let lastBackAt = -Infinity;
        const onCancel = (evt) => attempt("panel", "back", undefined, () => {
            const back = panelBack;
            if (!back && performance.now() - lastBackAt > PANEL_BACK_GUARD_MS)
                return; // Decky's turn
            evt.stopPropagation();
            evt.preventDefault(); // else Steam takes B as unhandled
            if (!back)
                return;
            lastBackAt = performance.now();
            back();
        });
        view.addEventListener("vgp_oncancel", onCancel, true);
        return () => view.removeEventListener("vgp_oncancel", onCancel, true);
    }, []);
    return (SP_JSX.jsx("div", { ref: rootRef, onFocusCapture: e => {
            try {
                // A screen change clears the key: from then on the new focus counts
                if (restoring.current && panelPlace.focusKey !== null)
                    return;
                restoring.current = false;
                if (rootRef.current)
                    panelPlace.focusKey = panelFocusKeyOf(rootRef.current, e.target);
            }
            catch { }
        }, children: children }));
}
function Content() {
    return SP_JSX.jsx(PanelPlaceKeeper, { children: SP_JSX.jsx(PanelScreens, {}) });
}
function PanelScreens() {
    const [loading, setLoading] = SP_REACT.useState(false);
    const [error, setError] = SP_REACT.useState(null);
    const [showConfig, setShowConfigState] = SP_REACT.useState(panelPlace.showConfig);
    const [openCategory, setOpenCategoryState] = SP_REACT.useState(panelPlace.openCategory);
    const setShowConfig = (show) => {
        panelPlace.showConfig = show;
        panelPlace.focusKey = null;
        setShowConfigState(show);
    };
    const setOpenCategory = (id) => {
        panelPlace.openCategory = id;
        panelPlace.focusKey = null;
        setOpenCategoryState(id);
    };
    const [, setTick] = SP_REACT.useState(0);
    const blocksRef = SP_REACT.useRef(null);
    const lastCategory = SP_REACT.useRef(null);
    // Back from a category ("Itzuli"): focus its block again, not whatever
    // sits at the position the focus had in the games list
    SP_REACT.useEffect(() => {
        if (openCategory !== null) {
            lastCategory.current = openCategory;
            return;
        }
        const id = lastCategory.current;
        if (!id)
            return;
        const r = requestAnimationFrame(() => {
            try {
                const blocks = blocksRef.current;
                // The block may be gone (no discounts left): then the first one
                (blocks?.querySelector(`[data-ez13-cat="${id}"] .DialogButton`)
                    ?? blocks?.querySelector(".DialogButton"))?.focus();
            }
            catch { }
        });
        return () => cancelAnimationFrame(r);
    }, [openCategory]);
    // Redraw when the games, the integrations' data, the settings or the
    // discounts change (e.g. emptied by "Garbitu datuak")
    SP_REACT.useEffect(() => {
        const refresh = () => setTick(t => t + 1);
        registryUpdateListeners.add(refresh);
        configListeners.add(refresh);
        const offDiscounts = onDiscountsChange(refresh);
        return () => {
            registryUpdateListeners.delete(refresh);
            configListeners.delete(refresh);
            offDiscounts();
        };
    }, []);
    const loaded = allGames.length > 0;
    const categories = loaded ? guard("panel", "categories", [], buildPanelCategories) : [];
    const category = categories.find(c => c.id === openCategory);
    // The open category is gone (e.g. no discounts left): the initial screen is
    // shown, so forget it instead of jumping back in if it returns later
    const categoryGone = openCategory !== null && !category;
    SP_REACT.useEffect(() => {
        if (!categoryGone)
            return;
        panelPlace.openCategory = null;
        setOpenCategoryState(null);
    }, [categoryGone]);
    // What B does here (see PanelPlaceKeeper); nothing on the initial screen
    SP_REACT.useEffect(() => {
        panelBack = showConfig ? () => setShowConfig(false) : category ? () => setOpenCategory(null) : null;
        return () => { panelBack = null; };
    });
    const analyzeGames = async () => {
        setLoading(true);
        setError(null);
        try {
            const games = await loadGames();
            // Never reject. EmuDeck's first read can be slow (every ROM is hashed once).
            await withRegistrySyncHeld(() => Promise.all([loadStoreIntegrations(0), loadEmudeck(0)]));
            applyLoadedGames(games);
            if (games.extraError)
                setError(games.extraError); // the hub's games are shown anyway
            // Force re-run on next startup so fresh data is used next time
            initPromise = null;
            updateRegistryFromData(); // redraws through registryUpdateListeners
            refreshDiscounts();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : "Errore ezezaguna");
        }
        finally {
            setLoading(false);
        }
    };
    if (showConfig) {
        return SP_JSX.jsx(ConfigView, { onClose: () => setShowConfig(false) });
    }
    if (category) {
        return SP_JSX.jsx(PanelCategoryView, { category: category, onBack: () => setOpenCategory(null) });
    }
    return (SP_JSX.jsxs(DFL.PanelSection, { title: "Euskarazko jokoak", children: [SP_JSX.jsxs(DFL.PanelSectionRow, { children: [SP_JSX.jsx("div", { style: { opacity: 0.7, fontSize: "0.85em" }, children: "Baliteke liburutegian instalatuta dituzun jokoek euskarazko itzulpena izatea." }), SP_JSX.jsxs(DFL.Focusable, { style: { display: "flex", gap: "6px", alignItems: "stretch", marginTop: "8px", marginBottom: "12px" }, "flow-children": "horizontal", children: [SP_JSX.jsx("div", { style: { flex: 1, minWidth: 0 }, children: SP_JSX.jsx(DFL.DialogButton, { onClick: analyzeGames, disabled: loading, style: { width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "7px" }, children: loading ? (SP_JSX.jsx("span", { children: "Aztertzen..." })) : (SP_JSX.jsxs(SP_JSX.Fragment, { children: [loaded ? SP_JSX.jsx(FaSync, {}) : SP_JSX.jsx(FaEye, {}), SP_JSX.jsx("span", { children: loaded ? "Berritu zerrenda" : "Aztertu jokoak" })] })) }) }), SP_JSX.jsx("div", { style: { flexShrink: 0, display: "flex" }, children: SP_JSX.jsx(DFL.DialogButton, { onClick: () => setShowConfig(true), style: { minWidth: "unset", padding: "8px 12px", height: "100%" }, children: SP_JSX.jsx(FaCog, {}) }) })] })] }), error && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { color: "#ff6b6b", fontSize: "0.85em" }, children: error }) })), categories.length > 0 && SP_JSX.jsx("style", { children: panelCss() }), SP_JSX.jsx("div", { ref: blocksRef, children: categories.map(c => (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { "data-ez13-cat": c.id, "data-ez13-key": `cat:${c.id}`, className: c.id === "discounts" ? "ez13-panel-discounts" : undefined, children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => setOpenCategory(c.id), children: SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "center", gap: "12px", textAlign: "left" }, children: [SP_JSX.jsx("div", { className: "ez13-panel-icon", children: CATEGORY_ICONS[c.id] }), SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 }, children: [SP_JSX.jsx("span", { style: { fontSize: "0.9em" }, children: c.title }), SP_JSX.jsx("span", { style: { fontSize: "0.75em", opacity: c.id === "discounts" ? 0.85 : 0.6 }, children: c.subtitle })] })] }) }) }) }, c.id))) })] }));
}
// --- Library section: "Euskaraz" tab ---
let cachedTabAppGrid = undefined;
function sameItems(a, b) {
    if (a.length !== b.length)
        return false;
    for (let i = 0; i < a.length; i++)
        if (a[i] !== b[i])
            return false;
    return true;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let euskarazCollectionCache = null;
// Steam's overviews of the integration's shortcuts that have a translation
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function storeLibraryApps(integration) {
    const { byAppId } = matchesOf(integration);
    if (byAppId.size === 0)
        return [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const allApps = window.appStore?.allApps ?? [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return allApps.filter((app) => byAppId.has(String(app?.appid)));
}
// Steam's overviews of EmuDeck's ROM shortcuts that have a translation
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function emudeckLibraryApps() {
    if (!isEmudeckActive() || emudeckMatches.size === 0)
        return [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const allApps = window.appStore?.allApps ?? [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return allApps.filter((app) => emudeckMatches.has(String(app?.appid)));
}
function buildEuskarazCollection() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const cs = window.collectionStore;
    // Prefer the raw map: avoids MobX getters that can throw on a half-hydrated store
    const allGamesCollection = cs?.appTypeCollectionMap?.get("type-games") ?? cs?.GetCollection?.("type-games");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const allApps = allGamesCollection?.allApps ?? [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let filteredApps = allApps.filter((app) => localizedGamesMap.has(String(app.appid)));
    // Unifideck's and Heroic's games (non-Steam shortcuts) go in the same grid: Steam draws them like any other
    for (const integration of storeIntegrations) {
        filteredApps = filteredApps.concat(guard(integration.feature, "collection", [], () => storeLibraryApps(integration)));
    }
    // EmuDeck's ROMs too (also non-Steam shortcuts)
    filteredApps = filteredApps.concat(guard("emudeck", "collection", [], emudeckLibraryApps));
    const ownedCount = filteredApps.length; // before hiding games without the translation installed
    if (!pluginConfig.euskarazShowNotInstalled) {
        const reg = loadRegistry();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        filteredApps = filteredApps.filter((app) => {
            const game = localizedForApp(String(app.appid));
            if (game?.official)
                return true;
            const entry = reg.get(String(app.appid));
            return entry && (entry.state === 'installed' || entry.state === 'updateAvailable');
        });
    }
    // Same games as last time: hand Steam's grid the same collection object, so
    // it can reuse its render instead of re-sorting and redrawing everything.
    if (euskarazCollectionCache && euskarazCollectionCache.ownedCount === ownedCount &&
        sameItems(euskarazCollectionCache.allApps, filteredApps)) {
        return euskarazCollectionCache;
    }
    const collection = {
        AsDeletableCollection: () => null,
        AsDragDropCollection: () => null,
        AsEditableCollection: () => null,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        // Steam calls this on every tab-strip render; a throw here takes down the
        // whole library, so never trust the filter's shape.
        GetAppCountWithToolsFilter: (appFilter) => {
            if (typeof appFilter?.Matches !== "function")
                return filteredApps.length;
            try {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                return filteredApps.filter((app) => appFilter.Matches(app)).length;
            }
            catch {
                return filteredApps.length;
            }
        },
        bAllowsDragAndDrop: false,
        bIsDeletable: false,
        bIsDynamic: false,
        bIsEditable: false,
        ownedCount,
        displayName: "Euskaraz",
        id: "ezdeck13-euskaraz",
        allApps: filteredApps,
        visibleApps: [...filteredApps],
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        apps: new Map(filteredApps.map((app) => [app.appid, app])),
    };
    euskarazCollectionCache = collection;
    return collection;
}
// --- Library section: "Erosi gabeak" tab (translated games not owned) ---
// Steam's grid only renders apps from the user's library, so unbought games
// get their own tab (right after "Euskaraz") with our own tiles; each one
// opens the game's store page. A separate tab, not a section under the grid:
// Steam's grid never hands D-pad focus to anything below it, while L1/R1
// tab switching always works.
function getUnownedGames() {
    if (!pluginConfig.euskarazShowUnowned)
        return [];
    const games = findUnownedGames();
    // Same games as last time: return the same array (no re-sort, no re-render)
    if (unownedCache && sameItems(unownedCache.unsorted, games))
        return unownedCache.sorted;
    const sorted = [...games].sort((a, b) => a.title.localeCompare(b.title));
    unownedCache = { unsorted: games, sorted };
    return sorted;
}
let unownedCache = null;
// The translated Steam games the user doesn't own, whether the tab is shown
// or not (the discount check uses them too). Empty until Steam's library loads.
function findUnownedGames() {
    const owned = getOwnedSteamIds();
    // An empty library means Steam hasn't loaded it yet: don't call everything unowned
    if (owned.size === 0)
        return [];
    // Owned in another store, as Unifideck or Heroic say (installed or not): not "unbought"
    const ownedElsewhere = getOwnedElsewhereIds();
    return Array.from(localizedGamesMap.values())
        .filter(g => !owned.has(steamIdOf(g)) && !ownedElsewhere.has(g.id));
}
// App ids of Steam's library (installed or not; non-Steam shortcuts too).
// Empty until Steam has loaded it.
function getOwnedSteamIds() {
    const owned = new Set();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const app of (w.appStore?.allApps ?? []))
        owned.add(String(app.appid));
    const cs = w.collectionStore;
    const allGames = cs?.appTypeCollectionMap?.get("type-games") ?? cs?.GetCollection?.("type-games");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const app of (allGames?.allApps ?? []))
        owned.add(String(app.appid));
    return owned;
}
// --- Steam discounts of the unbought games (see discounts.ts) ---
// Checked at startup and every few hours: the tiles of "Erosi gabeak" get a
// badge, and a toast lists the discounts that are new since the last check.
const DISCOUNT_CHECK_MS = 6 * 60 * 60 * 1000;
const DISCOUNT_TOAST_MAX = 5;
let discountCheck = null;
function refreshDiscounts() {
    if (!discountCheck) {
        discountCheck = checkDiscounts()
            .catch(e => console.error("[Ez Deck 13] Discount check failed:", e))
            .finally(() => { discountCheck = null; });
    }
    return discountCheck;
}
async function checkDiscounts() {
    if (!pluginConfig.showDiscounts)
        return;
    const games = guard("library", "unownedForDiscounts", [], findUnownedGames);
    // Nothing to ask (or the games list isn't loaded): keep what was seen before
    if (games.length === 0)
        return;
    const found = await loadDiscounts(games.map(steamIdOf));
    if (!found)
        return;
    if (!pluginConfig.showDiscounts) {
        clearDiscounts();
        return;
    }
    const fresh = takeNewDiscounts(found);
    if (fresh.length === 0 || !pluginConfig.showNotifications)
        return;
    const items = fresh.map(id => {
        const d = found.get(id);
        return `${localizedGamesMap.get(id)?.title ?? id} (-${formatPercent(d.percent)}, ${d.price})`;
    });
    const shown = items.slice(0, DISCOUNT_TOAST_MAX);
    if (items.length > shown.length)
        shown.push(`eta beste ${items.length - shown.length}`);
    toaster.toast({ title: "Beherapenak euskarazko jokoetan", body: shown.join(", "), duration: 7000 });
}
function useDiscount(steamId) {
    const [discount, setDiscount] = SP_REACT.useState(() => getDiscount(steamId));
    SP_REACT.useEffect(() => {
        setDiscount(getDiscount(steamId));
        return onDiscountsChange(() => setDiscount(getDiscount(steamId)));
    }, [steamId]);
    return pluginConfig.showDiscounts ? discount : undefined;
}
function openStorePage(steamId) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const url = window.SteamClient?.URL;
    if (typeof url?.ExecuteSteamURL === "function") {
        url.ExecuteSteamURL(`steam://store/${steamId}`);
    }
    else {
        DFL.Navigation.NavigateToExternalWeb(`https://store.steampowered.com/app/${steamId}`);
    }
}
// Shared by the "Erosi gabeak euskaraz" tiles (React) and the labels added to
// Steam's own tiles in "Euskaraz" (DOM), so both look identical. Fixed px
// sizes: an `em` size would follow each container's different font size.
const tileLabelBoxStyle = {
    position: "absolute", top: "6px", left: "6px", zIndex: "2", pointerEvents: "none",
    display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "3px",
};
const tileLabelStyle = {
    padding: "2px 6px", borderRadius: "2px", background: "rgba(10,10,10,0.85)",
    fontSize: "11px", lineHeight: "15px", fontWeight: "bold", textTransform: "uppercase",
    letterSpacing: "0.02em", fontFamily: "inherit",
};
const LABEL_GRAY = "rgba(255, 255, 255, 0.6)";
const LABEL_GREEN = "#4caf50";
// Discount badge on the games' images (dark text)
const DISCOUNT_BG = "#a1cd44";
// The sidebar's discounts block: white text needs a darker green to read well
const DISCOUNT_BLOCK_BG = "#5a9e1a";
// The discounted price, right next to the percentage
const PRICE_BG = "#0d1620";
// --- Labels on Steam's own tiles in the "Euskaraz" tab ---
// Steam renders those tiles, so the labels are added to its DOM: each tile's
// game is recognised from its cover image URL, and a MutationObserver keeps
// the labels right as the (virtualised) grid adds or recycles tiles.
const APPID_IN_IMG = [/\/(?:assets|apps)\/(\d+)[/_]/, /\/customimages\/(\d+)p/];
function appIdFromImg(img) {
    const src = img.currentSrc || img.src || "";
    for (const re of APPID_IN_IMG) {
        const m = src.match(re);
        if (m)
            return m[1];
    }
    return null;
}
// Labels for a translated game you own: INSTALATU GABE (the game isn't
// installed in Steam, or in Unifideck or Heroic for theirs; EmuDeck's ROMs always
// are), OFIZIALA (official translation). Both can show.
function tileLabelsFor(steamId, installed) {
    const game = localizedForApp(steamId);
    if (!game)
        return [];
    const ed = emudeckMatchFor(steamId);
    const storeMatch = ed ? undefined : storeMatchFor(steamId);
    const notInstalled = ed ? false : storeMatch ? !storeMatch.sg.installed : !installed.has(steamId);
    const labels = [];
    if (notInstalled)
        labels.push({ text: "Instalatu gabe", color: LABEL_GRAY });
    if (game.official)
        labels.push({ text: "Ofiziala", color: LABEL_GREEN });
    return labels;
}
// Installed games, recomputed at most once a second (not once per DOM change)
let installedIdsCache = null;
function getInstalledIds() {
    const now = Date.now();
    if (installedIdsCache && now - installedIdsCache.at < 1000)
        return installedIdsCache.ids;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const allApps = window.appStore?.allApps ?? [];
    const ids = new Set(allApps.filter(isAppFullyInstalled).map(app => String(app.appid)));
    installedIdsCache = { at: now, ids };
    return ids;
}
// Label the tiles inside `scopes` (the whole grid, or just what Steam added)
function applyTileLabels(scopes) {
    const installed = getInstalledIds();
    const done = new Set();
    const imgs = [];
    for (const scope of scopes) {
        if (scope instanceof HTMLImageElement)
            imgs.push(scope);
        else
            imgs.push(...Array.from(scope.querySelectorAll("img")));
    }
    imgs.forEach(img => {
        const container = img.parentElement;
        if (!container || done.has(container))
            return;
        const steamId = appIdFromImg(img);
        if (!steamId || !localizedForApp(steamId))
            return;
        done.add(container);
        const labels = tileLabelsFor(steamId, installed);
        const key = `${steamId}:${labels.map(l => l.text).join("|")}`;
        let box = container.querySelector(":scope > .ez13-tile-labels");
        if (box?.dataset.key === key)
            return;
        if (labels.length === 0) {
            box?.remove();
            return;
        }
        if (!box) {
            box = container.ownerDocument.createElement("div");
            box.className = "ez13-tile-labels";
            Object.assign(box.style, tileLabelBoxStyle);
            if (getComputedStyle(container).position === "static")
                container.style.position = "relative";
            container.appendChild(box);
        }
        box.dataset.key = key;
        box.replaceChildren(...labels.map(l => {
            const span = container.ownerDocument.createElement("span");
            span.textContent = l.text;
            Object.assign(span.style, tileLabelStyle, { color: l.color });
            return span;
        }));
    });
}
function GridTileLabels({ children }) {
    const ref = SP_REACT.useRef(null);
    SP_REACT.useEffect(() => {
        const root = ref.current;
        if (!root)
            return;
        let frame = 0;
        let full = false; // relabel the whole grid
        const pending = new Set(); // or only these new/changed nodes
        const run = () => {
            frame = 0;
            const scopes = full ? [root] : Array.from(pending).filter(n => n.isConnected && root.contains(n));
            full = false;
            pending.clear();
            if (scopes.length > 0)
                attempt("library", "tileLabels", undefined, () => applyTileLabels(scopes));
        };
        const schedule = () => { if (!frame)
            frame = requestAnimationFrame(run); };
        const scheduleAll = () => { full = true; schedule(); };
        const isOurs = (n) => !!n.closest?.(".ez13-tile-labels");
        const observer = new MutationObserver(muts => {
            for (const m of muts) {
                if (isOurs(m.target))
                    continue; // our own label changes
                if (m.type === "attributes") {
                    pending.add(m.target);
                    continue;
                }
                m.addedNodes.forEach(n => {
                    if (n.nodeType !== 1 || isOurs(n))
                        return;
                    const el = n;
                    // A new tile (has its cover): just it. Something else changed inside
                    // a tile (e.g. install status): recheck the parent, which holds the cover.
                    if (el instanceof HTMLImageElement || el.querySelector("img"))
                        pending.add(el);
                    else
                        pending.add(m.target);
                });
            }
            if (pending.size > 0)
                schedule();
        });
        observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
        // Translation installed/removed: labels may change anywhere
        const onRegistry = () => { installedIdsCache = null; scheduleAll(); };
        registryUpdateListeners.add(onRegistry);
        scheduleAll();
        return () => {
            observer.disconnect();
            registryUpdateListeners.delete(onRegistry);
            if (frame)
                cancelAnimationFrame(frame);
        };
    }, []);
    return SP_JSX.jsx("div", { ref: ref, children: children });
}
// Bottom right of a game's image: "-%50" on green, then the price on near-black
function DiscountBadge({ discount }) {
    return (SP_JSX.jsxs("div", { style: { ...tileLabelBoxStyle, top: "auto", left: "auto", bottom: "6px", right: "6px", flexDirection: "row", gap: 0 }, children: [SP_JSX.jsxs("span", { style: { ...tileLabelStyle, background: DISCOUNT_BG, color: PRICE_BG, borderRadius: "2px 0 0 2px", whiteSpace: "nowrap" }, children: ["-", formatPercent(discount.percent)] }), SP_JSX.jsx("span", { style: { ...tileLabelStyle, background: PRICE_BG, color: "#fff", borderRadius: "0 2px 2px 0", textTransform: "none", whiteSpace: "nowrap" }, children: discount.price })] }));
}
function UnownedGameTile({ game }) {
    const [imgFailed, setImgFailed] = SP_REACT.useState(false);
    const steamId = steamIdOf(game);
    const discount = useDiscount(steamId);
    const cdn = `https://cdn.cloudflare.steamstatic.com/steam/apps/${steamId}`;
    const open = () => attempt("library", "openStore", undefined, () => openStorePage(steamId));
    return (SP_JSX.jsx(DFL.Focusable, { className: "ez13-unowned-tile", onActivate: open, onClick: open, 
        // A few px narrower than its grid cell, centred
        style: { display: "flex", flexDirection: "column", cursor: "pointer", width: "calc(100% - 6px)", justifySelf: "center" }, children: SP_JSX.jsxs("div", { style: {
                position: "relative", aspectRatio: "2 / 3", overflow: "hidden",
                background: "rgba(255,255,255,0.06)", display: "flex", alignItems: "center", justifyContent: "center",
            }, children: [!imgFailed ? (SP_JSX.jsx("img", { src: `${cdn}/library_600x900.jpg`, loading: "lazy", decoding: "async", onError: () => setImgFailed(true), style: { width: "100%", height: "100%", objectFit: "cover" } })) : (SP_JSX.jsx("span", { style: { padding: "8px", textAlign: "center", fontSize: "0.85em", color: "rgba(255,255,255,0.8)" }, children: game.title })), SP_JSX.jsxs("div", { style: tileLabelBoxStyle, children: [SP_JSX.jsx("span", { style: { ...tileLabelStyle, color: LABEL_GRAY }, children: "Erosi gabe" }), game.official && SP_JSX.jsx("span", { style: { ...tileLabelStyle, color: LABEL_GREEN }, children: "Ofiziala" })] }), discount && SP_JSX.jsx(DiscountBadge, { discount: discount })] }) }));
}
function UnownedGamesSection({ games }) {
    return (SP_JSX.jsxs("div", { style: { padding: "16px 12px 48px" }, children: [SP_JSX.jsx("style", { children: `
        .ez13-unowned-tile { transition: transform 0.15s ease-out; transform-origin: center; }
        .ez13-unowned-tile.gpfocus, .ez13-unowned-tile:hover { transform: scale(1.06); z-index: 1; }
      ` }), SP_JSX.jsx(DFL.Focusable, { "flow-children": "grid", style: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: "20px" }, children: games.map(g => SP_JSX.jsx(UnownedGameTile, { game: g }, steamIdOf(g))) })] }));
}
// Builds the new tab list with the "Euskaraz" tab injected. Pure logic, no
// hooks: safe to skip entirely (guard) when the feature is disabled.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function injectEuskarazTab(result, deps) {
    if (!Array.isArray(result))
        return result;
    // Detect [tabsArray, ...rest] tuple or legacy direct array
    let tabs;
    let isTuple = false;
    let tupleRest = [];
    if (result.length >= 2 &&
        Array.isArray(result[0]) &&
        result[0].length > 0 &&
        result[0][0]?.id &&
        result[0][0]?.content) {
        tabs = result[0];
        isTuple = true;
        tupleRest = result.slice(1);
    }
    else if (result.length > 0 && result[0]?.id && result[0]?.content) {
        tabs = result;
    }
    else {
        return result;
    }
    // Idempotency: never splice our tab twice
    if (tabs.some((t) => t?.id === "ezdeck13-euskaraz" || t?.id === "ezdeck13-unowned"))
        return result;
    // Need API data to build the collection
    if (localizedGamesMap.size === 0)
        return result;
    // Config: hide Euskaraz section
    if (!pluginConfig.showEuskarazSection)
        return result;
    // Use AllGames as template to extract the TabAppGrid component. Other
    // plugins may remove it: Unifideck hides Steam's default tabs (AllGames,
    // Installed…) and puts its own in their place. Its tabs are built the same
    // way (TabContext.Provider > TabAppGrid), so any tab holding Steam's grid
    // will do as a template.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const findGrid = (content) => DFL.findInReactTree(content, 
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (elt) => elt?.type?.toString?.().includes("Library_FilteredByHeader"))?.type;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tabTemplate = tabs.find((t) => t?.id === "AllGames")
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ?? tabs.find((t) => t?.content && findGrid(t.content));
    if (!tabTemplate)
        return result;
    if (!cachedTabAppGrid)
        cachedTabAppGrid = findGrid(tabTemplate.content);
    if (!cachedTabAppGrid)
        return result;
    const TabAppGrid = cachedTabAppGrid;
    const TabContext = tabTemplate.content.type?._context;
    const [eSortBy, setSortBy, showSortingContextMenu] = deps;
    // Find the app filter by shape, never by position: Steam reorders these deps
    // between client builds (it moved from index 6 to 7 in mid-2026).
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const collectionsAppFilterGamepad = deps.find((d) => typeof d?.Matches === "function");
    const collection = buildEuskarazCollection();
    const unowned = getUnownedGames();
    if (collection.allApps.length === 0 && unowned.length === 0)
        return result;
    const withContext = (label, node) => TabContext
        ? SP_JSX.jsx(TabContext.Provider, { value: { label }, children: node })
        : node;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const newTabs = [];
    if (collection.allApps.length > 0) {
        newTabs.push({
            title: "Euskaraz",
            id: "ezdeck13-euskaraz",
            // Inherit the AllGames footer (button hints, menu callbacks); an empty
            // object makes Steam's gamepad tab strip skip the tab.
            footer: { ...(tabTemplate.footer ?? {}) },
            content: withContext("Euskaraz", (SP_JSX.jsx(SafeBoundary, { feature: "library", children: SP_JSX.jsx(GridTileLabels, { children: SP_JSX.jsx(TabAppGrid, { collection: collection, setSortBy: setSortBy, eSortBy: eSortBy, showSortingContextMenu: showSortingContextMenu }) }) }))),
            renderTabAddon: () => guard("library", "tabAddon", null, () => {
                let count;
                try {
                    count = collection.GetAppCountWithToolsFilter(collectionsAppFilterGamepad);
                }
                catch {
                    count = collection.visibleApps.length;
                }
                // Not-installed hidden: "installed / owned"; otherwise just the count
                const label = pluginConfig.euskarazShowNotInstalled ? `${count}` : `${count} / ${collection.ownedCount}`;
                return SP_JSX.jsx("span", { className: DFL.gamepadTabbedPageClasses?.TabCount || "", children: label });
            }),
        });
    }
    if (unowned.length > 0) {
        newTabs.push({
            title: "Erosi gabeak euskaraz",
            id: "ezdeck13-unowned",
            footer: { ...(tabTemplate.footer ?? {}) },
            content: withContext("Erosi gabeak euskaraz", (SP_JSX.jsx(SafeBoundary, { feature: "library", children: SP_JSX.jsx(UnownedGamesSection, { games: unowned }) }))),
            renderTabAddon: () => guard("library", "tabAddon", null, () => SP_JSX.jsx("span", { className: DFL.gamepadTabbedPageClasses?.TabCount || "", children: unowned.length })),
        });
    }
    const favIdx = tabs.findIndex((t) => t?.id === "Favorites");
    const insertAt = favIdx >= 0 ? favIdx + 1 : tabs.length;
    const merged = [...tabs.slice(0, insertAt), ...newTabs, ...tabs.slice(insertAt)];
    return isTuple ? [merged, ...tupleRest] : merged;
}
// IMPORTANT: the handlers below run inside Steam's library components and call
// React hooks. Hook calls must happen identically on every render, so they are
// never skipped; only the non-hook logic is wrapped with attempt()/guard().
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function patchLibrary() {
    return routerHook.addPatch("/library", (props) => attempt("library", "routePatch", props, () => {
        DFL.afterPatch(props.children, "type", (_, ret1) => {
            if (!ret1?.type)
                return ret1;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            let innerPatch;
            let memoCache;
            SP_REACT.useEffect(() => {
                return () => { try {
                    if (innerPatch)
                        innerPatch.unpatch();
                }
                catch { } };
            });
            attempt("library", "patchRet1", undefined, () => DFL.afterPatch(ret1, "type", (_, ret2) => attempt("library", "patchRet2", ret2, () => {
                if (!ret2?.type)
                    return ret2;
                if (memoCache) {
                    ret2.type = memoCache;
                }
                else {
                    const origMemoComponent = ret2.type.type;
                    // Newer Steam builds can leave `.type.type` empty on some render
                    // paths; wrapping it would end up calling undefined(...args).
                    if (typeof origMemoComponent !== "function")
                        return ret2;
                    DFL.wrapReactType(ret2);
                    innerPatch = DFL.replacePatch(ret2.type, "type", (args) => {
                        // Grab React's current dispatcher to intercept useMemo
                        const hooks = attempt("library", "getDispatcher", null, () => 
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        window.SP_REACT
                            ?.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED
                            ?.ReactCurrentDispatcher?.current ||
                            Object.values(
                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                            window.SP_REACT
                                ?.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE || {}).find((p) => p?.useEffect));
                        if (!hooks?.useMemo)
                            return origMemoComponent(...args);
                        const realUseMemo = hooks.useMemo;
                        const realUseState = hooks.useState;
                        const realUseEffect = hooks.useEffect;
                        // Subscribe to config / safety changes so the tab updates live
                        let configVer = 0;
                        if (realUseState && realUseEffect) {
                            const [ver, setVer] = realUseState(0);
                            configVer = ver;
                            realUseEffect(() => {
                                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                const cb = () => { try {
                                    setVer((v) => v + 1);
                                }
                                catch { } };
                                configListeners.add(cb);
                                const offSafety = onSafetyChange(cb);
                                return () => { configListeners.delete(cb); offSafety(); };
                            }, []);
                        }
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        const fakeUseMemo = (fn, deps) => {
                            return realUseMemo(() => {
                                const result = fn(); // Steam's own computation: not ours to catch
                                return guard("library", "injectTab", result, () => injectEuskarazTab(result, deps));
                            }, [...deps, configVer]);
                        };
                        hooks.useMemo = fakeUseMemo;
                        try {
                            return origMemoComponent(...args);
                        }
                        finally {
                            // Always restore, otherwise every component in Steam would keep using our fake useMemo
                            hooks.useMemo = realUseMemo;
                        }
                    });
                    memoCache = ret2.type;
                }
                return ret2;
            })));
            return ret1;
        });
        return props;
    }));
}
// --- Safety notice (sidebar) ---
function SafetyNotice() {
    const [list, setList] = SP_REACT.useState(getDisabledFeatures);
    SP_REACT.useEffect(() => onSafetyChange(() => setList(getDisabledFeatures())), []);
    if (list.length === 0)
        return null;
    return (SP_JSX.jsxs(DFL.PanelSection, { title: "Erroreak", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { color: "#ff6b6b", fontSize: "0.8em" }, children: ["Errore bat gertatu da eta funtzio hauek desgaitu dira:", SP_JSX.jsx("ul", { style: { margin: "4px 0 0", paddingLeft: "16px" }, children: list.map(([f, msg]) => SP_JSX.jsxs("li", { children: [FEATURE_LABELS[f], ": ", SP_JSX.jsx("span", { style: { opacity: 0.7 }, children: msg })] }, f)) })] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => resetFeatures(), children: "Berriro gaitu" }) })] }));
}
function PanelFallback() {
    return (SP_JSX.jsxs(DFL.PanelSection, { title: "Ez Deck 13", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { color: "#ff6b6b", fontSize: "0.85em" }, children: "Errore bat gertatu da panela erakustean." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => resetFeatures(), children: "Berriro saiatu" }) })] }));
}
function SafeContent() {
    return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(SafeBoundary, { feature: "panel", fallback: SP_JSX.jsx(PanelFallback, {}), children: SP_JSX.jsx(Content, {}) }), SP_JSX.jsx(SafeBoundary, { feature: "core", children: SP_JSX.jsx(SafetyNotice, {}) })] }));
}
// --- After an update: ask for a Steam restart ---
// The update reloads the plugin while Steam keeps running, and the library
// patch only hooks in when Steam builds the library page: until Steam
// restarts, the "Euskaraz" and "Erosi gabeak" tabs stay missing.
function askSteamRestart() {
    attempt("core", "askSteamRestart", undefined, () => {
        DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: "Berrabiarazi Steam aldaketak aplikatzeko", strDescription: "Ez Deck 13 pluginaren eguneratzeak dakartzan aldaketak aplikatzeko Steam berrabiarazi beharra dago. Orain berrabiarazi?", strOKButtonText: "Berrabiarazi orain", strCancelButtonText: "Utzi", onOK: () => attempt("core", "restartSteam", undefined, () => 
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            window.SteamClient.User.StartRestart(false)) }));
    });
}
// --- Plugin entry ---
var index = definePlugin(() => {
    // Each setup step is isolated: if one fails, the others (and Steam) keep working.
    const libraryPatch = attempt("library", "addPatch", null, () => patchLibrary());
    const gameDetailsPatch = attempt("badge", "addPatch", null, () => patchGameDetailsRoute());
    loadHostPlatform(); // ready before the first install popup opens
    attempt("core", "startUpdater", undefined, () => startUpdater({ isEnabled: () => pluginConfig.autoUpdate, isBusy: isInstallBusy }));
    // Unifideck and Heroic integrations: each has its own safety feature, nothing else depends on them
    const offStoreIntegrations = storeIntegrations.map(integration => {
        const { feature } = integration;
        const onData = () => attempt(feature, "onData", undefined, () => onStoreData(integration));
        integration.configure({ isEnabled: () => pluginConfig[STORE_INTEGRATION_SETTINGS[feature]] });
        const offData = integration.onChange(onData);
        // After "Berriro gaitu" the integration starts again from fresh data
        let wasDisabled = isDisabled(feature);
        const offSafety = onSafetyChange(() => {
            const nowDisabled = isDisabled(feature);
            if (wasDisabled && !nowDisabled)
                integration.load(0).then(onData);
            wasDisabled = nowDisabled;
        });
        return () => { offData(); offSafety(); };
    });
    // Games installed or removed there while Steam runs (cheap: the backend
    // rereads the files only when they change)
    const storeInterval = setInterval(() => {
        if (!initTriggered)
            return;
        for (const integration of storeIntegrations)
            if (integration.isEnabled())
                integration.load(0);
    }, 60000);
    // EmuDeck integration: its own safety feature, nothing else depends on it
    configureEmudeck({ isEnabled: () => pluginConfig.emudeckIntegration });
    const offEmudeck = onEmudeckChange(() => attempt("emudeck", "onData", undefined, onEmudeckData));
    // After "Berriro gaitu" the integration starts again from fresh data
    let edWasDisabled = isDisabled("emudeck");
    const offEdSafety = onSafetyChange(() => {
        const nowDisabled = isDisabled("emudeck");
        if (edWasDisabled && !nowDisabled)
            loadEmudeck(0).then(() => attempt("emudeck", "onData", undefined, onEmudeckData));
        edWasDisabled = nowDisabled;
    });
    // ROMs added (Steam ROM Manager), removed or patched while Steam runs (the
    // backend only hashes new or changed files). Not while a translation is
    // being installed: it may be patching a ROM right now.
    const edInterval = setInterval(() => {
        if (pluginConfig.emudeckIntegration && initTriggered && !isInstallBusy())
            loadEmudeck(0);
    }, 60000);
    let initTriggered = false;
    // Sales start and end while the Deck runs (or sleeps) for days
    const discountInterval = setInterval(() => {
        if (initTriggered)
            refreshDiscounts();
    }, DISCOUNT_CHECK_MS);
    const interval = setInterval(() => {
        attempt("core", "initInterval", undefined, () => {
            if (!initTriggered) {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const allApps = window.appStore?.allApps ?? [];
                if (allApps.length > 0) {
                    initTriggered = true;
                    clearInterval(interval);
                    initPlugin()
                        .then(() => refreshDiscounts())
                        .catch(e => reportError("core", e, "initPlugin"));
                    announceVersion().then(updated => { if (updated)
                        askSteamRestart(); });
                }
            }
        });
    }, 500);
    return {
        name: "Ez Deck 13",
        titleView: SP_JSX.jsx("div", { className: DFL.staticClasses.Title, children: "Ez Deck 13" }),
        content: SP_JSX.jsx(SafeContent, {}),
        icon: SP_JSX.jsx(ImEllo, {}),
        onDismount() {
            try {
                clearInterval(interval);
            }
            catch { }
            try {
                clearInterval(storeInterval);
            }
            catch { }
            try {
                offStoreIntegrations.forEach(off => off());
            }
            catch { }
            try {
                clearInterval(edInterval);
            }
            catch { }
            try {
                clearInterval(discountInterval);
            }
            catch { }
            try {
                offEmudeck();
                offEdSafety();
            }
            catch { }
            try {
                stopUpdater();
            }
            catch { }
            try {
                endAllSteamLaunches();
            }
            catch { }
            try {
                if (libraryPatch)
                    routerHook.removePatch("/library", libraryPatch);
            }
            catch { }
            try {
                if (gameDetailsPatch)
                    routerHook.removePatch("/library/app/:appid", gameDetailsPatch);
            }
            catch { }
            try {
                closeInstallPopup();
            }
            catch { }
        },
    };
});

export { index as default };
//# sourceMappingURL=index.js.map
