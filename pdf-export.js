// PDF-Export einer Liste (läuft komplett im Browser, nichts wird hochgeladen).
// Wird erst beim ersten Klick auf „📄 PDF“ nachgeladen (zusammen mit vendor/jspdf.umd.min.js).
// Aufruf: window.exportListPdf(list, { server, fmtDate(str), catLabel(item), categories, base, version })
// Gestaltung: dunkler Grund, eine Akzentfarbe, feine Linien, Schrift Roboto (eingebettet).
(function () {
  const W = 210, H = 297, M = 18, FOOT = 18;
  const C = {
    bg: [17, 17, 20], ink: [238, 236, 230], soft: [190, 188, 196], mute: [132, 130, 142],
    line: [44, 44, 51], line2: [66, 66, 76], accent: [255, 169, 77], green: [120, 200, 150],
  };
  const LH = (pt) => pt * 0.3528 * 1.32; // Zeilenhöhe in mm

  // Nur Zeichen, die in der eingebetteten Schrift vorhanden sind (Emoji u. Ä. werden weggelassen)
  const clean = (s) => String(s ?? '')
    .replace(/[^ -~ -ɏЀ-ӿ‐-‧‰‹›€←-↓−\n]/gu, '')
    .replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim();

  async function toBase64(url) {
    const buf = await (await fetch(url)).arrayBuffer();
    const bytes = new Uint8Array(buf);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }

  async function exportListPdf(list, ctx) {
    const { jsPDF } = window.jspdf;
    const base = (ctx.base || '') + 'vendor/fonts/';
    const v = ctx.version ? '?v=' + encodeURIComponent(ctx.version) : '';
    const [reg, bold] = await Promise.all([toBase64(base + 'Roboto-Regular.ttf' + v), toBase64(base + 'Roboto-Bold.ttf' + v)]);

    const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    doc.addFileToVFS('Roboto-Regular.ttf', reg); doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal');
    doc.addFileToVFS('Roboto-Bold.ttf', bold); doc.addFont('Roboto-Bold.ttf', 'Roboto', 'bold');
    const title = clean(list.title) || 'Liste';
    doc.setProperties({ title, creator: 'WerMachtWas' });

    const fill = (c) => doc.setFillColor(c[0], c[1], c[2]);
    const stroke = (c) => doc.setDrawColor(c[0], c[1], c[2]);
    const color = (c) => doc.setTextColor(c[0], c[1], c[2]);
    const font = (style, size) => { doc.setFont('Roboto', style); doc.setFontSize(size); };
    const tw = (s) => doc.getTextWidth(s);
    const wrap = (s, w) => doc.splitTextToSize(s, w);
    const hair = (x1, y1, x2, c = C.line, wd = .25) => { stroke(c); doc.setLineWidth(wd); doc.line(x1, y1, x2, y1); };
    const caps = (s, x, yy, o = {}) => doc.text(s.toUpperCase(), x, yy, { baseline: 'top', charSpace: .7, ...o });
    const fit = (s, w) => { // Text auf Breite kürzen
      if (tw(s) <= w) return s;
      while (s.length > 1 && tw(s + '…') > w) s = s.slice(0, -1);
      return s.trimEnd() + '…';
    };

    const innerW = W - 2 * M;
    let y = 0;
    const paint = () => { fill(C.bg); doc.rect(0, 0, W, H, 'F'); };
    paint();
    function ensure(h) {
      if (y + h <= H - FOOT) return false;
      doc.addPage(); paint(); y = M + 2; return true;
    }

    // ---------- Kopf ----------
    const items = list.items || [];
    const kind = list.kind || 'normal';
    font('bold', 8); color(C.mute);
    caps(clean(`${ctx.server ? ctx.server + '  ·  ' : ''}WerMachtWas`), M, 14);
    fill(C.accent); doc.rect(M, 23, 11, 1.1, 'F');
    font('bold', 30); color(C.ink);
    const titleLines = wrap(title, innerW).slice(0, 3);
    y = 29;
    for (const ln of titleLines) { doc.text(ln, M, y, { baseline: 'top' }); y += LH(30) - 1.5; }
    y += 1.5;
    const dateStr = list.date ? clean(ctx.fmtDate(list.date)) : '';
    if (dateStr) { font('bold', 12); color(C.accent); doc.text(dateStr, M, y, { baseline: 'top' }); y += LH(12) + .5; }
    const note = clean(list.note);
    if (note) { font('normal', 10.5); color(C.soft); for (const ln of wrap(note, innerW).slice(0, 4)) { doc.text(ln, M, y, { baseline: 'top' }); y += LH(10.5); } }
    y += 6;
    hair(M, y, W - M, C.line2, .3);
    y += 7;

    // ---------- Kennzahlen ----------
    const pl = (n, one, many) => (n === 1 ? one : many);
    const stats = []; let ratio = null, ratioText = '';
    if (kind === 'normal') {
      const done = items.filter((i) => i.done).length;
      stats.push([String(items.length), pl(items.length, 'Eintrag', 'Einträge')], [String(done), 'erledigt']);
      if (items.length) { ratio = done / items.length; ratioText = `${done} von ${items.length}`; }
    } else if (kind === 'shifts' || kind === 'groups') {
      const needed = items.reduce((n, i) => n + (i.capacity || 0), 0);
      const filled = items.reduce((n, i) => n + Math.min((i.signups || []).length, i.capacity || Infinity), 0);
      const people = new Set(items.flatMap((i) => (i.signups || []).map((g) => g.name.toLowerCase()))).size;
      stats.push([String(items.length), kind === 'shifts' ? pl(items.length, 'Schicht', 'Schichten') : pl(items.length, 'Gruppe', 'Gruppen')], [String(people), pl(people, 'Person', 'Personen')]);
      if (needed) { const fr = Math.max(needed - filled, 0); stats.push([String(fr), pl(fr, 'Platz frei', 'Plätze frei')]); ratio = filled / needed; ratioText = `${filled} von ${needed} besetzt`; }
    } else stats.push([String(items.length), pl(items.length, 'Beitrag', 'Beiträge')]);
    let sx = M;
    for (const [val, label] of stats) {
      font('bold', 22); color(C.ink); doc.text(val, sx, y, { baseline: 'top' });
      font('normal', 7.5); color(C.mute); caps(label, sx, y + 10.5);
      font('normal', 7.5); sx += Math.max(tw(label.toUpperCase()) + label.length * .7, 18) + 8;
    }
    if (ratio !== null) {
      font('normal', 9); color(C.soft); doc.text(ratioText, W - M, y + 3, { align: 'right', baseline: 'top' });
      fill(C.line); doc.rect(M, y + 16.5, innerW, 1.1, 'F');
      if (ratio > 0) { fill(ratio >= 1 ? C.green : C.accent); doc.rect(M, y + 16.5, Math.max(innerW * Math.min(ratio, 1), .8), 1.1, 'F'); }
      y += 24;
    } else y += 18;
    y += 3;

    // ---------- Bausteine ----------
    function sectionHead(text, count) {
      ensure(14);
      y += 3;
      hair(M, y, W - M, C.line2, .3);
      font('bold', 8); color(C.mute); caps(clean(text), M, y + 3.4);
      if (count != null) { font('normal', 8); doc.text(String(count), W - M, y + 3.4, { align: 'right', baseline: 'top' }); }
      y += 10;
    }
    const empty = (text) => { font('normal', 11); color(C.mute); doc.text(text, M, y, { baseline: 'top' }); y += 8; };
    function checkbox(x, yy, on) {
      if (on) { fill(C.accent); doc.rect(x, yy, 4, 4, 'F'); stroke(C.bg); doc.setLineWidth(.55); doc.line(x + .9, yy + 2.1, x + 1.7, yy + 3); doc.line(x + 1.7, yy + 3, x + 3.2, yy + 1); }
      else { stroke(C.mute); doc.setLineWidth(.3); doc.rect(x, yy, 4, 4, 'S'); }
    }

    // Nummerierte Plätze: belegt = Name, frei = Linie zum Hineinschreiben
    const ROW = 7.4;
    function slotGrid(names, free, x0, w, y0) {
      const cols = w >= 110 ? 3 : 2, cw = w / cols;
      const total = names.length + free;
      font('normal', 10);
      for (let i = 0; i < total; i++) {
        const cx = x0 + (i % cols) * cw, cy = y0 + Math.floor(i / cols) * ROW;
        const lw = cw - 5;
        hair(cx, cy + ROW - 1, cx + lw, i < names.length ? C.line2 : C.line, .25);
        font('normal', 7.5); color(C.mute); doc.text(String(i + 1), cx, cy + 1.6, { baseline: 'top' });
        if (i < names.length) { font('normal', 10); color(C.ink); doc.text(fit(names[i], lw - 7), cx + 6, cy + .9, { baseline: 'top' }); }
      }
      return Math.ceil(total / cols) * ROW;
    }
    const slotInfo = (item) => {
      const names = (item.signups || []).map((g) => clean(g.name)).filter(Boolean);
      const free = item.capacity != null ? Math.min(Math.max(item.capacity - names.length, 0), 40) : 0;
      return { names, free };
    };
    function countBlock(item, names, xr, yy) {
      const full = item.capacity != null && names.length >= item.capacity;
      const t = item.capacity != null ? `${names.length} / ${item.capacity}` : `${names.length}`;
      font('bold', 12); color(C.ink); doc.text(t, xr, yy, { align: 'right', baseline: 'top' });
      font('normal', 8); color(full ? C.green : C.accent);
      const sub = item.capacity == null ? '' : full ? 'voll' : `${item.capacity - names.length} frei`;
      if (sub) doc.text(sub, xr, yy + 5.6, { align: 'right', baseline: 'top' });
    }

    // ---------- Inhalt je Listenart ----------
    if (kind === 'normal') {
      if (!items.length) empty('Noch nichts eingetragen.');
      const order = ctx.categories || [];
      const known = new Set(order);
      const groups = order.map((c) => ({ label: c, items: items.filter((i) => ctx.catLabel(i) === c) })).filter((g) => g.items.length);
      const rest = items.filter((i) => !known.has(ctx.catLabel(i)));
      if (rest.length) groups.push({ label: 'Sonstiges', items: rest });
      const heads = groups.length > 1, colW = 58;
      if (items.length && !heads) { font('bold', 7.5); color(C.mute); caps('Was', M + 9, y); caps('Wer', W - M - colW, y); y += 6; hair(M, y, W - M, C.line2, .3); y += 3; }
      for (const g of groups) {
        if (heads) sectionHead(g.label, g.items.length);
        for (const it of g.items) {
          font('normal', 11);
          const lines = wrap(clean(it.what), innerW - 9 - colW - 6).slice(0, 4);
          font('normal', 10.5);
          const whoLines = wrap(clean(it.who), colW).slice(0, 3);
          const h = Math.max(lines.length * LH(11), whoLines.length * LH(10.5), 5) + 3.6;
          ensure(h);
          checkbox(M, y + .6, !!it.done);
          font('normal', 11); color(it.done ? C.mute : C.ink);
          let ly = y; for (const ln of lines) { doc.text(ln, M + 9, ly, { baseline: 'top' }); if (it.done) { stroke(C.mute); doc.setLineWidth(.25); doc.line(M + 9, ly + 2.1, M + 9 + tw(ln), ly + 2.1); } ly += LH(11); }
          font('normal', 10.5); color(it.done ? C.mute : C.soft);
          let wy = y + .2; for (const ln of whoLines) { doc.text(ln, W - M - colW, wy, { baseline: 'top' }); wy += LH(10.5); }
          y += h; hair(M, y - 1.6, W - M);
        }
      }
    } else if (kind === 'groups') {
      if (!items.length) empty('Noch keine Gruppen.');
      for (const it of items) {
        const { names, free } = slotInfo(it);
        font('bold', 13);
        const nameLines = wrap(clean(it.what), innerW - 30).slice(0, 3);
        const gridH = (names.length + free) ? Math.ceil((names.length + free) / 3) * ROW : 6;
        const h = 4 + nameLines.length * LH(13) + 3 + gridH + 5;
        ensure(h);
        hair(M, y, W - M, C.line2, .3); y += 4;
        font('bold', 13); color(C.ink);
        let ny = y; for (const ln of nameLines) { doc.text(ln, M, ny, { baseline: 'top' }); ny += LH(13); }
        countBlock(it, names, W - M, y);
        y = ny + 3;
        if (names.length + free) slotGrid(names, free, M, innerW, y);
        else { font('normal', 10); color(C.mute); doc.text('Noch niemand eingetragen', M, y, { baseline: 'top' }); }
        y += gridH + 5;
      }
    } else if (kind === 'shifts') {
      if (!items.length) empty('Noch keine Schichten.');
      const sorted = [...items].sort((a, b) => (a.time_from || '99').localeCompare(b.time_from || '99') || String(a.created_at).localeCompare(String(b.created_at)));
      const LEFT = 36;
      for (const it of sorted) {
        const { names, free } = slotInfo(it);
        font('bold', 12.5);
        const nameLines = wrap(clean(it.what), innerW - LEFT - 26).slice(0, 3);
        const gridH = (names.length + free) ? Math.ceil((names.length + free) / 3) * ROW : 6;
        const h = 4 + Math.max(14, nameLines.length * LH(12.5) + 2 + gridH) + 5;
        ensure(h);
        hair(M, y, W - M, C.line2, .3); y += 4.5;
        // Zeit links
        font('bold', 19); color(C.ink); doc.text(it.time_from || '–', M, y - .6, { baseline: 'top' });
        if (it.time_to) { font('normal', 9); color(C.mute); doc.text(`bis ${it.time_to} Uhr`, M, y + 9, { baseline: 'top' }); }
        // Name + Zähler
        font('bold', 12.5); color(C.ink);
        let ny = y; for (const ln of nameLines) { doc.text(ln, M + LEFT, ny, { baseline: 'top' }); ny += LH(12.5); }
        countBlock(it, names, W - M, y);
        const gy = ny + 2;
        if (names.length + free) slotGrid(names, free, M + LEFT, innerW - LEFT, gy);
        else { font('normal', 10); color(C.mute); doc.text('Noch niemand eingetragen', M + LEFT, gy, { baseline: 'top' }); }
        y += Math.max(14, (gy - y) + gridH) + 5;
      }
    } else { // Infos
      if (!items.length) empty('Noch nichts gepostet.');
      for (const it of [...items].reverse()) {
        font('normal', 11);
        let rem = wrap(clean(it.what), innerW - 8);
        const when = it.created_at ? new Date(it.created_at).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
        const meta = clean([it.who, when].filter(Boolean).join('  ·  '));
        ensure(Math.min(rem.length * LH(11) + 14, 40));
        hair(M, y, W - M, C.line2, .3); y += 4;
        while (rem.length) {
          const fits = Math.max(1, Math.floor((H - FOOT - y - 2) / LH(11)));
          const part = rem.splice(0, fits);
          font('normal', 11); color(C.ink);
          for (const ln of part) { doc.text(ln, M, y, { baseline: 'top' }); y += LH(11); }
          if (rem.length) { doc.addPage(); paint(); y = M + 2; }
        }
        if (meta) { font('normal', 8.5); color(C.mute); doc.text(meta, M, y + 1, { baseline: 'top' }); y += 6; }
        y += 5;
      }
    }

    // ---------- Fußzeile auf jeder Seite ----------
    const pages = doc.getNumberOfPages();
    const stamp = new Date().toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    for (let p = 1; p <= pages; p++) {
      doc.setPage(p);
      hair(M, H - 13, W - M, C.line);
      font('normal', 8); color(C.mute);
      doc.text(clean(`${ctx.server ? ctx.server + '  ·  ' : ''}WerMachtWas  ·  Stand ${stamp} Uhr`), M, H - 10, { baseline: 'top' });
      doc.text(`${p} / ${pages}`, W - M, H - 10, { align: 'right', baseline: 'top' });
    }

    const slug = title.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'Liste';
    doc.save(`${slug}${list.date ? '-' + list.date : ''}.pdf`);
  }

  window.exportListPdf = exportListPdf;
})();
