// Zeichnet Knoten und Verbindungen eines Diagramms als SVG. Ohne DOM, damit die Tests es benutzen können.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const SCHIRM = { ink: 'var(--ink)', ink2: 'var(--ink2)', bg: 'var(--bg)', weich: 'var(--a-weich)', rot: 'var(--schlecht)', wahl: 'light-dark(#2f5bea, #8aa5ff)' };
export const DRUCK = { ink: '#15181d', ink2: '#4a505a', bg: '#ffffff', weich: '#e3f1e8', rot: '#b3261e', wahl: '#2f5bea' };
export const FARBEN = { '': 'Standard', weiss: 'Weiß', blau: 'Blau', gelb: 'Gelb', gruen: 'Grün', rot: 'Rot', lila: 'Lila' };
const TON = { blau: ['#dfe8ff', '#22315e'], gelb: ['#fff0c2', '#46370f'], gruen: ['#d8f0de', '#1c3f29'], rot: ['#fde0da', '#4b221c'], lila: ['#eee0fa', '#3a2850'] };
export const fuell = (n, F, sonst) => (n.farbe === 'weiss' ? F.bg : TON[n.farbe] ? (F === DRUCK ? TON[n.farbe][0] : `light-dark(${TON[n.farbe].join(', ')})`) : sonst);

// ---------------------------------------------------------------- Textmaße (IBM Plex Sans, je 1000 Einheiten)
const W = { ' ': 236, i: 262, l: 285, j: 262, I: 300, f: 330, t: 350, r: 370, '.': 280, ',': 280, ':': 290, ';': 290, '!': 300, "'": 240, '|': 330, '(': 340, ')': 340, '[': 340, ']': 340, '-': 400, m: 890, w: 800, M: 850, W: 940, '@': 950, '%': 900, '↑': 640, '←': 900, '→': 900 };
export const textBreite = (t, px = 14, fett = false) => { let s = 0; for (const c of String(t ?? '')) s += W[c] ?? (/[A-ZÄÖÜ]/.test(c) ? 655 : /\d/.test(c) ? 600 : 570); return (s / 1000) * px * (fett ? 1.06 : 1.02); };
/** Text in Zeilen brechen: eigene Umbrüche bleiben, lange Zeilen werden an Leerzeichen geteilt. */
export function umbruch(t, breite, px = 14, fett = false) {
  const out = [];
  for (const z of String(t ?? '').split('\n')) {
    let a = '';
    for (const w of z.split(' ')) { const n = a ? a + ' ' + w : w; if (a && textBreite(n, px, fett) > breite) { out.push(a); a = w; } else a = n; }
    out.push(a);
  }
  return out;
}
export function zeilen(l, x, y, { px = 14, anker = 'middle', fett, farbe, F, strich, kursiv, hof, abstand = 1.32 } = {}) {
  const h = px * abstand, y0 = y - ((l.length - 1) * h) / 2 + px * 0.35;
  return l.map((t, i) => `<text x="${r1(x)}" y="${r1(y0 + i * h)}" text-anchor="${anker}" font-size="${px}"${fett ? ' font-weight="700"' : ''}${kursiv ? ' font-style="italic"' : ''}${strich ? ' text-decoration="underline"' : ''}${hof ? ` stroke="${F.bg}" stroke-width="5" paint-order="stroke"` : ''} fill="${farbe ?? F.ink}">${esc(t)}</text>`).join('');
}
export const r1 = (x) => Math.round(x * 10) / 10;

