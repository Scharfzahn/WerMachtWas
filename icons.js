/* WerMachtWas-Icons: eigenes Set (24×24, Linien 1,8 px, runde Enden, leicht getönte Flächen). Farbe = currentColor.
   UI = Oberfläche, LIST = Symbole für Listen/Server/Tierlists (gespeichert als „i:name“).
   Die Listen-Symbole stammen von Lucide (ISC-Lizenz, © Lucide Icons and Contributors)
   und Tabler Icons (MIT-Lizenz, © Paweł Kuna: bread, paw, ball, shoe) – siehe README und vendor/icons-LICENSE.txt. */
const WMW_T = ' fill="currentColor" fill-opacity=".16"';
const WMW_UI = {
  user: `<circle cx="12" cy="8" r="3.6" fill="currentColor" fill-opacity=".16"/><path d="M5 20c.6-3.6 3.4-5.6 7-5.6s6.4 2 7 5.6"/>`,
  users: `<circle cx="9" cy="8.5" r="3.2" fill="currentColor" fill-opacity=".16"/><path d="M3 19.5c.5-3.2 3-5 6-5s5.5 1.8 6 5"/><path d="M15.5 5.6a3.2 3.2 0 010 5.8"/><path d="M17.5 14.7c2 .5 3.2 2 3.5 4.8"/>`,
  crown: `<path d="M3.5 8l4.3 3.8L12 5l4.2 6.8L20.5 8l-1.7 10.5H5.2L3.5 8z" fill="currentColor" fill-opacity=".16"/><path d="M5.5 21h13"/>`,
  pin: `<path d="M9 3.5h6l-.9 5.2 2.9 3.3v1.5H7V12l2.9-3.3L9 3.5z" fill="currentColor" fill-opacity=".16"/><path d="M12 13.5V21"/>`,
  ban: `<circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".16"/><path d="M6 6l12 12"/>`,
  sparkle: `<path d="M11 3.5l1.7 4.8 4.8 1.7-4.8 1.7L11 16.5l-1.7-4.8L4.5 10l4.8-1.7L11 3.5z" fill="currentColor" fill-opacity=".16"/><path d="M18.5 15v5M16 17.5h5"/>`,
  edit: `<path d="M4 20l.9-4L16 4.9a2.1 2.1 0 013 3L7.9 19 4 20z" fill="currentColor" fill-opacity=".16"/><path d="M14.5 6.5l3 3"/>`,
  x: `<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>`,
  key: `<circle cx="8" cy="15" r="4" fill="currentColor" fill-opacity=".16"/><path d="M11 12l8-8M16 7l3 3M14 9l2 2"/>`,
  clock: `<circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".16"/><path d="M12 7v5.2l3.2 1.8"/>`,
  link: `<path d="M10 14a3.8 3.8 0 005.4 0l3-3a3.8 3.8 0 00-5.4-5.4l-1 1"/><path d="M14 10a3.8 3.8 0 00-5.4 0l-3 3a3.8 3.8 0 005.4 5.4l1-1"/>`,
  check: `<path d="M5 12.5l4.5 4.5L19 7.5"/>`,
  checkc: `<circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".16"/><path d="M8 12.3l2.8 2.8 5.4-5.6"/>`,
  save: `<path d="M5 4h11l3 3v13H5V4z" fill="currentColor" fill-opacity=".16"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>`,
  logout: `<path d="M10 4H5.5v16H10"/><path d="M14 8l4 4-4 4M18 12H9.5"/>`,
  lock: `<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.4" fill="currentColor" fill-opacity=".16"/><path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5"/>`,
  unlock: `<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.4" fill="currentColor" fill-opacity=".16"/><path d="M8.5 10.5V8a3.5 3.5 0 016.8-1.2"/>`,
  smile: `<circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".16"/><path d="M8.5 14c.8 1.4 2 2.1 3.5 2.1s2.7-.7 3.5-2.1M9 9.6v.6M15 9.6v.6"/>`,
  clipboard: `<rect x="5.5" y="5" width="13" height="16" rx="2.4" fill="currentColor" fill-opacity=".16"/><path d="M9 5V4h6v1M8.5 11h7M8.5 15h5"/>`,
  box: `<path d="M12 3.5l7.5 3.8v9.4L12 20.5l-7.5-3.8V7.3L12 3.5z" fill="currentColor" fill-opacity=".16"/><path d="M4.5 7.3L12 11l7.5-3.7M12 11v9.5"/>`,
  tag: `<path d="M3.5 12V4.5H11l9.5 9.5-7 7L3.5 12z" fill="currentColor" fill-opacity=".16"/><circle cx="7.8" cy="8.8" r="1.2"/>`,
  trash: `<path d="M7 7l.9 12.5h8.2L17 7z" fill="currentColor" fill-opacity=".16"/><path d="M5 7h14M10 7V4.5h4V7M10 11v5M14 11v5"/>`,
  gear: `<path d="M12 2.8l1.5 2 2.5-.5.9 2.4 2.4.9-.5 2.5 2 1.5-2 1.5.5 2.5-2.4.9-.9 2.4-2.5-.5-1.5 2-1.5-2-2.5.5-.9-2.4-2.4-.9.5-2.5-2-1.5 2-1.5-.5-2.5 2.4-.9.9-2.4 2.5.5 1.5-2z" fill="currentColor" fill-opacity=".16"/><circle cx="12" cy="12" r="2.8"/>`,
  wrench: `<path d="M14.7 6.3a4 4 0 00-5.4 5.1L3.5 17.2a2 2 0 003 3l5.8-5.8a4 4 0 005.1-5.4l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6z" fill="currentColor" fill-opacity=".16"/>`,
  doc: `<path d="M6.5 3.5H14l4.5 4.5v12.5h-12v-17z" fill="currentColor" fill-opacity=".16"/><path d="M14 3.5V8h4.5M9 13h6M9 16.5h4"/>`,
  shield: `<path d="M12 3.5l7.5 2.8v5.4c0 4.3-3.1 7.6-7.5 8.8-4.4-1.2-7.5-4.5-7.5-8.8V6.3L12 3.5z" fill="currentColor" fill-opacity=".16"/><path d="M8.8 12l2.2 2.2 4.2-4.2"/>`,
  plus: `<path d="M12 5v14M5 12h14"/>`,
  search: `<circle cx="10.5" cy="10.5" r="6" fill="currentColor" fill-opacity=".16"/><path d="M15 15l5 5"/>`,
  home: `<path d="M6 9.5V20h12V9.5" fill="currentColor" fill-opacity=".16"/><path d="M4 11l8-7 8 7M10 20v-5h4v5"/>`,
  eye: `<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z" fill="currentColor" fill-opacity=".16"/><circle cx="12" cy="12" r="2.8"/>`,
  eyeoff: `<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z" fill="currentColor" fill-opacity=".16"/><circle cx="12" cy="12" r="2.8"/><path d="M4 4l16 16"/>`,
  hourglass: `<path d="M8 3.5c0 4.5 4 5 4 8.5s-4 4-4 8.5h8c0-4.5-4-5-4-8.5s4-4 4-8.5H8z" fill="currentColor" fill-opacity=".16"/><path d="M7 3.5h10M7 20.5h10"/>`,
  alert: `<path d="M12 4l9 15.5H3L12 4z" fill="currentColor" fill-opacity=".16"/><path d="M12 10v4.5M12 17.2v.4"/>`,
  palette: `<path d="M12 3.5a8.5 8.5 0 100 17c1.4 0 2-1 1.4-2-.6-1 0-2.4 1.5-2.4H17a3.6 3.6 0 003.5-3.6c0-4.8-4-9-8.5-9z" fill="currentColor" fill-opacity=".16"/><circle cx="7.8" cy="11.5" r="1"/><circle cx="10.2" cy="7.6" r="1"/><circle cx="14.8" cy="7.6" r="1"/>`,
  list: `<path d="M9.5 7h10M9.5 12h10M9.5 17h10"/><circle cx="5" cy="7" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="5" cy="17" r="1"/>`,
  inbox: `<path d="M3.5 13l2.7-7.5h11.6l2.7 7.5v5.5h-17V13z" fill="currentColor" fill-opacity=".16"/><path d="M3.5 13h5l1 2.5h5l1-2.5h5"/>`,
  undo: `<path d="M8 4.5L4.5 8 8 11.5"/><path d="M4.5 8H14a5.5 5.5 0 010 11H9"/>`,
  help: `<circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".16"/><path d="M9.6 9.6a2.5 2.5 0 114.2 1.8c-.9.8-1.8 1.2-1.8 2.6M12 16.8v.3"/>`,
  sort: `<path d="M4 7h9M4 12h6M4 17h3"/><path d="M17 5.5v13M14 15.5l3 3 3-3"/>`,
  copy: `<rect x="9" y="9" width="11" height="11" rx="2.2" fill="currentColor" fill-opacity=".16"/><path d="M5.5 15V6.5a2 2 0 012-2H15"/>`,
  circle: `<circle cx="12" cy="12" r="6.5"/>`,
  upload: `<path d="M12 16V5M7.5 9.5L12 5l4.5 4.5M5 19.5h14"/>`,
  calendar: `<rect x="4" y="5.5" width="16" height="14.5" rx="2.2" fill="currentColor" fill-opacity=".16"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>`,
};
const WMW_LIST = {
  pushpin: `<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>`,
  bookmark: `<path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"/>`,
  calendar2: `<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M8 13h.01"/><path d="M12 13h.01"/><path d="M16 13h.01"/><path d="M8 17h.01"/><path d="M12 17h.01"/><path d="M16 17h.01"/>`,
  palette2: `<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>`,
  clipboard2: `<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>`,
  croissant: `<path d="M10.2 18H4.774a1.5 1.5 0 0 1-1.352-.97 11 11 0 0 1 .132-6.487"/><path d="M18 10.2V4.774a1.5 1.5 0 0 0-.97-1.352 11 11 0 0 0-6.486.132"/><path d="M18 5a4 3 0 0 1 4 3 2 2 0 0 1-2 2 10 10 0 0 0-5.139 1.42"/><path d="M5 18a3 4 0 0 0 3 4 2 2 0 0 0 2-2 10 10 0 0 1 1.42-5.14"/><path d="M8.709 2.554a10 10 0 0 0-6.155 6.155 1.5 1.5 0 0 0 .676 1.626l9.807 5.42a2 2 0 0 0 2.718-2.718l-5.42-9.807a1.5 1.5 0 0 0-1.626-.676"/>`,
  bread: `<path d="M18 4a3 3 0 0 1 2 5.235v8.765a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-8.764a3 3 0 0 1 1.824 -5.231h12.176v-.005"/>`,
  cheese: `<path d="M14 11a3 3 0 0 1-6 0 5 5 0 0 1 6 0"/><path d="M14.292 2.436a1.55 1.55 0 0 1 1.463-.088l.278.13A10.33 10.33 0 0 1 22 11v8a2 2 0 0 1-2 2h-1.75a.28.28 0 0 1-.265-.25 2 2 0 0 0-3.97 0 .28.28 0 0 1-.265.25H4a2 2 0 0 1-2-2v-.75a.28.28 0 0 1 .25-.265 2 2 0 0 0-.046-3.975.21.21 0 0 1-.204-.214v-2.678a2 2 0 0 1 .952-1.703l6.062-3.732a.3.3 0 0 1 .27-.002A2.5 2.5 0 0 0 13 3.5l-.002-.104a.3.3 0 0 1 .122-.24z"/><path d="M22 11h-8"/><path d="M8 11H2"/>`,
  apple: `<path d="M12 6.528V3a1 1 0 0 1 1-1"/><path d="M18.237 21A15 15 0 0 0 22 11a6 6 0 0 0-10-4.472A6 6 0 0 0 2 11a15.1 15.1 0 0 0 3.763 10 3 3 0 0 0 3.648.648 5.5 5.5 0 0 1 5.178 0A3 3 0 0 0 18.237 21"/>`,
  pizza: `<path d="m12 14-1 1"/><path d="m13.75 18.25-1.25 1.42"/><path d="M17.775 5.654a15.68 15.68 0 0 0-12.121 12.12"/><path d="M18.8 9.3a1 1 0 0 0 2.1 7.7"/><path d="M21.964 20.732a1 1 0 0 1-1.232 1.232l-18-5a1 1 0 0 1-.695-1.232A19.68 19.68 0 0 1 15.732 2.037a1 1 0 0 1 1.232.695z"/>`,
  burger: `<path d="M12 16H4a2 2 0 1 1 0-4h16a2 2 0 1 1 0 4h-4.25"/><path d="M5 12a2 2 0 0 1-2-2 9 7 0 0 1 18 0 2 2 0 0 1-2 2"/><path d="M5 16a2 2 0 0 0-2 2 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 2 2 0 0 0-2-2"/><path d="m6.67 12 6.13 4.6a2 2 0 0 0 2.8-.4l3.15-4.2"/>`,
  cake: `<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3"/><path d="M12 8v3"/><path d="M17 8v3"/><path d="M7 4h.01"/><path d="M12 4h.01"/><path d="M17 4h.01"/>`,
  cookie: `<path d="M11 17h.01"/><path d="M11.496 2c.324-.016.558.292.529.615a4 4 0 0 0 4.235 4.368.713.713 0 0 1 .758.757 4 4 0 0 0 4.366 4.237c.323-.03.63.204.614.527a10 10 0 0 1-2.915 6.566A1 1 0 1 1 4.93 4.918 10 10 0 0 1 11.496 2"/><path d="M12 12h.01"/><path d="M16 16h.01"/><path d="M16 3h.01"/><path d="M21 4h.01"/><path d="M21 8h.01"/><path d="M7 14h.01"/><path d="M9 8h.01"/>`,
  cup: `<path d="m6 8 1.75 12.28a2 2 0 0 0 2 1.72h4.54a2 2 0 0 0 2-1.72L18 8"/><path d="M5 8h14"/><path d="M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0"/><path d="m12 8 1-6h2"/>`,
  icecream: `<path d="m7 11 4.08 10.35a1 1 0 0 0 1.84 0L17 11"/><path d="M17 7A5 5 0 0 0 7 7"/><path d="M17 7a2 2 0 0 1 0 4H7a2 2 0 0 1 0-4"/>`,
  chocolate: `<path d="M10 7v10.9"/><path d="M14 6.1V17"/><path d="M16 7V3a1 1 0 0 1 1.707-.707 2.5 2.5 0 0 0 2.152.717 1 1 0 0 1 1.131 1.131 2.5 2.5 0 0 0 .717 2.152A1 1 0 0 1 21 8h-4"/><path d="M16.536 7.465a5 5 0 0 0-7.072 0l-2 2a5 5 0 0 0 0 7.07 5 5 0 0 0 7.072 0l2-2a5 5 0 0 0 0-7.07"/><path d="M8 17v4a1 1 0 0 1-1.707.707 2.5 2.5 0 0 0-2.152-.717 1 1 0 0 1-1.131-1.131 2.5 2.5 0 0 0-.717-2.152A1 1 0 0 1 3 16h4"/>`,
  donut: `<path d="M20.5 10a2.5 2.5 0 0 1-2.4-3H18a2.95 2.95 0 0 1-2.6-4.4 10 10 0 1 0 6.3 7.1c-.3.2-.8.3-1.2.3"/><circle cx="12" cy="12" r="3"/>`,
  party: `<path d="M10 2.015a3 3 0 0 1 .836 3.216"/><path d="M14.53 8.849c0-.798.37-1.596 1.755-1.596 1.126 0 1.855-.515 1.855-1.684C18.153 2.948 20.6 2 22 2"/><path d="M15 2h.01"/><path d="M21 16h.01"/><path d="M22 11.764a3 3 0 0 0-4.246.247"/><path d="M22 7h.01"/><path d="M3.828 15.828 8.13 20.13"/><path d="m5.46 11.462 7.001 7"/><path d="M6 3h.01"/><path d="M6.591 8.465a1 1 0 0 1 1.585-.249l7.595 7.454a1 1 0 0 1-.341 1.646l-12.134 4.68A1 1 0 0 1 2 20.713L6.54 8.579z"/>`,
  balloon: `<path d="M12 16v1a2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v1"/><path d="M12 6a2 2 0 0 1 2 2"/><path d="M18 8c0 4-3.5 8-6 8s-6-4-6-8a6 6 0 0 1 12 0"/>`,
  gift: `<path d="M12 7v14"/><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"/><rect x="3" y="7" width="18" height="4" rx="1"/>`,
  tree: `<path d="m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7z"/><path d="M12 22v-3"/>`,
  bus: `<path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2s-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>`,
  tent: `<path d="M3.5 21 14 3"/><path d="M20.5 21 10 3"/><path d="M15.5 21 12 15l-3.5 6"/><path d="M2 21h20"/>`,
  plane: `<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2"/>`,
  globe: `<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>`,
  ball: `<path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"/><path d="M12 7l4.76 3.45l-1.76 5.55h-6l-1.76 -5.55l4.76 -3.45"/><path d="M12 7v-4m3 13l2.5 3m-.74 -8.55l3.74 -1.45m-11.44 7.05l-2.56 2.95m.74 -8.55l-3.74 -1.45"/>`,
  gamepad: `<line x1="6" x2="10" y1="11" y2="11"/><line x1="8" x2="8" y1="9" y2="13"/><line x1="15" x2="15.01" y1="12" y2="12"/><line x1="18" x2="18.01" y1="10" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59l-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5"/>`,
  film: `<path d="m12.296 3.464 3.02 3.956"/><path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="m6.18 5.276 3.1 3.899"/>`,
  book: `<path d="M12 5v16"/><path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"/>`,
  music: `<path d="M21 16V3a1 1 0 0 0-1.28-.96l-10 2.917a1 1 0 0 0-.72.96V19"/><circle cx="18" cy="16" r="3"/><circle cx="6" cy="19" r="3"/>`,
  megaphone: `<path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14"/><path d="M8 6v8"/>`,
  star: `<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z"/>`,
  rocket: `<path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09"/><path d="M9 12a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.4 22.4 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 .05 5 .05"/>`,
  school: `<path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M18 4.933V21"/><path d="m4 6 7.106-3.79a2 2 0 0 1 1.788 0L20 6"/><path d="m6 11-3.52 2.147a1 1 0 0 0-.48.854V19a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a1 1 0 0 0-.48-.853L18 11"/><path d="M6 4.933V21"/><circle cx="12" cy="9" r="2"/>`,
  paw: `<path d="M14.7 13.5c-1.1 -2 -1.441 -2.5 -2.7 -2.5c-1.259 0 -1.736 .755 -2.836 2.747c-.942 1.703 -2.846 1.845 -3.321 3.291c-.097 .265 -.145 .677 -.143 .962c0 1.176 .787 2 1.8 2c1.259 0 3 -1 4.5 -1s3.241 1 4.5 1c1.013 0 1.8 -.823 1.8 -2c0 -.285 -.049 -.697 -.146 -.962c-.475 -1.451 -2.512 -1.835 -3.454 -3.538"/><path d="M20.188 8.082a1.039 1.039 0 0 0 -.406 -.082h-.015c-.735 .012 -1.56 .75 -1.993 1.866c-.519 1.335 -.28 2.7 .538 3.052c.129 .055 .267 .082 .406 .082c.739 0 1.575 -.742 2.011 -1.866c.516 -1.335 .273 -2.7 -.54 -3.052l-.001 0"/><path d="M9.474 9c.055 0 .109 0 .163 -.011c.944 -.128 1.533 -1.346 1.32 -2.722c-.203 -1.297 -1.047 -2.267 -1.932 -2.267c-.055 0 -.109 0 -.163 .011c-.944 .128 -1.533 1.346 -1.32 2.722c.204 1.293 1.048 2.267 1.933 2.267"/><path d="M16.456 6.733c.214 -1.376 -.375 -2.594 -1.32 -2.722a1.164 1.164 0 0 0 -.162 -.011c-.885 0 -1.728 .97 -1.93 2.267c-.214 1.376 .375 2.594 1.32 2.722c.054 .007 .108 .011 .162 .011c.885 0 1.73 -.974 1.93 -2.267"/><path d="M5.69 12.918c.816 -.352 1.054 -1.719 .536 -3.052c-.436 -1.124 -1.271 -1.866 -2.009 -1.866c-.14 0 -.277 .027 -.407 .082c-.816 .352 -1.054 1.719 -.536 3.052c.436 1.124 1.271 1.866 2.009 1.866c.14 0 .277 -.027 .407 -.082"/>`,
  rainbow: `<path d="M22 17a10 10 0 0 0-20 0"/><path d="M6 17a6 6 0 0 1 12 0"/><path d="M10 17a2 2 0 0 1 4 0"/>`,
  flame: `<path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"/>`,
  bolt: `<path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z"/>`,
  flower: `<circle cx="12" cy="12" r="3"/><path d="M12 16.5A4.5 4.5 0 1 1 7.5 12 4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 1 1 4.5 4.5 4.5 4.5 0 1 1-4.5 4.5"/><path d="M12 7.5V9"/><path d="M7.5 12H9"/><path d="M16.5 12H15"/><path d="M12 16.5V15"/><path d="m8 8 1.88 1.88"/><path d="M14.12 9.88 16 8"/><path d="m8 16 1.88-1.88"/><path d="M14.12 14.12 16 16"/>`,
  clover: `<path d="M16.17 7.83 2 22"/><path d="M4.02 12a2.827 2.827 0 1 1 3.81-4.17A2.827 2.827 0 1 1 12 4.02a2.827 2.827 0 1 1 4.17 3.81A2.827 2.827 0 1 1 19.98 12a2.827 2.827 0 1 1-3.81 4.17A2.827 2.827 0 1 1 12 19.98a2.827 2.827 0 1 1-4.17-3.81A1 1 0 1 1 4 12"/><path d="m7.83 7.83 8.34 8.34"/>`,
  flask: `<path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"/><path d="M6.453 15h11.094"/><path d="M8.5 2h7"/>`,
  gem: `<path d="M10.5 3 8 9l4 13 4-13-2.5-6"/><path d="M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z"/><path d="M2 9h20"/>`,
  heart: `<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>`,
  trophy: `<path d="M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2"/><path d="M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2"/><path d="M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3"/><path d="M4 22h16"/><path d="M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"/><path d="M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3"/>`,
  shoe: `<path d="M4 6h5.426a1 1 0 0 1 .863 .496l1.064 1.823a3 3 0 0 0 1.896 1.407l4.677 1.114a4 4 0 0 1 3.074 3.89v2.27a1 1 0 0 1 -1 1h-16a1 1 0 0 1 -1 -1v-10a1 1 0 0 1 1 -1"/><path d="M14 13l1 -2"/><path d="M8 18v-1a4 4 0 0 0 -4 -4h-1"/><path d="M10 12l1.5 -3"/>`,
  phone: `<rect x="6" y="2" width="12" height="20" rx="2" ry="2"/><path d="M12 18h.01"/>`,
};

