/* WerMachtWas-Icons: eigenes Set (24×24, Linien 1,8 px, runde Enden, leicht getönte Flächen). Farbe = currentColor.
   UI = Oberfläche, LIST = Symbole für Listen/Server/Tierlists (gespeichert als „i:name“).
   Einige Symbole stammen aus Lucide (ISC-Lizenz, © Lucide Icons and Contributors: croissant, donut, cheese, gamepad-2)
   und Tabler Icons (MIT-Lizenz, © Paweł Kuna: bread, paw) – siehe README und vendor/icons-LICENSE.txt. */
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
  croissant: `<path d="M10.2 18H4.774a1.5 1.5 0 0 1-1.352-.97 11 11 0 0 1 .132-6.487"/><path d="M18 10.2V4.774a1.5 1.5 0 0 0-.97-1.352 11 11 0 0 0-6.486.132"/><path d="M18 5a4 3 0 0 1 4 3 2 2 0 0 1-2 2 10 10 0 0 0-5.139 1.42"/><path d="M5 18a3 4 0 0 0 3 4 2 2 0 0 0 2-2 10 10 0 0 1 1.42-5.14"/><path d="M8.709 2.554a10 10 0 0 0-6.155 6.155 1.5 1.5 0 0 0 .676 1.626l9.807 5.42a2 2 0 0 0 2.718-2.718l-5.42-9.807a1.5 1.5 0 0 0-1.626-.676"/>`,
  bread: `<path fill="currentColor" fill-opacity=".16" d="M18 4a3 3 0 0 1 2 5.235v8.765a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-8.764a3 3 0 0 1 1.824 -5.231h12.176v-.005"/><path d="M9 13.5v3M12.5 13.5v3M16 13.5v3"/>`,
  cheese: `<path d="M14 11a3 3 0 0 1-6 0 5 5 0 0 1 6 0"/><path fill="currentColor" fill-opacity=".16" d="M14.292 2.436a1.55 1.55 0 0 1 1.463-.088l.278.13A10.33 10.33 0 0 1 22 11v8a2 2 0 0 1-2 2h-1.75a.28.28 0 0 1-.265-.25 2 2 0 0 0-3.97 0 .28.28 0 0 1-.265.25H4a2 2 0 0 1-2-2v-.75a.28.28 0 0 1 .25-.265 2 2 0 0 0-.046-3.975.21.21 0 0 1-.204-.214v-2.678a2 2 0 0 1 .952-1.703l6.062-3.732a.3.3 0 0 1 .27-.002A2.5 2.5 0 0 0 13 3.5l-.002-.104a.3.3 0 0 1 .122-.24z"/><path d="M22 11h-8"/><path d="M8 11H2"/>`,
  apple: `<path d="M12 8.2c-1.6-1.2-5.5-1-5.5 3.3 0 3.6 2.4 8 5.5 8s5.5-4.4 5.5-8c0-4.3-3.9-4.5-5.5-3.3z" fill="currentColor" fill-opacity=".16"/><path d="M12 8.2c0-1.8.7-3.2 2.2-4"/>`,
  pizza: `<path d="M3.5 6.5C9 3.5 15 3.5 20.5 6.5L12 21 3.5 6.5z" fill="currentColor" fill-opacity=".16"/><circle cx="9.5" cy="9" r="1.1"/><circle cx="14.5" cy="9.6" r="1.1"/><circle cx="12" cy="14" r="1.1"/>`,
  burger: `<path d="M4.5 11a7.5 6 0 0115 0H4.5z" fill="currentColor" fill-opacity=".16"/><path d="M4 14h16"/><path d="M5.5 17h13c0 2-1.5 3-3 3h-7c-1.5 0-3-1-3-3z" fill="currentColor" fill-opacity=".16"/>`,
  cake: `<path d="M4.5 12h15v8h-15z" fill="currentColor" fill-opacity=".16"/><path d="M4.5 15.5c2 1.5 3 1.5 4.5 0s3-1.5 4.5 0 3 1.5 4.5 0"/><path d="M12 12V9M12 5.2c.9.9.9 2 0 2.6-.9-.6-.9-1.7 0-2.6z"/>`,
  cookie: `<circle cx="12" cy="12" r="8.2" fill="currentColor" fill-opacity=".16"/><circle cx="9" cy="10" r=".9"/><circle cx="14.5" cy="9" r=".9"/><circle cx="10" cy="15" r=".9"/><circle cx="15" cy="14.5" r=".9"/>`,
  cup: `<path d="M6 8.5h12l-1.4 11.5H7.4L6 8.5z" fill="currentColor" fill-opacity=".16"/><path d="M5 8.5h14M13.5 8.5L15 3.5l2 .5"/>`,
  icecream: `<path d="M7.5 11.5a4.5 4.5 0 119 0h-9z" fill="currentColor" fill-opacity=".16"/><path d="M7.5 11.5L12 21l4.5-9.5"/>`,
  chocolate: `<rect x="4.5" y="6" width="15" height="12" rx="2" fill="currentColor" fill-opacity=".16"/><path d="M4.5 10h15M4.5 14h15M9.5 6v12M14.5 6v12"/>`,
  donut: `<path d="M20.5 10a2.5 2.5 0 0 1-2.4-3H18a2.95 2.95 0 0 1-2.6-4.4 10 10 0 1 0 6.3 7.1c-.3.2-.8.3-1.2.3"/><circle cx="12" cy="12" r="3"/>`,
  party: `<path d="M4.5 19.5l3.8-11 6.6 6.6-10.4 4.4z" fill="currentColor" fill-opacity=".16"/><path d="M11.5 10.5c1.5-1.8 1.6-3.6.6-5M14.8 12.2c1.8-1.4 3.6-1.2 4.8-.2"/><circle cx="16" cy="6" r=".7"/><circle cx="19" cy="8.5" r=".7"/><circle cx="18.5" cy="4.5" r=".7"/>`,
  balloon: `<path d="M12 3.5c3.6 0 5.5 2.8 5.5 5.8 0 3.5-2.4 5.7-5.5 5.7s-5.5-2.2-5.5-5.7c0-3 1.9-5.8 5.5-5.8z" fill="currentColor" fill-opacity=".16"/><path d="M12 15l-.8 1.6h1.6L12 15zM12 16.6c-1 1.5 1 2.5 0 4"/>`,
  gift: `<rect x="4" y="9.5" width="16" height="10.5" rx="1.5" fill="currentColor" fill-opacity=".16"/><path d="M3.5 9.5h17V7h-17zM12 7v13M12 7c-1-3.2-4.5-3.4-4.5-1.3S10 7 12 7zM12 7c1-3.2 4.5-3.4 4.5-1.3S14 7 12 7z"/>`,
  tree: `<path d="M12 3.5l5 6h-3l4 5.5H6l4-5.5H7l5-6z" fill="currentColor" fill-opacity=".16"/><path d="M12 15v5"/>`,
  bus: `<rect x="4" y="4.5" width="16" height="13" rx="2.8" fill="currentColor" fill-opacity=".16"/><path d="M4 11h16M8 17.5V20M16 17.5V20"/><circle cx="8" cy="14.2" r=".8"/><circle cx="16" cy="14.2" r=".8"/>`,
  tent: `<path d="M3 19.5l9-15 9 15H3z" fill="currentColor" fill-opacity=".16"/><path d="M12 4.5v15M9.5 19.5L12 14l2.5 5.5"/>`,
  plane: `<path d="M21 4L3.5 11l6 2.2L12 20l2.4-5.6L21 4z" fill="currentColor" fill-opacity=".16"/><path d="M9.5 13.2L21 4"/>`,
  globe: `<circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".16"/><path d="M3.5 12h17M12 3.5c-3 3-3 14 0 17M12 3.5c3 3 3 14 0 17"/>`,
  ball: `<circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".16"/><path d="M12 8l3.5 2.5-1.3 4h-4.4l-1.3-4L12 8zM12 8V3.7M15.5 10.5l4-1.2M14.2 14.5l2.4 3.3M9.8 14.5l-2.4 3.3M8.5 10.5l-4-1.2"/>`,
  gamepad: `<path fill="currentColor" fill-opacity=".16" d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59l-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5"/><path d="M6 11h4M8 9v4M15 12h.01M18 10h.01"/>`,
  film: `<rect x="4" y="5" width="16" height="14" rx="2" fill="currentColor" fill-opacity=".16"/><path d="M8 5v14M16 5v14M4 9.5h4M4 14.5h4M16 9.5h4M16 14.5h4"/>`,
  book: `<path d="M4.5 5.5c2.7-1 5.3-1 7.5 1v13c-2.2-2-4.8-2-7.5-1v-13zM19.5 5.5c-2.7-1-5.3-1-7.5 1v13c2.2-2 4.8-2 7.5-1v-13z" fill="currentColor" fill-opacity=".16"/>`,
  music: `<path d="M9 17.5V6l10-2v11.5"/><circle cx="6.5" cy="17.5" r="2.5" fill="currentColor" fill-opacity=".16"/><circle cx="16.5" cy="15.5" r="2.5" fill="currentColor" fill-opacity=".16"/>`,
  megaphone: `<path d="M4 10v4h3l8 4.5V5.5L7 10H4z" fill="currentColor" fill-opacity=".16"/><path d="M18.5 9.5a3.5 3.5 0 010 5M7 14l1.2 5h2.3L9.7 15"/>`,
  star: `<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9-4.3-4.1 5.9-.8L12 3.5z" fill="currentColor" fill-opacity=".16"/>`,
  rocket: `<path d="M12 3c3.5 2.2 5 6 4.5 10.5h-9C7 9 8.5 5.2 12 3z" fill="currentColor" fill-opacity=".16"/><circle cx="12" cy="9.5" r="1.6"/><path d="M7.5 13.5L5 17l3 .5M16.5 13.5L19 17l-3 .5M10 16.5c.5 2 .8 3 2 4.5 1.2-1.5 1.5-2.5 2-4.5"/>`,
  school: `<path d="M3 10l9-5.5 9 5.5v1H3v-1z" fill="currentColor" fill-opacity=".16"/><path d="M5.5 11v7.5M10 11v7.5M14 11v7.5M18.5 11v7.5M3.5 20h17"/>`,
  paw: `<path fill="currentColor" fill-opacity=".16" d="M14.7 13.5c-1.1 -2 -1.441 -2.5 -2.7 -2.5c-1.259 0 -1.736 .755 -2.836 2.747c-.942 1.703 -2.846 1.845 -3.321 3.291c-.097 .265 -.145 .677 -.143 .962c0 1.176 .787 2 1.8 2c1.259 0 3 -1 4.5 -1s3.241 1 4.5 1c1.013 0 1.8 -.823 1.8 -2c0 -.285 -.049 -.697 -.146 -.962c-.475 -1.451 -2.512 -1.835 -3.454 -3.538"/><path fill="currentColor" fill-opacity=".16" d="M20.188 8.082a1.039 1.039 0 0 0 -.406 -.082h-.015c-.735 .012 -1.56 .75 -1.993 1.866c-.519 1.335 -.28 2.7 .538 3.052c.129 .055 .267 .082 .406 .082c.739 0 1.575 -.742 2.011 -1.866c.516 -1.335 .273 -2.7 -.54 -3.052l-.001 0"/><path fill="currentColor" fill-opacity=".16" d="M9.474 9c.055 0 .109 0 .163 -.011c.944 -.128 1.533 -1.346 1.32 -2.722c-.203 -1.297 -1.047 -2.267 -1.932 -2.267c-.055 0 -.109 0 -.163 .011c-.944 .128 -1.533 1.346 -1.32 2.722c.204 1.293 1.048 2.267 1.933 2.267"/><path fill="currentColor" fill-opacity=".16" d="M16.456 6.733c.214 -1.376 -.375 -2.594 -1.32 -2.722a1.164 1.164 0 0 0 -.162 -.011c-.885 0 -1.728 .97 -1.93 2.267c-.214 1.376 .375 2.594 1.32 2.722c.054 .007 .108 .011 .162 .011c.885 0 1.73 -.974 1.93 -2.267"/><path fill="currentColor" fill-opacity=".16" d="M5.69 12.918c.816 -.352 1.054 -1.719 .536 -3.052c-.436 -1.124 -1.271 -1.866 -2.009 -1.866c-.14 0 -.277 .027 -.407 .082c-.816 .352 -1.054 1.719 -.536 3.052c.436 1.124 1.271 1.866 2.009 1.866c.14 0 .277 -.027 .407 -.082"/>`,
  rainbow: `<path d="M3.5 18.5a8.5 8.5 0 0117 0M7 18.5a5 5 0 0110 0M10 18.5a2 2 0 014 0"/>`,
  flame: `<path d="M12 3.5c.8 3 4.8 5 4.8 10a4.8 4.8 0 01-9.6 0c0-2 1-3.2 2-4.2.2 1.4.8 2 1.5 2.2C10.5 8.8 10.8 6 12 3.5z" fill="currentColor" fill-opacity=".16"/>`,
  bolt: `<path d="M13 3L5.5 13.5H11L10 21l8-11h-5.5L13 3z" fill="currentColor" fill-opacity=".16"/>`,
  flower: `<circle cx="12" cy="12" r="2.2" fill="currentColor" fill-opacity=".16"/><path d="M12 9.8c-1.8-3-.8-5.8 0-6.3.8.5 1.8 3.3 0 6.3zM12 14.2c1.8 3 .8 5.8 0 6.3-.8-.5-1.8-3.3 0-6.3zM9.8 12c-3 1.8-5.8.8-6.3 0 .5-.8 3.3-1.8 6.3 0zM14.2 12c3-1.8 5.8-.8 6.3 0-.5.8-3.3 1.8-6.3 0z" fill="currentColor" fill-opacity=".16"/>`,
  clover: `<circle cx="9" cy="9" r="3.2" fill="currentColor" fill-opacity=".16"/><circle cx="15" cy="9" r="3.2" fill="currentColor" fill-opacity=".16"/><circle cx="9" cy="15" r="3.2" fill="currentColor" fill-opacity=".16"/><circle cx="15" cy="15" r="3.2" fill="currentColor" fill-opacity=".16"/><path d="M12 12l5 7"/>`,
  flask: `<path d="M10.5 3.5v5.5L5 18.5a1.8 1.8 0 001.6 2.5h10.8a1.8 1.8 0 001.6-2.5L13.5 9V3.5" fill="currentColor" fill-opacity=".16"/><path d="M9.5 3.5h5M8 14h8"/>`,
  gem: `<path d="M6.5 4.5h11l4 5L12 20.5 2.5 9.5l4-5z" fill="currentColor" fill-opacity=".16"/><path d="M2.5 9.5h19M9.5 4.5L8 9.5l4 11 4-11-1.5-5"/>`,
  heart: `<path d="M12 20s-7.5-4.5-7.5-10A4.2 4.2 0 0112 7.5 4.2 4.2 0 0119.5 10C19.5 15.5 12 20 12 20z" fill="currentColor" fill-opacity=".16"/>`,
  trophy: `<path d="M7.5 4h9v5a4.5 4.5 0 01-9 0V4z" fill="currentColor" fill-opacity=".16"/><path d="M7.5 6h-3v1.5a3 3 0 003 3M16.5 6h3v1.5a3 3 0 01-3 3M12 13.5V17M8.5 20.5h7M10 17h4"/>`,
  shoe: `<path d="M3 16.5V11l4 1.5 2-2.5 3 2.5h4c3 0 5 1.5 5 4v1.5H3z" fill="currentColor" fill-opacity=".16"/><path d="M3 18h18"/>`,
  phone: `<rect x="7" y="3" width="10" height="18" rx="2.4" fill="currentColor" fill-opacity=".16"/><path d="M11 18h2"/>`,
};

const WMW_ALL = Object.assign({}, WMW_UI, WMW_LIST);

/* Auswahl in den Symbol-Pickern (gespeichert als „i:name“) */
const WMW_PICK = {
  list: ['pin','megaphone','link','calendar','croissant','bread','cheese','apple','pizza','burger','cake','cookie','cup','party','balloon','gift','tree','flower','bus','tent','ball','film','book','palette','music','clipboard'],
  server: ['croissant','school','star','rocket','paw','rainbow','flame','bolt','flower','clover','pizza','donut','ball','gamepad','palette','music','book','flask','globe','party','gem','heart'],
  rank: ['star','trophy','film','music','pizza','chocolate','book','gamepad','ball','paw','plane','shoe','phone','icecream','palette','heart'],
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
function wmwNorm(v) { // gespeicherter Wert → Icon-Name oder null
  if (!v) return null;
  if (v.startsWith('i:')) return WMW_ALL[v.slice(2)] ? v.slice(2) : null;
  return WMW_EMO[v.replace(/️/g, '')] || null;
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