// ---------------------------------------------------------------- Knoten
const kasten = (n, F, { rx = 0, fill, sw = 1.6, dash, extra = '' } = {}) => `<rect x="${r1(n.x - n.b / 2)}" y="${r1(n.y - n.h / 2)}" width="${r1(n.b)}" height="${r1(n.h)}" rx="${rx}" fill="${fill ?? fuell(n, F, F.bg)}" stroke="${F.ink}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>${extra}`;
const pfad = (d, F, fill = 'none', sw = 1.6, mehr = '') => `<path d="${d}" fill="${fill}" stroke="${F.ink}" stroke-width="${sw}" ${mehr}/>`;
const masse = (n, o = {}) => { const px = o.px ?? 14, l = umbruch(n.text || o.leer || '', o.max ?? 190, px, o.fett); return { l, tb: Math.max(...l.map((t) => textBreite(t, px, o.fett))), th: l.length * px * 1.32 }; };
/** Zeile eines Klassendiagramms: „static x: int“ wird unterstrichen, „abstract f()“ kursiv. */
export const merkmal = (t) => { const m = t.match(/^(\s*[+\-−#~]?\s*)(?:(static|abstract)\s+)(.*)$/); const s = m ? m[1] + m[3] : t; return { text: s.replace(/^\s*-\s*/, '− ').replace(/^\s*([+#~])\s*/, '$1 '), strich: m?.[2] === 'static', kursiv: m?.[2] === 'abstract' }; };
export const feldText = (f) => `${f.fk ? '↑' : ''}${f.name}`;
const listen = (n) => (n.form === 'klasse' ? [n.attribute, n.methoden] : n.form === 'objekt' ? [n.werte] : []).map((t) => (t ?? '').split('\n').filter((z) => z.trim()).map(merkmal));
const einfach = (o = {}) => ({ masse: (n) => { const m = masse(n, o); return [Math.max(o.b ?? 100, m.tb + (o.px2 ?? 28)), Math.max(o.h ?? 44, m.th + (o.py ?? 20))]; }, ...o });
const mitte = (n, F, o = {}) => { const m = masse(n, o); return zeilen(m.l, n.x + (o.dx ?? 0), n.y + (o.dy ?? 0), { F, ...o }); };
const strichmann = (x, y, F) => `<circle cx="${x}" cy="${y - 25}" r="8" fill="${F.bg}" stroke="${F.ink}" stroke-width="1.6"/>` + pfad(`M${x} ${y - 17}V${y + 6}M${x - 15} ${y - 9}H${x + 15}M${x} ${y + 6}L${x - 12} ${y + 24}M${x} ${y + 6}L${x + 12} ${y + 24}`, F);

export const FORMEN = {
  // ER-Modell
  entitaet: { titel: 'Entität', ...einfach({ fett: true, b: 104, h: 44 }), svg: (n, F) => kasten(n, F, { fill: fuell(n, F, F.weich), rx: 2 }) + (n.schwach ? `<rect x="${n.x - n.b / 2 + 4}" y="${n.y - n.h / 2 + 4}" width="${n.b - 8}" height="${n.h - 8}" fill="none" stroke="${F.ink}" stroke-width="1.3"/>` : '') + mitte(n, F, { fett: true }) },
  beziehung: { titel: 'Beziehung', rand: 'raute', masse: (n) => { const m = masse(n); return [Math.max(110, m.tb * 1.35 + 46), Math.max(60, m.th * 1.5 + 34)]; }, svg: (n, F) => { const r = (d) => `M${n.x - n.b / 2 + d} ${n.y}L${n.x} ${n.y - n.h / 2 + d * 0.6}L${n.x + n.b / 2 - d} ${n.y}L${n.x} ${n.y + n.h / 2 - d * 0.6}z`; return pfad(r(0), F, fuell(n, F, F === DRUCK ? '#fff6dc' : 'light-dark(#fff6dc, #3a3115)')) + (n.schwach ? pfad(r(8), F, 'none', 1.3) : '') + mitte(n, F); } },
  attribut: { titel: 'Attribut', rand: 'ellipse', ...einfach({ b: 84, h: 38, px2: 36, py: 18 }), svg: (n, F) => `<ellipse cx="${n.x}" cy="${n.y}" rx="${n.b / 2}" ry="${n.h / 2}" fill="${fuell(n, F, F.bg)}" stroke="${F.ink}" stroke-width="1.5"${n.abgeleitet ? ' stroke-dasharray="5 4"' : ''}/>` + (n.mehrwertig ? `<ellipse cx="${n.x}" cy="${n.y}" rx="${n.b / 2 - 4}" ry="${n.h / 2 - 4}" fill="none" stroke="${F.ink}" stroke-width="1.2"/>` : '') + mitte(n, F, { strich: n.schluessel }) },
  isa: { titel: 'Ist-ein', mehr: 'Generalisierung', rand: 'raute', fest: true, masse: () => [84, 56], svg: (n, F) => pfad(`M${n.x} ${n.y - 28}L${n.x + 42} ${n.y + 28}H${n.x - 42}z`, F, fuell(n, F, F.bg)) + zeilen([n.text || 'ist ein'], n.x, n.y + 14, { F, px: 13 }) },
  // Tabellen
  tabelle: {
    titel: 'Relation',
    masse: (n) => { const l = n.felder ?? [], tb = (f) => textBreite(feldText(f)) + (f.typ ? textBreite(f.typ, 13) + 22 : 0); return [Math.max(130, textBreite(n.text, 14, true) + 28, ...l.map((f) => tb(f) + 28)), 32 + Math.max(1, l.length) * 23 + 6]; },
    svg: (n, F) => { const x = n.x - n.b / 2, y = n.y - n.h / 2; return kasten(n, F, { rx: 3 }) + pfad(`M${x} ${y + 32}V${y + 3}a3 3 0 0 1 3-3h${n.b - 6}a3 3 0 0 1 3 3V${y + 32}z`, F, fuell({ farbe: n.farbe }, F, F.weich)) + zeilen([n.text], n.x, y + 16, { F, fett: true }) + (n.felder ?? []).map((f, i) => { const zy = y + 32 + 3 + i * 23 + 11.5; return zeilen([feldText(f)], x + 12, zy, { F, anker: 'start', strich: f.pk }) + (f.typ ? zeilen([f.typ], x + n.b - 12, zy, { F, anker: 'end', px: 13, farbe: F.ink2 }) : ''); }).join(''); },
  },
  // UML
  klasse: {
    titel: 'Klasse', masse: (n) => masseKlasse(n),
    svg: (n, F) => svgKlasse(n, F),
  },
  objekt: { titel: 'Objekt', masse: (n) => masseKlasse(n), svg: (n, F) => svgKlasse(n, F) },
  akteur: { titel: 'Akteur', masse: (n) => [Math.max(50, textBreite(n.text) + 8), 84], svg: (n, F) => strichmann(n.x, n.y - 8, F) + zeilen([n.text], n.x, n.y + 32, { F }) },
  fall: { titel: 'Anwendungsfall', rand: 'ellipse', masse: (n) => { const m = masse(n, { max: 150 }); return [Math.max(130, m.tb * 1.25 + 34), Math.max(52, m.th * 1.35 + 22)]; }, svg: (n, F) => `<ellipse cx="${n.x}" cy="${n.y}" rx="${n.b / 2}" ry="${n.h / 2}" fill="${fuell(n, F, F.weich)}" stroke="${F.ink}" stroke-width="1.6"/>` + mitte(n, F, { max: 150 }) },
  bereich: { titel: 'Rahmen', behaelter: true, groesse: [320, 240], masse: () => [320, 240], svg: (n, F) => `<rect x="${n.x - n.b / 2}" y="${n.y - n.h / 2}" width="${n.b}" height="${n.h}" rx="4" fill="${fuell(n, F, 'none')}" stroke="${F.ink}" stroke-width="1.5"/>` + zeilen([n.text], n.x, n.y - n.h / 2 + 17, { F, fett: true }) },
  bahn: { titel: 'Verantwortungsbereich', behaelter: true, groesse: [220, 420], masse: () => [220, 420], svg: (n, F) => { const x = n.x - n.b / 2, y = n.y - n.h / 2; return `<rect x="${x}" y="${y}" width="${n.b}" height="${n.h}" fill="${fuell(n, F, 'none')}" stroke="${F.ink}" stroke-width="1.4"/>` + pfad(`M${x} ${y + 32}h${n.b}`, F, 'none', 1.4) + zeilen([n.text], n.x, y + 16, { F, fett: true }); } },
  start: { titel: 'Start', rand: 'ellipse', fest: true, masse: () => [24, 24], svg: (n, F) => `<circle cx="${n.x}" cy="${n.y}" r="12" fill="${F.ink}"/>` },
  ende: { titel: 'Ende', rand: 'ellipse', fest: true, masse: () => [30, 30], svg: (n, F) => `<circle cx="${n.x}" cy="${n.y}" r="14" fill="${F.bg}" stroke="${F.ink}" stroke-width="1.8"/><circle cx="${n.x}" cy="${n.y}" r="8.5" fill="${F.ink}"/>` },
  aktion: { titel: 'Aktion', ...einfach({ b: 120, h: 44, px2: 36 }), svg: (n, F) => kasten(n, F, { rx: 14, fill: fuell(n, F, F.weich) }) + mitte(n, F) },
  entscheidung: { titel: 'Entscheidung', rand: 'raute', masse: (n) => { if (!n.text) return [48, 48]; const m = masse(n, { max: 140 }); return [m.tb * 1.4 + 56, m.th * 1.6 + 36]; }, svg: (n, F) => raute(n, F) + mitte(n, F, { max: 140 }) },
  balken: { titel: 'Gabelung', fest: true, groesse: [150, 8], masse: () => [150, 8], svg: (n, F) => `<rect x="${n.x - n.b / 2}" y="${n.y - n.h / 2}" width="${n.b}" height="${n.h}" rx="2" fill="${F.ink}"/>` },
  zustand: { titel: 'Zustand', masse: (n) => { const m = masse(n), l = (n.innen ?? '').split('\n').filter(Boolean); return [Math.max(110, m.tb + 36, ...l.map((t) => textBreite(t, 13) + 28)), Math.max(46, m.th + 22) + (l.length ? l.length * 19 + 8 : 0)]; }, svg: (n, F) => { const l = (n.innen ?? '').split('\n').filter(Boolean), y = n.y - n.h / 2, kopf = l.length ? n.h - l.length * 19 - 8 : n.h; return kasten(n, F, { rx: 14, fill: fuell(n, F, F.weich) }) + mitte(n, F, { dy: kopf / 2 - n.h / 2, fett: true }) + (l.length ? pfad(`M${n.x - n.b / 2} ${y + kopf}h${n.b}`, F, 'none', 1.3) + l.map((t, i) => zeilen([t], n.x - n.b / 2 + 14, y + kopf + 13 + i * 19, { F, anker: 'start', px: 13 })).join('') : ''); } },
  // Programmablaufplan (DIN 66001)
  grenze: { titel: 'Start/Ende', ...einfach({ b: 110, h: 40, px2: 44 }), svg: (n, F) => kasten(n, F, { rx: n.h / 2, fill: fuell(n, F, F.weich) }) + mitte(n, F) },
  anweisung: { titel: 'Anweisung', ...einfach({ b: 130, h: 44 }), svg: (n, F) => kasten(n, F) + mitte(n, F) },
  verzweigung: { titel: 'Verzweigung', rand: 'raute', masse: (n) => { const m = masse(n, { max: 140 }); return [Math.max(130, m.tb * 1.4 + 56), Math.max(70, m.th * 1.6 + 38)]; }, svg: (n, F) => raute(n, F) + mitte(n, F, { max: 140 }) },
  einaus: { titel: 'Ein-/Ausgabe', ...einfach({ b: 140, h: 44, px2: 56 }), svg: (n, F) => { const x = n.x - n.b / 2, y = n.y - n.h / 2; return pfad(`M${x + 16} ${y}H${x + n.b}L${x + n.b - 16} ${y + n.h}H${x}z`, F, fuell(n, F, F.bg)) + mitte(n, F); } },
  unterprogramm: { titel: 'Unterprogramm', ...einfach({ b: 140, h: 44, px2: 48 }), svg: (n, F) => kasten(n, F) + pfad(`M${n.x - n.b / 2 + 10} ${n.y - n.h / 2}v${n.h}M${n.x + n.b / 2 - 10} ${n.y - n.h / 2}v${n.h}`, F, 'none', 1.4) + mitte(n, F) },
  verbinder: { titel: 'Übergangsstelle', rand: 'ellipse', masse: (n) => [Math.max(32, textBreite(n.text) + 16), Math.max(32, textBreite(n.text) + 16)], svg: (n, F) => `<circle cx="${n.x}" cy="${n.y}" r="${n.b / 2}" fill="${fuell(n, F, F.bg)}" stroke="${F.ink}" stroke-width="1.6"/>` + mitte(n, F) },
  // Bäume, Netzplan, Mindmap
  kreis: { titel: 'Knoten', rand: 'ellipse', masse: (n) => { const d = Math.max(42, textBreite(n.text, 15) + 20); return [d, d]; }, svg: (n, F) => `<circle cx="${n.x}" cy="${n.y}" r="${n.b / 2}" fill="${fuell(n, F, F.weich)}" stroke="${F.ink}" stroke-width="1.6"/>` + zeilen([n.text], n.x, n.y, { F, px: 15 }) },
  blatt: { titel: 'Blatt', ...einfach({ b: 60, h: 36, px2: 24, py: 16 }), svg: (n, F) => kasten(n, F, { rx: 3 }) + mitte(n, F) },
  paket: { titel: 'Arbeitspaket', masse: (n) => { const m = masse(n, { max: 180, fett: true }); return [Math.max(144, m.tb + 24), 54 + Math.max(26, m.th + 10)]; }, svg: (n, F) => svgPaket(n, F) },
  thema: { titel: 'Thema', masse: (n) => { const m = masse(n, { max: 170, px: n.haupt ? 17 : 14, fett: n.haupt }); return [m.tb + (n.haupt ? 44 : 26), m.th + (n.haupt ? 28 : 14)]; }, svg: (n, F) => kasten(n, F, { rx: n.haupt ? 24 : 8, fill: fuell(n, F, n.haupt ? F.weich : F.bg), sw: n.haupt ? 2.2 : 1.4 }) + mitte(n, F, { max: 170, px: n.haupt ? 17 : 14, fett: n.haupt }) },
  // Freie Formen
  rechteck: { titel: 'Rechteck', ...einfach({ b: 110, h: 50 }), svg: (n, F) => kasten(n, F) + mitte(n, F) },
  rund: { titel: 'Abgerundet', ...einfach({ b: 110, h: 50 }), svg: (n, F) => kasten(n, F, { rx: 12 }) + mitte(n, F) },
  ellipse: { titel: 'Ellipse', rand: 'ellipse', ...einfach({ b: 110, h: 56, px2: 40, py: 28 }), svg: (n, F) => `<ellipse cx="${n.x}" cy="${n.y}" rx="${n.b / 2}" ry="${n.h / 2}" fill="${fuell(n, F, F.bg)}" stroke="${F.ink}" stroke-width="1.6"/>` + mitte(n, F) },
  raute: { titel: 'Raute', rand: 'raute', masse: (n) => { const m = masse(n, { max: 140 }); return [Math.max(110, m.tb * 1.4 + 56), Math.max(64, m.th * 1.6 + 36)]; }, svg: (n, F) => raute(n, F) + mitte(n, F, { max: 140 }) },
  speicher: { titel: 'Speicher', masse: (n) => { const m = masse(n, { max: 150 }); return [Math.max(100, m.tb + 28), Math.max(70, m.th + 46)]; }, svg: (n, F) => { const x = n.x - n.b / 2, y = n.y - n.h / 2 + 10, h = n.h - 20; return pfad(`M${x} ${y}v${h}a${n.b / 2} 10 0 0 0 ${n.b} 0v${-h}`, F, fuell(n, F, F.bg)) + `<ellipse cx="${n.x}" cy="${y}" rx="${n.b / 2}" ry="10" fill="${fuell(n, F, F.bg)}" stroke="${F.ink}" stroke-width="1.6"/>` + mitte(n, F, { max: 150, dy: 8 }); } },
  text: { titel: 'Text', masse: (n) => { const m = masse(n, { max: 320, leer: 'Text' }); return [m.tb + 10, m.th + 6]; }, svg: (n, F) => mitte(n, F, { max: 320, leer: 'Text' }) },
  notiz: { titel: 'Notiz', ...einfach({ b: 110, h: 50, px2: 30, py: 24, max: 200 }), svg: (n, F) => { const x = n.x - n.b / 2, y = n.y - n.h / 2; return pfad(`M${x} ${y}h${n.b - 13}l13 13v${n.h - 13}h${-n.b}z`, F, fuell(n, F, F === DRUCK ? '#fff6dc' : 'light-dark(#fff6dc, #3a3115)'), 1.3) + pfad(`M${x + n.b - 13} ${y}v13h13`, F, 'none', 1.3) + mitte(n, F, { max: 200 }); } },
};
const raute = (n, F) => pfad(`M${n.x - n.b / 2} ${n.y}L${n.x} ${n.y - n.h / 2}L${n.x + n.b / 2} ${n.y}L${n.x} ${n.y + n.h / 2}z`, F, fuell(n, F, F === DRUCK ? '#fff6dc' : 'light-dark(#fff6dc, #3a3115)'));
const Z = 20;
const kopfH = (n) => (n.stereotyp === 'interface' || n.stereotyp === 'abstrakt' ? 50 : 34);
function masseKlasse(n) { const l = listen(n); return [Math.max(120, textBreite(n.text, 15, true) + 32, ...l.flat().map((z) => textBreite(z.text) + 26)), kopfH(n) + l.reduce((s, t) => s + (t.length ? t.length * Z + 10 : 16), 0)]; }
function svgKlasse(n, F) {
  const l = listen(n), x = n.x - n.b / 2; let y = n.y - n.h / 2, o = kasten(n, F);
  o += pfad(`M${x} ${y}h${n.b}v${kopfH(n)}h${-n.b}z`, F, fuell(n, F, F.weich));
  if (n.stereotyp) o += zeilen([n.stereotyp === 'interface' ? '«interface»' : '{abstract}'], n.x, y + 14, { F, px: 13 });
  o += zeilen([n.text], n.x, y + kopfH(n) - 17, { F, px: 15, fett: true, strich: n.form === 'objekt', kursiv: n.stereotyp === 'abstrakt' });
  y += kopfH(n);
  l.forEach((t, i) => { if (i) o += pfad(`M${x} ${y}h${n.b}`, F); t.forEach((z, k) => { o += zeilen([z.text], x + 11, y + 5 + k * Z + Z / 2, { F, anker: 'start', strich: z.strich, kursiv: z.kursiv }); }); y += t.length ? t.length * Z + 10 : 16; });
  return o;
}
function svgPaket(n, F) {
  const x = n.x - n.b / 2, y = n.y - n.h / 2, w = n.b / 3, c = n.netz, S = c?.kritisch ? F.rot : F.ink, t = (s, i, zy, fett) => zeilen([s], x + w * (i + 0.5), zy, { F, px: 13, fett });
  const wert = (k) => (c ? c[k] : '');
  return `<rect x="${x}" y="${y}" width="${n.b}" height="${n.h}" fill="${fuell(n, F, F.bg)}" stroke="${S}" stroke-width="${c?.kritisch ? 2.6 : 1.6}"/>` + `<path d="M${x} ${y + 27}h${n.b}M${x} ${y + n.h - 27}h${n.b}${[1, 2].map((i) => `M${x + w * i} ${y}v27M${x + w * i} ${y + n.h - 27}v27`).join('')}" fill="none" stroke="${S}" stroke-width="1.2"/>`
    + t(wert('FA'), 0, y + 13.5) + t(String(n.dauer ?? ''), 1, y + 13.5, true) + t(wert('FE'), 2, y + 13.5) + mitte(n, F, { max: 180, fett: true }) + t(wert('SA'), 0, y + n.h - 13.5) + t(wert('GP'), 1, y + n.h - 13.5) + t(wert('SE'), 2, y + n.h - 13.5);
}
/** Knoten mit fertiger Breite und Höhe. */
export function mitMass(n) { const f = FORMEN[n.form] ?? FORMEN.rechteck, [b, h] = f.masse(n); return { ...n, b: f.groesse ? n.b ?? b : Math.max(b, n.b ?? 0), h: f.groesse ? n.h ?? h : Math.max(h, n.h ?? 0) }; }

// ---------------------------------------------------------------- Verbindungen
const RICHT = { o: [0, -1], u: [0, 1], l: [-1, 0], r: [1, 0] };
export const seiteBei = (n, p) => { const dx = (p.x - n.x) / (n.b / 2), dy = (p.y - n.y) / (n.h / 2); return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'u' : 'o'; };
const amRand = (n, [zx, zy]) => {
  const dx = zx - n.x, dy = zy - n.y; if (!dx && !dy) return [n.x, n.y];
  const a = n.b / 2, b = n.h / 2, r = FORMEN[n.form]?.rand;
  const f = r === 'ellipse' ? 1 / Math.hypot(dx / a, dy / b) : r === 'raute' ? 1 / (Math.abs(dx) / a + Math.abs(dy) / b) : Math.min(dx ? a / Math.abs(dx) : 1e9, dy ? b / Math.abs(dy) : 1e9);
  return [n.x + dx * f, n.y + dy * f];
};
export function autoSeiten(a, b) {
  const vx = Math.max(b.x - b.b / 2 - (a.x + a.b / 2), a.x - a.b / 2 - (b.x + b.b / 2)), vy = Math.max(b.y - b.h / 2 - (a.y + a.h / 2), a.y - a.h / 2 - (b.y + b.h / 2));
  return vy >= vx ? (b.y > a.y ? ['u', 'o'] : ['o', 'u']) : b.x > a.x ? ['r', 'l'] : ['l', 'r'];
}
/** Rechtwinkliger Weg zwischen zwei Anschlüssen; versatz verschiebt das mittlere Stück. */
function eckig(p, sp, q, sq, versatz = 0, luft = 20) {
  const [dx, dy] = RICHT[sp], [ex, ey] = RICHT[sq], waag = !!dx, waagq = !!ex;
  if (!waag) { const t = ([x, y]) => [y, x], T = { o: 'l', u: 'r', l: 'o', r: 'u' }; return eckig(t(p), T[sp], t(q), T[sq], versatz, luft).map(t); }
  const a = [p[0] + dx * luft, p[1]], b = [q[0] + ex * luft, q[1] + ey * luft];
  if (waagq) {
    if (dx === -ex) {
      if ((b[0] - a[0]) * dx >= -2 * luft + 6) { if (Math.abs(p[1] - q[1]) < 0.6) return [p, q]; const m = (p[0] + q[0]) / 2 + versatz; return [p, [m, p[1]], [m, q[1]], q]; }
      const m = (p[1] + q[1]) / 2 + versatz; return [p, a, [a[0], m], [b[0], m], b, q];
    }
    const m = (dx > 0 ? Math.max(a[0], b[0]) : Math.min(a[0], b[0])) + versatz; return [p, [m, p[1]], [m, q[1]], q];
  }
  if ((q[0] - p[0]) * dx > 6 && (p[1] - q[1]) * ey > 6) return [p, [q[0], p[1]], q];
  const m = a[0] + versatz; return [p, [m, p[1]], [m, b[1]], [q[0], b[1]], q];
}
const rundPfad = (pts, r = 6) => { let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`; for (let i = 1; i < pts.length - 1; i++) { const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, k = Math.min(r, l1 / 2, l2 / 2); d += `L${r1(b[0] + ((a[0] - b[0]) / l1) * k)} ${r1(b[1] + ((a[1] - b[1]) / l1) * k)}Q${r1(b[0])} ${r1(b[1])} ${r1(b[0] + ((c[0] - b[0]) / l2) * k)} ${r1(b[1] + ((c[1] - b[1]) / l2) * k)}`; } const z = pts.at(-1); return d + `L${r1(z[0])} ${r1(z[1])}`; };

/** Alle Wege eines Blatts: Map Kante -> { pts, d, mitte, von: [Punkt, Winkel], nach: [Punkt, Winkel] } */
export function wege(kn, kanten, linie) {
  const N = new Map(kn.map((n) => [n.id, n])), out = new Map(), auf = new Map();
  const L = kanten.filter((k) => N.has(k.von) && N.has(k.nach)), stil = (k) => k.linie ?? linie;
  const seiten = new Map();
  for (const k of L) if (stil(k) === 'eckig' && k.von !== k.nach) {
    const a = N.get(k.von), b = N.get(k.nach), [s, t] = autoSeiten(a, b), sv = k.sv ?? s, sn = k.sn ?? (k.sv && !k.sn ? (sv === s ? t : besteSeite(a, sv, b)) : t);
    seiten.set(k, [sv, sn]);
    for (const [n, se, g, e] of [[a, sv, b, 'von'], [b, sn, a, 'nach']]) { const q = n.id + se; if (!auf.has(q)) auf.set(q, []); auf.get(q).push({ k, e, g }); }
  }
  const spitz = (n) => ['raute', 'ellipse'].includes(FORMEN[n.form]?.rand) || n.form === 'verzweigung';
  const ort = (n, se, k, e, wunsch) => {
    const l = auf.get(n.id + se), q = RICHT[se][0] ? 'y' : 'x', halb = (q === 'x' ? n.b : n.h) / 2; let v = n[q];
    if (!spitz(n)) { if (l.length > 1) { l.sort((p, r) => p.g[q] - r.g[q]); const i = l.findIndex((z) => z.k === k && z.e === e); v = n[q] + ((i + 1) / (l.length + 1) - 0.5) * 2 * halb; } else if (wunsch !== undefined && Math.abs(wunsch - n[q]) < halb - 8) v = wunsch; }
    return RICHT[se][0] ? [n.x + (RICHT[se][0] * n.b) / 2, v] : [v, n.y + (RICHT[se][1] * n.h) / 2];
  };
  const paare = new Map(); for (const k of L) { const q = [k.von, k.nach].sort().join('|'); if (!paare.has(q)) paare.set(q, []); paare.get(q).push(k); }
  for (const k of L) {
    const a = N.get(k.von), b = N.get(k.nach); let pts, d;
    if (a === b) { const l = paare.get([a.id, a.id].join('|')), i = l.indexOf(k), w = 26 + i * 16; pts = [[a.x + a.b / 2, a.y - a.h / 4], [a.x + a.b / 2 + w, a.y - a.h / 4], [a.x + a.b / 2 + w, a.y - a.h / 2 - w], [a.x + a.b / 5, a.y - a.h / 2 - w], [a.x + a.b / 5, a.y - a.h / 2]]; if (spitz(a)) { pts[0] = [a.x + a.b / 2, a.y]; pts[1][1] = a.y; pts[3][0] = pts[4][0] = a.x; } d = rundPfad(pts, 10); } else if (stil(k) === 'eckig') {
      const [sv, sn] = seiten.get(k), q = RICHT[sv][0] ? 'y' : 'x', gleich = !!RICHT[sv][0] === !!RICHT[sn][0];
      let p = ort(a, sv, k, 'von', gleich ? b[q] : undefined), z = ort(b, sn, k, 'nach', gleich ? p[q === 'x' ? 0 : 1] : undefined);
      if (gleich) { const nur = auf.get(a.id + sv).length === 1; if (nur) p = ort(a, sv, k, 'von', z[q === 'x' ? 0 : 1]); }
      pts = eckig(p, sv, z, sn, k.m ?? 0); d = rundPfad(pts);
    } else if (stil(k) === 'mind') {
      const s = b.x >= a.x ? 1 : -1, p = [a.x + (s * a.b) / 2, a.y], z = [b.x - (s * b.b) / 2, b.y], m = (p[0] + z[0]) / 2; pts = [p, z]; d = `M${r1(p[0])} ${r1(p[1])}C${r1(m)} ${r1(p[1])} ${r1(m)} ${r1(z[1])} ${r1(z[0])} ${r1(z[1])}`;
    } else {
      const l = paare.get([a.id, b.id].sort().join('|')), i = l.indexOf(k), biege = (l.length > 1 ? (i - (l.length - 1) / 2) * 56 : 0) * (a.id < b.id ? 1 : -1) + (k.m ?? 0);
      if (!biege) { pts = [amRand(a, [b.x, b.y]), amRand(b, [a.x, a.y])]; d = `M${pts.map((p) => p.map(r1).join(' ')).join('L')}`; } else {
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1, c = [(a.x + b.x) / 2 - ((b.y - a.y) / len) * biege * 2, (a.y + b.y) / 2 + ((b.x - a.x) / len) * biege * 2], p = amRand(a, c), z = amRand(b, c);
        pts = [p, [(p[0] + 2 * c[0] + z[0]) / 4, (p[1] + 2 * c[1] + z[1]) / 4], z]; pts.kurve = c; d = `M${p.map(r1).join(' ')}Q${c.map(r1).join(' ')} ${z.map(r1).join(' ')}`;
      }
    }
    const K = pts.kurve, w = (p, q) => Math.atan2(p[1] - q[1], p[0] - q[0]), mind = stil(k) === 'mind';
    let m, quer = false;
    if (K) m = pts[1]; else { let best = -1; for (let i = 0; i + 1 < pts.length; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) + (pts[i][1] === pts[i + 1][1] ? 0.5 : 0); if (l > best) { best = l; m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; quer = Math.abs(pts[i][0] - pts[i + 1][0]) < Math.abs(pts[i][1] - pts[i + 1][1]); } } }
    out.set(k, { pts, d, mitte: m, senkrecht: quer, von: [pts[0], mind ? 0 : w(pts[0], K ?? pts[1])], nach: [pts.at(-1), mind ? 0 : w(pts.at(-1), K ?? pts.at(-2))] });
  }
  return out;
}
const besteSeite = (a, sv, b) => { if (RICHT[sv][0] ? Math.abs(a.x - b.x) < (a.b + b.b) / 2 : Math.abs(a.y - b.y) < (a.h + b.h) / 2) return sv; const [dx, dy] = RICHT[sv], p = { x: a.x + dx * (a.b / 2 + 30), y: a.y + dy * (a.h / 2 + 30) }; return seiteBei(b, p); };

const SPITZEN = {
  pfeil: (S) => ['M0 0L-11 -5L-11 5z', S.ink, 9], offen: () => ['M-11 -6L0 0L-11 6', 'none', 0], dreieck: (S) => ['M0 0L-15 -9L-15 9z', S.bg, 15], raute: (S) => ['M0 0L-11 -6L-22 0L-11 6z', S.bg, 22], vollraute: (S) => ['M0 0L-11 -6L-22 0L-11 6z', S.ink, 22],
  kraehe: () => ['M-14 0L0 -7M-14 0L0 7', 'none', 0], eins: () => ['M-9 -7V7M-14 -7V7', 'none', 0],
};
/** Eine Verbindung zeichnen. art: { dash, von, nach } mit Namen aus SPITZEN. */
export function kante(k, w, art, F, { wahl = false, px = 14 } = {}) {
  const S = wahl ? { ...F, ink: F.wahl } : k.rot ? { ...F, ink: F.rot } : F; let o = '';
  const spitze = (name, [p, winkel]) => { if (!name) return ''; const [d, f] = SPITZEN[name](S); return `<path d="${d}" transform="translate(${r1(p[0])} ${r1(p[1])}) rotate(${r1((winkel * 180) / Math.PI)})" fill="${f}" stroke="${S.ink}" stroke-width="1.6" stroke-linejoin="round"/>`; };
  o += `<path d="${w.d}" fill="none" stroke="${S.ink}" stroke-width="${wahl || k.rot ? 2.6 : 1.6}"${art.dash ? ' stroke-dasharray="7 5"' : ''} stroke-linejoin="round"/>` + spitze(art.von, w.von) + spitze(art.nach, w.nach);
  const schild = (t, x, y, anker = 'middle', fett) => (t ? `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${anker}" font-size="${px}"${fett ? ' font-weight="700"' : ''} fill="${S.ink}" stroke="${F.bg}" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${esc(t)}</text>` : '');
  const text = [art.stereo, k.text].filter(Boolean).join(' ');
  if (text) { const l = text.split('\n'); if (art.amEnde) { /* ER-Modell: an der Entität */ } else l.forEach((t, i) => { const [x, y] = w.mitte; o += w.senkrecht ? schild(t, x + 9, y + 5 + (i - (l.length - 1) / 2) * 18, 'start') : schild(t, x, y - 8 - (l.length - 1 - i) * 18); }); }
  const amEnde = (t, [p, wi], zurueck) => { if (!t) return ''; const c = Math.cos(wi), s = Math.sin(wi), waag = Math.abs(c) > Math.abs(s); if (waag) return schild(t, p[0] - c * (zurueck + 6), p[1] - s * (zurueck + 6) - 8, c > 0 ? 'end' : 'start', art.fett); return schild(t, p[0] - c * (zurueck + 14) + 9, p[1] - s * (zurueck + 14) + 5 - (s > 0 ? 6 : -4), 'start', art.fett); };
  const lang = (n) => (n ? SPITZEN[n](S)[2] : 0);
  return o + amEnde(k.va, w.von, lang(art.von)) + amEnde(k.vb, w.nach, lang(art.nach));
}