const WMW_ALL = Object.assign({}, WMW_UI, WMW_LIST);

/* Auswahl in den Symbol-Pickern (gespeichert als „i:name“) */
const WMW_PICK = {
  list: ['pushpin','megaphone','bookmark','calendar2','croissant','bread','cheese','apple','pizza','burger','cake','cookie','cup','party','balloon','gift','tree','flower','bus','tent','ball','film','book','palette2','music','clipboard2'],
  server: ['croissant','school','star','rocket','paw','rainbow','flame','bolt','flower','clover','pizza','donut','ball','gamepad','palette2','music','book','flask','globe','party','gem','heart'],
  rank: ['star','trophy','film','music','pizza','chocolate','book','gamepad','ball','paw','plane','shoe','phone','icecream','palette2','heart'],
};

/* Emoji → Icon: für alte Daten und für Emojis in der Oberfläche */
const WMW_EMO = {
  '👑':'crown','👤':'user','👥':'users','🚪':'logout','⚙':'gear','🛡':'shield','🔍':'search','✕':'x','🚫':'ban','📭':'inbox','🏠':'home',
  '🔒':'lock','🔓':'unlock','🏆':'trophy','🛠':'wrench','🎨':'palette','🤷':'help','🔑':'key','✨':'sparkle','📝':'list','📌':'pin',
  '🕗':'clock','🕒':'clock','⏰':'clock','🕘':'clock','📄':'doc','📜':'doc','✏':'edit','👋':'smile','🌈':'rainbow','⭐':'star','📦':'box',
  '🏷':'tag','⚠':'alert','➕':'plus','👁':'eye','🙈':'eyeoff','🔗':'link','📅':'calendar','🎉':'party','🙌':'party','✅':'checkc',
  '💾':'save','🗑':'trash','♻':'undo','🔤':'sort','📋':'clipboard','⏳':'hourglass','⚪':'circle','⏸':'circle','📢':'megaphone',
  '🥐':'croissant','🥨':'bread','🍞':'bread','🧀':'cheese','🍓':'apple','🍎':'apple','🍕':'pizza','🌭':'burger','🍰':'cake','🎂':'cake',
  '🍪':'cookie','🥤':'cup','🎈':'balloon','🎁':'gift','🎄':'tree','🐣':'flower','🌻':'flower','🚌':'bus','🏕':'tent','⚽':'ball','🏀':'ball',
  '🎬':'film','📚':'book','🎵':'music','🏫':'school','🚀':'rocket','🦊':'paw','🐼':'paw','🦁':'paw','🐸':'paw','🐙':'paw','🦄':'paw','🐝':'paw',
  '🐶':'paw','🔥':'flame','⚡':'bolt','🍀':'clover','🍩':'donut','🎮':'gamepad','🧪':'flask','🌍':'globe','💎':'gem','🍫':'chocolate',
  '✈':'plane','👟':'shoe','📱':'phone','🍦':'icecream','❤':'heart',
};

