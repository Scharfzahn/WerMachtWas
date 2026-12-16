// PDF-Export einer Liste (läuft komplett im Browser, nichts wird hochgeladen).
// Wird erst beim ersten Klick auf „📄 PDF“ nachgeladen (zusammen mit vendor/jspdf.umd.min.js).
// Aufruf: window.exportListPdf(list, { server, emoji, fmtDate(str), catLabel(item), categories, base, version, accent: '#rrggbb', titleFont: base64 (optional) })
// Gestaltung: heller Grund, goldener Kopf mit Pixel-Titel, Kennzahlen-Kästchen, Tabelle mit Streifenzeilen.
// Pixel-Schrift: vendor/fonts/Minecraftia.ttf, sonst Pixelify Sans. Optional: eigene Titel-Schrift des Nutzers (bleibt im Browser,
// wird nur zum Zeichnen des Titels als Bild benutzt und steckt nicht im PDF).
(function () {
  const W = 210, H = 297, M = 14, FOOT = 20;
  const C = {
    gold: [222, 178, 52], goldDark: [122, 88, 16], cream: [253, 247, 226], paper: [255, 255, 255],
    ink: [44, 38, 30], mute: [128, 120, 106], line: [232, 224, 200], dark: [44, 38, 30],
    green: [44, 122, 62], red: [178, 56, 52],
  };
  const DEFAULT_ACCENT = [222, 178, 52];
  const mixc = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  // Druckfreundlich: Volltöne etwas heller, Grün/Türkis weniger bläulich, helle Flächen und Linien kräftiger
  // (Tintenstrahl-Drucker lassen sehr helle Töne verschwinden und lassen Grüntöne ins Blaue kippen)
  const WHITE = [255, 255, 255];
  function tune(a) {
    let [r, g, b] = a;
    if (g >= r && g >= b * .9 && g - Math.min(r, b) > 30) { r += (g - r) * .2; b *= .82; }
    return mixc([r, g, b].map(Math.round), WHITE, .05);
  }
  function applyAccent(hex, print) { // Akzentfarbe -> Kopf, Rahmen, Streifen, Linien
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    let a = m ? [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)] : DEFAULT_ACCENT;
    if (print) a = tune(a);
    C.gold = a; C.goldDark = a.map((v) => Math.round(v * (print ? .62 : .55)));
    C.cream = mixc(a, WHITE, print ? .82 : .9); C.line = mixc(a, WHITE, print ? .64 : .72);
    C.green = print ? [60, 122, 51] : [44, 122, 62]; C.pillFill = print ? [208, 234, 214] : [224, 242, 229]; C.pillLine = print ? [112, 176, 112] : [123, 189, 140];
    const light = (.299 * a[0] + .587 * a[1] + .114 * a[2]) / 255 > .72; // sehr helle Farbe -> dunkle Schrift im Kopf
    C.onAccent = light ? C.ink : C.paper; C.onShadow = light ? mixc(a, WHITE, .55) : C.goldDark;
  }
  const LH = (pt) => pt * 0.3528 * 1.3; // Zeilenhöhe in mm

  // Nur Zeichen, die in der eingebetteten Schrift vorhanden sind (Emoji u. Ä. werden weggelassen)
  const SAFE = /[^ -~\u00A0-\u024F\u2010-\u2027\u2030\u2039\u203A\u20AC\u2190-\u2193\u2212\n]/gu;
  const clean = (s) => String(s ?? '').replace(SAFE, '').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim();

  async function bytesOf(url) {
    const res = await fetch(url);
    if (!res.ok) return null;
    return new Uint8Array(await res.arrayBuffer());
  }
  function b64(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  const isTtf = (b) => b && b.length > 1000 && ((b[0] === 0 && b[1] === 1 && b[2] === 0 && b[3] === 0) || String.fromCharCode(b[0], b[1], b[2], b[3]) === 'true');

  // Icons (aus icons.js, window.wmwSvgFile) als PNG – vorher laden, danach synchron nutzbar
  const iconCache = {};
  const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  async function loadIcon(name, col) {
    const key = name + hex(col);
    if (iconCache[key] !== undefined) return;
    iconCache[key] = null;
    try {
      const url = URL.createObjectURL(new Blob([window.wmwSvgFile(name, hex(col), 1.8)], { type: 'image/svg+xml' }));
      const img = new Image(); img.src = url; await img.decode();
      const c = document.createElement('canvas'); c.width = c.height = 192; c.getContext('2d').drawImage(img, 0, 0, 192, 192);
      URL.revokeObjectURL(url); iconCache[key] = c.toDataURL('image/png');
    } catch { /* ohne Icon weiter */ }
  }
  const iconPng = (name, col) => iconCache[name + hex(col)] || null;

  // Zeichen, die eine TTF/OTF-Schrift enthält (cmap-Tabelle, Formate 4 und 12)
  function cmapSet(b) {
    try {
      const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), n = dv.getUint16(4); let off = 0;
      for (let i = 0; i < n; i++) { const o = 12 + i * 16; if (String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]) === 'cmap') { off = dv.getUint32(o + 8); break; } }
      if (!off) return null;
      const set = new Set(), nt = dv.getUint16(off + 2);
      for (let i = 0; i < nt; i++) {
        const so = off + dv.getUint32(off + 4 + i * 8 + 4), fmt = dv.getUint16(so);
        if (fmt === 4) {
          const x2 = dv.getUint16(so + 6), endO = so + 14, startO = endO + x2 + 2;
          for (let k = 0; k < x2 / 2; k++) { const e = dv.getUint16(endO + k * 2), st = dv.getUint16(startO + k * 2); if (st !== 0xFFFF) for (let c = st; c <= e; c++) set.add(c); }
        } else if (fmt === 12) {
          const ng = dv.getUint32(so + 12);
          for (let k = 0; k < ng; k++) { const st = dv.getUint32(so + 16 + k * 12), e = dv.getUint32(so + 20 + k * 12); for (let c = st; c <= Math.min(e, st + 0x3000); c++) set.add(c); }
        }
      }
      return set;
    } catch { return null; }
  }
  // Titel mit der eigenen Schrift als Bild zeichnen (so steckt die Schrift nicht im PDF). Fehlende Umlaute -> AE/OE/UE.
  async function titleImage(text, fontB64, maxMm, colors) {
    const bytes = Uint8Array.from(atob(fontB64), (ch) => ch.charCodeAt(0));
    const sup = cmapSet(bytes);
    let t = text.toUpperCase();
    if (sup) {
      const alt = { 'Ä': 'AE', 'Ö': 'OE', 'Ü': 'UE' };
      t = [...t].map((ch) => (sup.has(ch.codePointAt(0)) ? ch : (alt[ch] && [...alt[ch]].every((q) => sup.has(q.codePointAt(0))) ? alt[ch] : ''))).join('');
    }
    t = t.replace(/ +/g, ' ').trim();
    if (!t) return null;
    const fam = 'PdfTitle' + Date.now();
    const face = new FontFace(fam, bytes.buffer); await face.load(); document.fonts.add(face);
    const PPM = 16, g = document.createElement('canvas').getContext('2d');
    g.font = `100px "${fam}"`; const ratio = g.measureText('H').actualBoundingBoxAscent / 100;
    if (!(ratio > 0)) return null;
    for (let size = 24; size >= 14; size -= 2) {
      const cap = size / 24 * 5.8 * PPM, px = cap / ratio, lh = cap * 1.6, pad = Math.ceil(1.2 * PPM);
      g.font = `${px}px "${fam}"`;
      const lines = []; let cur = '';
      for (const wd of t.split(' ')) { const tryL = cur ? cur + ' ' + wd : wd; if (cur && g.measureText(tryL).width > maxMm * PPM) { lines.push(cur); cur = wd; } else cur = tryL; }
      if (cur) lines.push(cur);
      if (lines.length > 2 && size > 14) continue;
      const use = lines.slice(0, 2), wpx = Math.min(Math.ceil(Math.max(...use.map((l) => g.measureText(l).width))), Math.ceil(maxMm * PPM)) + 2 * pad;
      const c = document.createElement('canvas'); c.width = wpx; c.height = Math.ceil(pad * 2 + cap + (use.length - 1) * lh);
      const q = c.getContext('2d'); q.font = `${px}px "${fam}"`; q.textBaseline = 'alphabetic';
      use.forEach((l, i) => {
        const by = pad + cap + i * lh;
        q.fillStyle = `rgb(${colors.shadow.join(',')})`; q.fillText(l, pad + .55 * PPM, by + .55 * PPM);
        q.fillStyle = `rgb(${colors.text.join(',')})`; q.fillText(l, pad, by);
      });
      return { png: c.toDataURL('image/png'), w: c.width / PPM, h: c.height / PPM, pad: pad / PPM, cap: cap / PPM, lines: use.length };
    }
    return null;
  }

  // Das WerMachtWas-Logo (logo.svg im Repo) als PNG – sonst Croissant-Emoji
  async function logoPng(base, v) {
    try {
      const res = await fetch(base + 'logo.svg' + v); if (!res.ok) return null;
      const url = URL.createObjectURL(new Blob([await res.text()], { type: 'image/svg+xml' }));
      const img = new Image(); img.src = url; await img.decode();
      const c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(img, 0, 0, 256, 256);
      URL.revokeObjectURL(url); return c.toDataURL('image/png');
    } catch { return null; }
  }

  // Kurzer Text (z. B. „82%“) in der eigenen Titel-Schrift als Bild, mit Schatten – Höhe der Großbuchstaben = capMm
  async function wordImage(text, fontB64, capMm, colors) {
    const bytes = Uint8Array.from(atob(fontB64), (ch) => ch.charCodeAt(0));
    const sup = cmapSet(bytes);
    if (sup && ![...text].every((ch) => sup.has(ch.codePointAt(0)))) return null;
    const fam = 'PdfWord' + Date.now();
    const face = new FontFace(fam, bytes.buffer); await face.load(); document.fonts.add(face);
    const PPM = 16, g = document.createElement('canvas').getContext('2d');
    g.font = `100px "${fam}"`; const ratio = g.measureText('H').actualBoundingBoxAscent / 100;
    if (!(ratio > 0)) return null;
    const cap = capMm * PPM, px = cap / ratio, pad = Math.ceil(1.2 * PPM);
    g.font = `${px}px "${fam}"`; const tw0 = Math.ceil(g.measureText(text).width);
    const c = document.createElement('canvas'); c.width = tw0 + 2 * pad; c.height = Math.ceil(2 * pad + cap);
    const q = c.getContext('2d'); q.font = `${px}px "${fam}"`; q.textBaseline = 'alphabetic';
    const by = pad + cap;
    q.fillStyle = `rgb(${colors.shadow.join(',')})`; q.fillText(text, pad + .55 * PPM, by + .55 * PPM);
    q.fillStyle = `rgb(${colors.text.join(',')})`; q.fillText(text, pad, by);
    return { png: c.toDataURL('image/png'), w: c.width / PPM, h: c.height / PPM, pad: pad / PPM, tw: tw0 / PPM };
  }

  const listIcon0 = (ctx) => ctx.icon || 'clipboard';
  async function exportListPdf(list, ctx) {
    applyAccent(ctx.accent, ctx.print);
    const { jsPDF } = window.jspdf;
    const base = (ctx.base || '') + 'vendor/fonts/';
    const v = ctx.version ? '?v=' + encodeURIComponent(ctx.version) : '';
    const [reg, bold] = await Promise.all([bytesOf(base + 'PlusJakartaSans-Regular.ttf' + v), bytesOf(base + 'PlusJakartaSans-Bold.ttf' + v)]);
    // Pixel-Schrift: Minecraftia (liegt im Repo, CC BY-SA) – sonst Pixelify Sans
    const okFont = async (f) => { const b = await bytesOf(base + f + v).catch(() => null); return isTtf(b) ? b : null; };
    const mcia = await okFont('Minecraftia.ttf');
    const customPixel = !!mcia;
    const handB = await okFont('Caveat-SemiBold.ttf'); // Handschrift für die Namen in den Plätzen (optional)
    const handSet = handB ? cmapSet(handB) : null;
    const pixel = mcia || await bytesOf(base + 'PixelifySans-Bold.ttf' + v);

    const logo = await logoPng(ctx.base || '', v);
    {
      const need = [[listIcon0(ctx), C.paper], ['croissant', C.paper]];
      for (const n of ['list', 'checkc', 'hourglass', 'users', 'clock', 'edit', 'pin', 'box']) need.push([n, C.goldDark]);
      if (ctx.icon) need.push([ctx.icon, C.goldDark]);
      for (const it of list.items || []) if (ctx.catIcon) need.push([ctx.catIcon(it), C.goldDark]);
      await Promise.all(need.filter(([n]) => n).map(([n, c]) => loadIcon(n, c)));
    }
    const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    doc.addFileToVFS('PlusJakartaSans-Regular.ttf', b64(reg)); doc.addFont('PlusJakartaSans-Regular.ttf', 'Jakarta', 'normal');
    doc.addFileToVFS('PlusJakartaSans-Bold.ttf', b64(bold)); doc.addFont('PlusJakartaSans-Bold.ttf', 'Jakarta', 'bold');
    doc.addFileToVFS('Pixel.ttf', b64(pixel)); doc.addFont('Pixel.ttf', 'Pixel', 'bold');
    if (handB && handSet) { doc.addFileToVFS('Caveat-SemiBold.ttf', b64(handB)); doc.addFont('Caveat-SemiBold.ttf', 'Hand', 'normal'); }
    const title = clean(list.title) || 'Liste';
    doc.setProperties({ title, creator: 'WerMachtWas' });

    const fill = (c) => doc.setFillColor(c[0], c[1], c[2]);
    const stroke = (c) => doc.setDrawColor(c[0], c[1], c[2]);
    const color = (c) => doc.setTextColor(c[0], c[1], c[2]);
    const font = (style, size) => { doc.setFont('Jakarta', style); doc.setFontSize(size); };
    // Pixel-Text: jede Schrift hat andere Größe/Lage -> Ausgleich, damit alle gleich sitzen wie Pixelify Sans
    const PX = { Pixel: customPixel ? { scale: .78, top: -.23 } : { scale: 1, top: .0715 } };
    let pdy = 0;
    const pfont = (size, fam = 'Pixel') => {
      const k = PX[fam], se = size * k.scale;
      doc.setFont(fam, 'bold'); doc.setFontSize(se); pdy = size * .0715 - se * k.top;
    };
    const ptext = (str, x, yy, o = {}) => doc.text(str, x, yy + pdy, { baseline: 'top', ...o });
    // Pixel-Text: bei der Minecraft-Schrift nur Zeichen, die sie hat (Umlaute, Latin-Ext. ok; Gedankenstrich -> Bindestrich)
    const ptxt = (s) => (customPixel
      ? clean(String(s).replace(/[\u2013\u2014]/g, '-')).replace(/[^ -~\u00A0-\u017F\u0218-\u021B\u20AC\u201C\u201E\u2026]/g, '')
      : clean(s));
    const tw = (s) => doc.getTextWidth(s);
    const wrap = (s, w) => doc.splitTextToSize(s, w);
    const hline = (x1, yy, x2, c = C.line, wd = .25) => { stroke(c); doc.setLineWidth(wd); doc.line(x1, yy, x2, yy); };
    const fit = (s, w) => { if (tw(s) <= w) return s; while (s.length > 1 && tw(s + '…') > w) s = s.slice(0, -1); return s.trimEnd() + '…'; };
    const alpha = (a) => doc.setGState(new doc.GState({ opacity: a }));
    const innerW = W - 2 * M;
    const listIcon = ctx.icon || 'clipboard';

    // ---------- Kopf ----------
    const KIND = { normal: 'Mitbring-Liste', groups: 'Mitmach-Liste', shifts: 'Schichtplan', info: 'Infos & Links' };
    const kind = list.kind || 'normal';
    const items = list.items || [];
    const BAND = 40;
    // Fortschritt für den Stempel rechts im Kopf
    let pct = null, pctLabel = '';
    if (kind === 'normal' && items.length) { pct = items.filter((i) => i.done).length / items.length; pctLabel = 'ERLEDIGT'; }
    else if (kind === 'shifts' || kind === 'groups') {
      const need = items.reduce((n, i) => n + (i.capacity || 0), 0);
      if (need) { pct = items.reduce((n, i) => n + Math.min((i.signups || []).length, i.capacity || Infinity), 0) / need; pctLabel = 'BESETZT'; }
    }
    const STAMP_W = pct !== null ? 34 : 0;
    fill(C.gold); doc.rect(0, 0, W, BAND, 'F');
    // dezentes Pixel-Muster (immer gleich für dieselbe Liste)
    let seed = 7; for (const ch of title) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const CELL = 7;
    for (let gx = 0; gx < Math.ceil(W / CELL); gx++) for (let gy = 0; gy < Math.ceil(BAND / CELL); gy++) {
      const r = rnd(); if (r > .3) continue;
      alpha(r < .15 ? .10 : .07); fill(r < .15 ? C.goldDark : C.paper); doc.rect(gx * CELL, gy * CELL, CELL, CELL, 'F');
    }
    alpha(1);
    fill(C.goldDark); doc.rect(0, BAND, W, 2.2, 'F');
    // Symbol-Kachel
    fill(C.dark); doc.roundedRect(M, 8, 24, 24, 4, 4, 'F');
    const ep = iconPng(listIcon, C.paper);
    if (ep) doc.addImage(ep, 'PNG', M + 4, 12, 16, 16);
    // Titel (Pixel-Schrift, Großbuchstaben, mit Schatten)
    const tx = M + 30, tmax = W - M - tx - STAMP_W;
    // eigene Titel-Schrift des Nutzers (als Bild gezeichnet) – sonst Pixel-Schrift aus dem Repo
    let timg = null, subY = null, titleY0 = 13;
    if (ctx.titleFont) { try { timg = await titleImage(clean(title), ctx.titleFont, tmax, { text: C.onAccent, shadow: C.onShadow }); } catch { timg = null; } }
    if (timg) {
      // Oberkante der Großbuchstaben liegt wie bei der Pixel-Schrift (ca. 1,7 mm unter dem Titelanfang)
      titleY0 = 9 + (timg.lines === 1 ? 4 : 0);
      const capTop = titleY0 + 1.7;
      doc.addImage(timg.png, 'PNG', tx - timg.pad, capTop - timg.pad, timg.w, timg.h);
      subY = capTop - timg.pad + timg.h - timg.pad + 1.6;
    } else {
      const T = ptxt(title).toUpperCase();
      let tsize = 24, tlines;
      for (; tsize >= 14; tsize -= 2) { pfont(tsize); tlines = wrap(T, tmax); if (tlines.length <= 2) break; }
      pfont(tsize); tlines = wrap(T, tmax).slice(0, 2);
      let ty = 9 + (tlines.length === 1 ? 4 : 0); titleY0 = ty;
      for (const ln of tlines) {
        color(C.onShadow); ptext(ln, tx + .55, ty + .55);
        color(C.onAccent); ptext(ln, tx, ty);
        ty += LH(tsize) - .5;
      }
      subY = ty + .6;
    }
    const subLineY = Math.min(subY ?? BAND - 8.5, BAND - 8.5);
    font('bold', 10); color(C.onAccent);
    doc.text(clean(`${ctx.server ? ctx.server + '  ·  ' : ''}WerMachtWas`), tx, subLineY, { baseline: 'top' });
    if (pct !== null) { // Fortschritts-Anzeige rechts im Kopf (Stil wählbar: ctx.stamp = 'text' | 'pill')
      const big = `${Math.round(pct * 100)}%`, style = ctx.stamp === 'pill' ? 'pill' : 'text', xr = W - M;
      if (style === 'text') {
        // Zahl auf Höhe des Titels, Beschriftung auf Höhe des Untertitels
        let wimg = null;
        if (ctx.titleFont) { try { wimg = await wordImage(big, ctx.titleFont, 5.8, { text: C.onAccent, shadow: C.onShadow }); } catch { wimg = null; } }
        pfont(24); const w1 = tw(big);
        const bd = ctx.statBold !== false; // fett: Pixelzahl mit Kontur verdickt, Beschriftung fett
        const strong = (x, yy) => { if (bd) { doc.setLineWidth(.45); } ptext(big, x, yy, bd ? { renderingMode: 'fillThenStroke' } : {}); };
        if (wimg) doc.addImage(wimg.png, 'PNG', xr - wimg.tw - wimg.pad, titleY0 + 1.7 - wimg.pad, wimg.w, wimg.h);
        else {
          color(C.onShadow); stroke(C.onShadow); strong(xr - w1 + .55, titleY0 + .55);
          color(C.onAccent); stroke(C.onAccent); strong(xr - w1, titleY0);
        }
        color(C.onAccent);
        if (ctx.statLabel === 'pixel') { pfont(9); ptext(pctLabel, xr, subLineY + .1, { align: 'right' }); }
        else { font('bold', 10.5); doc.text(pctLabel.charAt(0) + pctLabel.slice(1).toLowerCase(), xr, subLineY - .2, { align: 'right', baseline: 'top' }); }
      } else if (style === 'pill') {
        pfont(13); const w1 = tw(big); pfont(7); const w2 = tw(pctLabel), pw = w1 + w2 + 13, ph = 11.5, px = xr - pw, py = titleY0 + 1;
        fill(C.goldDark); doc.roundedRect(px + .6, py + .6, pw, ph, ph / 2, ph / 2, 'F');
        fill(C.dark); doc.roundedRect(px, py, pw, ph, ph / 2, ph / 2, 'F');
        pfont(13); color(C.gold); ptext(big, px + 5, py + 3.3); pfont(7); color(C.cream); ptext(pctLabel, px + 8 + w1, py + 4.6);
      }
    }

    // ---------- Angaben ----------
    let y = BAND + 11;
    const who = new Set(items.flatMap((i) => (i.signups && i.signups.length ? i.signups.map((g) => g.name.toLowerCase()) : (i.who ? [i.who.toLowerCase()] : []))));
    const countLabel = kind === 'shifts' ? `${items.length} ${items.length === 1 ? 'Schicht' : 'Schichten'}`
      : kind === 'groups' ? `${items.length} ${items.length === 1 ? 'Gruppe' : 'Gruppen'}`
      : kind === 'info' ? `${items.length} ${items.length === 1 ? 'Beitrag' : 'Beiträge'}` : `${items.length} ${items.length === 1 ? 'Eintrag' : 'Einträge'}`;
    const stamp = new Date().toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const grid = [
      ['Datum', list.date ? clean(ctx.fmtDate(list.date)) : '–'], ['Art', KIND[kind]], ['Gruppe', clean(ctx.server) || '–'],
      ['Stand', `${stamp} Uhr`], ['Umfang', countLabel], ['Beteiligte', `${who.size} ${who.size === 1 ? 'Person' : 'Personen'}`],
    ];
    const gw = innerW / 3;
    grid.forEach(([label, val], i) => {
      const gx = M + (i % 3) * gw, gy = y + Math.floor(i / 3) * 12.5;
      font('normal', 8); color(C.mute); doc.text(label, gx, gy, { baseline: 'top' });
      font('bold', 10.5); color(C.ink); doc.text(fit(clean(val), gw - 4), gx, gy + 4.2, { baseline: 'top' });
    });
    y += 25;
    const note = clean(list.note);
    if (note) {
      font('normal', 8); color(C.mute); doc.text('Notiz', M, y, { baseline: 'top' });
      font('normal', 10); color(C.ink); let ny = y + 4.2;
      for (const ln of wrap(note, innerW).slice(0, 4)) { doc.text(ln, M, ny, { baseline: 'top' }); ny += LH(10); }
      y = ny + 2;
    }

    // ---------- Kennzahlen-Kästchen ----------
    const boxes = []; let ratio = null, ratioText = '';
    if (kind === 'normal') {
      const done = items.filter((i) => i.done).length;
      boxes.push(['Einträge', items.length, C.ink], ['Erledigt', done, C.green], ['Offen', items.length - done, items.length - done ? C.red : C.mute], ['Personen', who.size, C.ink]);
      if (items.length) { ratio = done / items.length; ratioText = `${done} von ${items.length} erledigt`; }
    } else if (kind === 'shifts' || kind === 'groups') {
      const needed = items.reduce((n, i) => n + (i.capacity || 0), 0);
      const filled = items.reduce((n, i) => n + Math.min((i.signups || []).length, i.capacity || Infinity), 0);
      const signs = items.reduce((n, i) => n + (i.signups || []).length, 0);
      boxes.push([kind === 'shifts' ? 'Schichten' : 'Gruppen', items.length, C.ink], ['Eintragungen', signs, C.ink]);
      if (needed) { boxes.push(['Besetzt', filled, C.green], ['Noch frei', Math.max(needed - filled, 0), needed - filled > 0 ? C.red : C.mute]); ratio = filled / needed; ratioText = `${filled} von ${needed} Plätzen besetzt`; }
      else boxes.push(['Personen', who.size, C.ink]);
    } else boxes.push(['Beiträge', items.length, C.ink]);
    const BOX_ICON = { 'Einträge': 'list', Erledigt: 'checkc', Offen: 'hourglass', Personen: 'users', Schichten: 'clock', Eintragungen: 'edit', Besetzt: 'checkc', 'Noch frei': 'hourglass', Gruppen: 'users', 'Beiträge': 'pin' };
    const bw = (innerW - 3 * (boxes.length - 1)) / boxes.length, BH = 18;
    boxes.forEach(([label, val, col], i) => {
      const bx = M + i * (bw + 3);
      fill(C.cream); doc.roundedRect(bx, y, bw, BH, 2.2, 2.2, 'F');
      font('bold', 7.5); color(C.mute); doc.text(label.toUpperCase(), bx + 4, y + 3.6, { baseline: 'top' });
      pfont(19); color(col); ptext(String(val), bx + 4, y + 8.4);
      const ip = iconPng(BOX_ICON[label] || 'box', C.goldDark); if (ip) doc.addImage(ip, 'PNG', bx + bw - 9.5, y + 8.2, 5.8, 5.8);
    });
    y += BH + 6;
    // Fortschritt: Beschriftung oben, darunter die Blockleiste
    if (ratio !== null) {
      font('bold', 9); color(C.ink); doc.text(ratioText, M, y, { baseline: 'top' });
      pfont(11); color(ratio >= 1 ? C.green : C.goldDark); ptext(`${Math.round(ratio * 100)}%`, W - M, y - .4, { align: 'right' });
      y += 6.2;
      const N = 24, gap = .9, blk = (innerW - gap * (N - 1)) / N, on = Math.round(Math.min(ratio, 1) * N);
      for (let k = 0; k < N; k++) { fill(k < on ? (ratio >= 1 ? C.green : C.gold) : C.line); doc.roundedRect(M + k * (blk + gap), y, blk, 4.4, .7, .7, 'F'); }
      y += 4.4 + 6.5;
    } else y += 3;

    // ---------- Tabelle ----------
    const newPage = (hdr) => { doc.addPage(); y = M + 2; if (hdr) hdr(); };
    function head(cols) { // dunkle Kopfzeile
      fill(C.dark); doc.rect(M, y, innerW, 7.4, 'F');
      pfont(9.5); color(C.paper);
      for (const c of cols) ptext(ptxt(c.label).toUpperCase(), c.x, y + 2.3, { align: c.align || 'left' });
      y += 7.4;
    }
    let rowN = 0, tableHead = null;
    function row(h, draw) {
      if (y + h > H - FOOT) { newPage(); if (tableHead) tableHead(); rowN = 0; }
      if (rowN % 2 === 0) { fill(C.cream); doc.rect(M, y, innerW, h, 'F'); }
      hline(M, y + h, W - M);
      draw(y, h); y += h; rowN++;
    }
    const icon = (name, yy, h) => { const p = iconPng(name, C.goldDark); if (p) doc.addImage(p, 'PNG', M + 2.6, yy + (h - 7) / 2, 7, 7); };
    const empty = (t) => { font('normal', 11); color(C.mute); doc.text(t, M, y + 2, { baseline: 'top' }); y += 12; };

    // Nummerierte Plätze: belegt = Name, frei = Linie zum Hineinschreiben
    const SROW = 6.6;
    const slotsOf = (item) => {
      const names = (item.signups || []).map((g) => clean(g.name)).filter(Boolean);
      const free = item.capacity != null ? Math.min(Math.max(item.capacity - names.length, 0), 40) : 0;
      return { names, free };
    };
    const slotH = (n, cols) => Math.max(Math.ceil(n / cols), 1) * SROW;
    function slots(names, free, x0, w, y0, cols) {
      const cw = w / cols;
      for (let i = 0; i < names.length + free; i++) {
        const cx = x0 + (i % cols) * cw, cy = y0 + Math.floor(i / cols) * SROW, lw = cw - 3;
        hline(cx, cy + SROW - .6, cx + lw, i < names.length ? C.mute : [200, 190, 160], .2);
        font('normal', 7); color(C.mute); doc.text(String(i + 1), cx, cy + 1.8, { baseline: 'top' });
        if (i < names.length) {
          const nm = names[i], hand = handSet && [...nm].every((ch) => ch === ' ' || handSet.has(ch.codePointAt(0)));
          if (hand) { doc.setFont('Hand', 'normal'); doc.setFontSize(13); color([36, 52, 110]); doc.text(fit(nm, lw - 6), cx + 5, cy + .1, { baseline: 'top' }); }
          else { font('normal', 9.5); color(C.ink); doc.text(fit(nm, lw - 6), cx + 5, cy + 1.1, { baseline: 'top' }); }
        }
      }
    }
    function countCell(item, names, xr, yy) {
      const full = item.capacity != null && names.length >= item.capacity;
      pfont(12); color(full ? C.green : C.ink);
      ptext(item.capacity != null ? `${names.length}/${item.capacity}` : String(names.length), xr, yy, { align: 'right' });
      if (item.capacity != null) { font('bold', 8); color(full ? C.green : C.red); doc.text(full ? 'voll' : `${item.capacity - names.length} frei`, xr, yy + 5.4, { align: 'right', baseline: 'top' }); }
    }

    if (kind === 'normal') {
      const cx = { what: M + 14, who: M + 14 + 92, st: W - M - 3 };
      tableHead = () => head([{ label: 'Was', x: cx.what }, { label: 'Wer', x: cx.who }, { label: 'Status', x: cx.st, align: 'right' }]);
      if (!items.length) empty('Noch nichts eingetragen.');
      else {
        tableHead();
        const order = ctx.categories || [], known = new Set(order);
        const sorted = [...order.flatMap((c) => items.filter((i) => ctx.catLabel(i) === c)), ...items.filter((i) => !known.has(ctx.catLabel(i)))];
        for (const it of sorted) {
          const label = ctx.catLabel(it) || '';
          font('bold', 10.5); const lines = wrap(clean(it.what), 90).slice(0, 3);
          font('normal', 10); const wl = wrap(clean(it.who), 44).slice(0, 2);
          const h = Math.max(11, lines.length * LH(10.5) + 6.5, wl.length * LH(10) + 4);
          row(h, (yy) => {
            icon((ctx.catIcon && ctx.catIcon(it)) || 'box', yy, h);
            font('bold', 10.5); color(C.ink); let ly = yy + 2.2; for (const ln of lines) { doc.text(ln, cx.what, ly, { baseline: 'top' }); ly += LH(10.5); }
            font('normal', 8); color(C.mute); doc.text(clean(label.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '')), cx.what, ly + .2, { baseline: 'top' });
            font('normal', 10); color(C.ink); let wy = yy + 2.4; for (const ln of wl) { doc.text(ln, cx.who, wy, { baseline: 'top' }); wy += LH(10); }
            // Status-Pille
            const pw = 17, px = cx.st - pw, py = yy + 2.4;
            fill(it.done ? C.pillFill : C.paper); stroke(it.done ? C.pillLine : C.line); doc.setLineWidth(.3); doc.roundedRect(px, py, pw, 5.6, 1.4, 1.4, 'FD');
            pfont(6.8); color(it.done ? C.green : C.mute); ptext(it.done ? 'ERLEDIGT' : 'OFFEN', px + pw / 2, py + 1.5, { align: 'center' });
          });
        }
      }
    } else if (kind === 'groups') {
      const cx = { name: M + 14, slots: M + 76, cnt: W - M - 3 };
      tableHead = () => head([{ label: 'Gruppe', x: cx.name }, { label: 'Eingetragen', x: cx.slots }, { label: 'Plätze', x: cx.cnt, align: 'right' }]);
      if (!items.length) empty('Noch keine Gruppen.');
      else {
        tableHead();
        for (const it of items) {
          const { names, free } = slotsOf(it);
          font('bold', 11); const lines = wrap(clean(it.what), 58).slice(0, 3);
          const sw = cx.cnt - 24 - cx.slots, gh = names.length + free ? slotH(names.length + free, 2) : 6;
          const h = Math.max(14, lines.length * LH(11) + 5, gh + 5);
          row(h, (yy) => {
            icon(listIcon === 'clipboard' ? 'users' : listIcon, yy, h);
            font('bold', 11); color(C.ink); let ly = yy + 3; for (const ln of lines) { doc.text(ln, cx.name, ly, { baseline: 'top' }); ly += LH(11); }
            if (names.length + free) slots(names, free, cx.slots, sw, yy + 2.6, 2); else { font('normal', 9.5); color(C.mute); doc.text('Noch niemand', cx.slots, yy + 3, { baseline: 'top' }); }
            countCell(it, names, cx.cnt, yy + 3);
          });
        }
      }
    } else if (kind === 'shifts') {
      const cx = { time: M + 3, name: M + 33, slots: M + 78, cnt: W - M - 3 };
      tableHead = () => head([{ label: 'Zeit', x: cx.time }, { label: 'Schicht', x: cx.name }, { label: 'Eingetragen', x: cx.slots }, { label: 'Plätze', x: cx.cnt, align: 'right' }]);
      if (!items.length) empty('Noch keine Schichten.');
      else {
        tableHead();
        const sorted = [...items].sort((a, b) => (a.time_from || '99').localeCompare(b.time_from || '99') || String(a.created_at).localeCompare(String(b.created_at)));
        for (const it of sorted) {
          const { names, free } = slotsOf(it);
          font('bold', 10.5); const lines = wrap(clean(it.what), 41).slice(0, 3);
          const sw = cx.cnt - 20 - cx.slots, gh = names.length + free ? slotH(names.length + free, 2) : 6;
          const h = Math.max(16, lines.length * LH(10.5) + 6, gh + 5);
          row(h, (yy) => {
            pfont(14); color(C.ink); ptext(ptxt(it.time_from || '-'), cx.time, yy + 2.6);
            if (it.time_to) { font('normal', 8); color(C.mute); doc.text(`bis ${it.time_to} Uhr`, cx.time, yy + 9.6, { baseline: 'top' }); }
            font('bold', 10.5); color(C.ink); let ly = yy + 3; for (const ln of lines) { doc.text(ln, cx.name, ly, { baseline: 'top' }); ly += LH(10.5); }
            if (names.length + free) slots(names, free, cx.slots, sw, yy + 2.6, 2); else { font('normal', 9.5); color(C.mute); doc.text('Noch niemand', cx.slots, yy + 3, { baseline: 'top' }); }
            countCell(it, names, cx.cnt, yy + 3);
          });
        }
      }
    } else { // Infos
      const cx = { text: M + 14, from: W - M - 46 };
      tableHead = () => head([{ label: 'Beitrag', x: cx.text }, { label: 'Von', x: cx.from }]);
      if (!items.length) empty('Noch nichts gepostet.');
      else {
        tableHead();
        for (const it of [...items].reverse()) {
          font('normal', 10.5); const lines = wrap(clean(it.what), cx.from - cx.text - 6);
          const when = it.created_at ? new Date(it.created_at).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
          // sehr lange Beiträge dürfen sich über Zeilen/Seiten verteilen
          const per = Math.max(1, Math.floor((H - FOOT - M - 30) / LH(10.5)));
          for (let k = 0; k < lines.length; k += per) {
            const part = lines.slice(k, k + per), h = Math.max(11, part.length * LH(10.5) + 5);
            row(h, (yy) => {
              if (k === 0) icon('pin', yy, h);
              font('normal', 10.5); color(C.ink); let ly = yy + 2.6; for (const ln of part) { doc.text(ln, cx.text, ly, { baseline: 'top' }); ly += LH(10.5); }
              if (k === 0) { font('bold', 9.5); color(C.ink); doc.text(fit(clean(it.who) || '–', 44), cx.from, yy + 2.6, { baseline: 'top' }); font('normal', 8.5); color(C.mute); doc.text(when, cx.from, yy + 7.4, { baseline: 'top' }); }
            });
          }
        }
      }
    }

    // ---------- Abschluss: Linie + Platz für Notizen (zum Ausdrucken) ----------
    if (items.length) hline(M, y, W - M, C.dark, .6);
    const noteEnd = H - 18; // Linien dürfen bis kurz über die Fußzeile reichen
    if (items.length || true) {
      const top = y + 7;
      if (noteEnd - (top + 10 + 8) >= 0) { // Überschrift + mindestens 2 Linien
        pfont(9); color(C.goldDark); ptext('NOTIZEN', M, top);
        doc.setLineDashPattern([.5, 1.3], 0); stroke(C.gold); doc.setLineWidth(.35);
        for (let ly = top + 10; ly <= noteEnd; ly += 8) doc.line(M, ly, W - M, ly);
        doc.setLineDashPattern([], 0);
      }
    }

    // ---------- Fußzeile auf jeder Seite ----------
    const pages = doc.getNumberOfPages();
    for (let p = 1; p <= pages; p++) {
      doc.setPage(p);
      fill(C.gold); doc.rect(M, H - 15, innerW, .9, 'F');
      if (logo) doc.addImage(logo, 'PNG', M, H - 11.6, 5.4, 5.4);
      else { fill(C.dark); doc.roundedRect(M, H - 11.6, 5.4, 5.4, 1.2, 1.2, 'F'); const fp = iconPng('croissant', C.paper); if (fp) doc.addImage(fp, 'PNG', M + .8, H - 10.8, 3.8, 3.8); }
      font('normal', 8); color(C.mute);
      doc.text(clean(`WerMachtWas  ·  ${ctx.server ? ctx.server + '  ·  ' : ''}${title}`), M + 8, H - 10.4, { baseline: 'top' });
      doc.text(`Seite ${p} von ${pages}`, W - M, H - 10.4, { align: 'right', baseline: 'top' });
      // Urheberrecht + Schrift-Quellenangabe (CC BY-SA verlangt Namensnennung)
      font('normal', 6.8); color(C.mute);
      const yr = Math.max(2026, new Date().getFullYear());
      doc.text(clean(`\u00A9 ${yr === 2026 ? 2026 : '2026\u2013' + yr} CraftCode Studios  \u00B7  WerMachtWas  \u00B7  Lizenz: PolyForm Noncommercial 1.0.0`), M, H - 5.6, { baseline: 'top' });
      doc.text(customPixel ? 'Schrift: Minecraftia \u00A9 Andrew Tyler (CC BY-SA)' : 'Schrift: Pixelify Sans (OFL)', W - M, H - 5.6, { align: 'right', baseline: 'top' });
    }

    const slug = title.normalize('NFD').replace(/[\u0300-\u036F]/g, '').replace(/\u00DF/g, 'ss').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'Liste';
    doc.save(`${slug}${list.date ? '-' + list.date : ''}.pdf`);
  }

  window.exportListPdf = exportListPdf;
})();