/* ---- Rendering ---- */
function wmwSvgBody(name) { return WMW_ALL[name] || WMW_ALL.clipboard; }
function ic(name, cls) { return '<svg class="ico' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#i-' + (WMW_ALL[name] ? name : 'clipboard') + '"/></svg>'; }
// Eigenständiges SVG (für das PDF): Farbe fest, Linienstärke fest
function wmwSvgFile(name, color, sw) {
  const body = wmwSvgBody(name).replace(/currentColor/g, color);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96" fill="none" stroke="' + color
    + '" stroke-width="' + (sw || 1.8) + '" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
}
const WMW_LA = { pin: 'pushpin', calendar: 'calendar2', palette: 'palette2', clipboard: 'clipboard2', link: 'bookmark' }; // Listen-Symbole: Bibliotheks-Variante
function wmwNorm(v) { // gespeicherter Wert → Icon-Name oder null
  if (!v) return null;
  const n = v.startsWith('i:') ? (WMW_ALL[v.slice(2)] ? v.slice(2) : null) : (WMW_EMO[v.replace(/\uFE0F/g, '')] || null);
  return n ? (WMW_LA[n] || n) : null;
}
function wmwKey(v) { const n = wmwNorm(v); return n ? 'i:' + n : v; }
function licon(v, fallback, cls) {
  const n = wmwNorm(v);
  if (n) return ic(n, cls);
  if (v) return '<span class="ico-txt">' + String(v).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])) + '</span>';
  return ic(fallback || 'clipboard', cls);
}
(function () {
  const sprite = '<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">'
    + Object.keys(WMW_ALL).map((n) => '<symbol id="i-' + n + '" viewBox="0 0 24 24">' + WMW_ALL[n] + '</symbol>').join('') + '</svg>';
  const put = () => { if (!document.getElementById('wmw-sprite')) { const d = document.createElement('div'); d.id = 'wmw-sprite'; d.innerHTML = sprite; document.body.prepend(d); } };
  if (document.body) put(); else document.addEventListener('DOMContentLoaded', put);

  // Emojis in der Oberfläche automatisch durch Icons ersetzen (Nutzer-Texte sind per esc() markiert und bleiben unberührt)
  const keys = Object.keys(WMW_EMO).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const RX = new RegExp('(' + keys.join('|') + ')\\uFE0F?(?!\\u2060)', 'g');
  const SKIP = 'SCRIPT,STYLE,OPTION,TEXTAREA,INPUT,SELECT,TITLE,svg';
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) return fix(root);
    if (root.nodeType !== 1 || root.matches(SKIP) || root.closest('option,textarea,[data-noicon]')) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentNode.closest && n.parentNode.closest(SKIP + ',[data-noicon]')) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const nodes = []; let n; while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(fix);
  }
  function fix(t) {
    const s = t.nodeValue; if (!s || s.length > 4000) return;
    RX.lastIndex = 0; if (!RX.test(s)) return; RX.lastIndex = 0;
    const p = t.parentNode; if (!p || (p.closest && p.closest(SKIP + ',[data-noicon]'))) return;
    const frag = document.createDocumentFragment(); let last = 0, m;
    while ((m = RX.exec(s))) {
      if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
      const tpl = document.createElement('template'); tpl.innerHTML = ic(WMW_EMO[m[1]]); frag.appendChild(tpl.content.firstChild);
      last = m.index + m[0].length;
    }
    if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
    p.replaceChild(frag, t);
  }
  let queued = new Set(), timer = 0;
  const mo = new MutationObserver((recs) => {
    for (const r of recs) { if (r.type === 'characterData') queued.add(r.target); else r.addedNodes.forEach((n) => queued.add(n)); }
    if (!timer) timer = 1, queueMicrotask(flush);
  });
  function flush() { timer = 0; const q = queued; queued = new Set(); mo.disconnect(); q.forEach((n) => { if (n.isConnected) walk(n); }); mo.observe(document.documentElement, OPT); }
  const OPT = { childList: true, subtree: true, characterData: true };
  const start = () => { walk(document.body); mo.observe(document.documentElement, OPT); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
