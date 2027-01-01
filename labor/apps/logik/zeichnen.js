// Schaltungen als SVG-Text zeichnen. t.x/t.y ist die linke obere Ecke des Bauteils, das Raster hat 10 Einheiten.
import { esc } from '../../js/kern.js';
import { ARTEN, einNamen, ausNamen, zahl, segmente, Lauf } from './modell.js';

const INK = 'var(--ink,#15181d)', BG = 'var(--bg,#fff)', AN = 'light-dark(#e04a1c,#ff7a4f)', AUS = 'light-dark(#9aa0a8,#737b88)', WAHL = '#2a50d8';
const SCHRIFT = 'font-family="IBM Plex Sans, Plex, sans-serif"';
export const LED = { rot: '#ef3b24', gelb: '#ffc629', gruen: '#27b04b', blau: '#3b6cf6' };

/** Maße und Anschlüsse: { b, h, ein: [[x,y]], aus: [[x,y]] } relativ zur Ecke */
export function form(t, s) {
  const reihe = (n, hoch, x) => Array.from({ length: n }, (_, i) => [x, Math.round((hoch / 2 + (i - (n - 1) / 2) * 20) / 5) * 5]);
  switch (t.art) {
    case 'schalter': case 'taster': case 'takt': return { b: 50, h: 30, ein: [], aus: [[60, 15]] };
    case 'eins': case 'null': return { b: 30, h: 30, ein: [], aus: [[40, 15]] };
    case 'led': return { b: 30, h: 30, ein: [[-10, 15]], aus: [] };
    case 'text': return { b: Math.max(20, [...(t.name || 'Text')].length * 8.5), h: 24, ein: [], aus: [] };
    case 'anzeige': return { b: 60, h: 90, ein: reihe(4, 90, -10), aus: [] };
    case 'segment': return { b: 80, h: 150, ein: reihe(7, 150, -10), aus: [] };
  }
  const e = einNamen(t, s).length, a = ausNamen(t, s).length, n = Math.max(e, a);
  const block = ARTEN[t.art].gruppe !== 'Gatter', hoch = Math.max(block ? 60 : 40, n * 20 + (block ? 20 : 0)), b = t.art === 'modul' ? Math.max(80, 30 + [...t.modul].length * 9) : block ? (t.art === 'dek' ? 90 : 70) : 50;
  return { b, h: hoch, ein: reihe(e, hoch, -10), aus: a === 1 ? [[b + 10, hoch / 2]] : reihe(a, hoch, b + 10) };
}
export function pin(t, s, aus, i) { const f = form(t, s), p = (aus ? f.aus : f.ein)[i]; return p && [t.x + p[0], t.y + p[1]]; }

/** Rechtwinkliger Draht. knick: waagerechte Lage der Senkrechten (0…1), von Hand verschiebbar. */
export function draht(s, d) {
  const v = s.teile.find((t) => t.id === d.von[0]), n = s.teile.find((t) => t.id === d.nach[0]);
  if (!v || !n) return null;
  const a = pin(v, s, true, d.von[1]), b = pin(n, s, false, d.nach[1]);
  if (!a || !b) return null;
  if (b[0] >= a[0] + 10) {
    if (a[1] === b[1]) return [a, b];
    const z = einNamen(n, s).length, auto = b[0] - Math.min((b[0] - a[0]) / 2, 15 + (a[1] < b[1] ? d.nach[1] : z - 1 - d.nach[1]) * 10);
    const x = Math.round(d.knick === undefined ? auto : a[0] + (b[0] - a[0]) * d.knick);
    return [a, [x, a[1]], [x, b[1]], b];
  }
  const fv = form(v, s), fn = form(n, s), unten = a[1] + b[1] > v.y + fv.h / 2 + n.y + fn.h / 2, y = unten ? Math.max(v.y + fv.h, n.y + fn.h) + 15 : Math.min(v.y, n.y) - 15;
  const zwischen = v.y + fv.h + 14 < n.y ? (v.y + fv.h + n.y) / 2 : n.y + fn.h + 14 < v.y ? (n.y + fn.h + v.y) / 2 : y;
  return [a, [a[0] + 15, a[1]], [a[0] + 15, zwischen], [b[0] - 15, zwischen], [b[0] - 15, b[1]], b];
}

const ANSI = {
  and: (b, h) => `M0 0H${b / 2}A${b / 2} ${h / 2} 0 0 1 ${b / 2} ${h}H0Z`,
  or: (b, h) => `M-3 0Q${b * 0.6} 0 ${b} ${h / 2}Q${b * 0.6} ${h} -3 ${h}Q12 ${h / 2} -3 0Z`,
  not: (b, h) => `M0 0L${b} ${h / 2}L0 ${h}Z`,
};
const segPfad = [[1, 0, 1], [2, 0, 0], [2, 1, 0], [1, 2, 1], [0, 1, 0], [0, 0, 0], [1, 1, 1]]; // a…g: Spalte, Zeile, waagerecht
function siebenSegment(an, x, y, k) {
  return an.map((e, i) => { const [sp, z, w] = segPfad[i], f = e ? '#ff4a2b' : '#3b2320'; return w ? `<rect x="${x + 4 * k}" y="${y + z * 17 * k - (z === 0 ? 0 : 0)}" width="${14 * k}" height="${3.6 * k}" rx="${1.6 * k}" fill="${f}"/>` : `<rect x="${x + (sp ? 18.4 : 0) * k}" y="${y + (z * 17 + 3.2) * k}" width="${3.6 * k}" height="${14.2 * k}" rx="${1.6 * k}" fill="${f}"/>`; }).join('');
}

export function teil(t, s, lauf, { gewaehlt = false, ansi = false } = {}) {
  const f = form(t, s), a = ARTEN[t.art], rand = gewaehlt ? WAHL : INK, sw = gewaehlt ? 3 : 1.8, e = lauf?.eingaenge(t) ?? [];
  const o = [], txt = (x, y, w, g = 14, m = 'middle', mehr = '') => o.push(`<text x="${x}" y="${y}" text-anchor="${m}" ${SCHRIFT} font-size="${g}" font-weight="600" fill="${INK}" ${mehr}>${esc(w)}</text>`);
  const box = (fill = BG, rx = 2) => o.push(`<rect width="${f.b}" height="${f.h}" rx="${rx}" fill="${fill}" stroke="${rand}" stroke-width="${sw}"/>`);
  f.ein.forEach(([x, y], i) => { const w = lauf ? e[i] !== !!t.inv?.[i] : false; o.push(`<path d="M${x} ${y}H0" stroke="${w ? AN : AUS}" stroke-width="${w ? 3 : 2}"/>`); });
  f.aus.forEach(([x, y], i) => { const w = lauf?.wert(t.id, i); o.push(`<path d="M${f.b} ${y}H${x}" stroke="${w ? AN : AUS}" stroke-width="${w ? 3 : 2}"/>`); });
  if (t.art === 'schalter') { box(t.an ? AN : BG, 15); o.push(`<circle cx="${t.an ? 35 : 15}" cy="15" r="10" fill="${t.an ? '#fff' : AUS}"/>`); txt(t.an ? 17 : 34, 20, t.an ? '1' : '0', 14, 'middle', t.an ? 'style="fill:#fff"' : ''); } else if (t.art === 'taster') { box(BG, 5); o.push(`<circle cx="25" cy="15" r="10" fill="${t.an ? AN : AUS}"/>`); } else if (t.art === 'takt') { box(t.an ? AN : BG, 5); o.push(`<path d="M9 21V9H19V21H29V9H39V21" fill="none" stroke="${t.an ? '#fff' : INK}" stroke-width="2"/>`); } else if (t.art === 'eins' || t.art === 'null') { box(BG, 5); txt(15, 20, t.art === 'eins' ? '1' : '0', 16); } else if (t.art === 'led') { const an = e[0], fa = LED[t.farbe] ?? LED.rot; if (an) o.push(`<circle cx="15" cy="15" r="23" fill="${fa}" opacity=".28"/>`); o.push(`<circle cx="15" cy="15" r="14" fill="${an ? fa : BG}" stroke="${rand}" stroke-width="${sw}"/>`); if (!an) o.push(`<circle cx="15" cy="15" r="8" fill="${fa}" opacity=".3"/>`); } else if (t.art === 'text') { if (gewaehlt) o.push(`<rect x="-4" width="${f.b + 8}" height="${f.h}" fill="none" stroke="${WAHL}" stroke-width="2"/>`); else o.push(`<rect x="-4" width="${f.b + 8}" height="${f.h}" fill="transparent"/>`); txt(0, 17, t.name || 'Text', 15, 'start'); } else if (t.art === 'anzeige') { box('#1d1210', 5); o.push(siebenSegment(segmente(zahl(e)), 19, 16, 1.35)); } else if (t.art === 'segment') { box('#1d1210', 5); o.push(siebenSegment(e, 26, 40, 1.75)); } else if (a.gruppe === 'Gatter') {
    const g = { nand: 'and', nor: 'or', xnor: 'or', xor: 'or' }[t.art] ?? t.art;
    if (ansi) { o.push(`<path d="${ANSI[g](f.b, f.h)}" fill="${BG}" stroke="${rand}" stroke-width="${sw}"/>`); if (t.art === 'xor' || t.art === 'xnor') o.push(`<path d="M-9 0Q6 ${f.h / 2} -9 ${f.h}" fill="none" stroke="${rand}" stroke-width="${sw}"/>`); } else { box(); txt(f.b / 2, 21, a.zeichen, 17); }
    if (a.neg) o.push(`<circle cx="${f.b + 4}" cy="${f.h / 2}" r="4.5" fill="${BG}" stroke="${rand}" stroke-width="1.8"/>`);
  } else {
    box(); txt(f.b / 2, t.art === 'modul' ? 15 : 14, t.modul ?? a.zeichen, 13);
    einNamen(t, s).forEach((n, i) => { const y = f.ein[i][1]; if (a.takt === i) { o.push(`<path d="M0 ${y - 6}L10 ${y}L0 ${y + 6}" fill="none" stroke="${INK}" stroke-width="1.6"/>`); txt(14, y + 5, n, 13, 'start'); } else txt(6, y + 5, n, 13, 'start'); });
    ausNamen(t, s).forEach((n, i) => txt(f.b - 6, f.aus[i][1] + 5, n, 13, 'end'));
  }
  (t.inv ?? []).forEach((v, i) => { if (v && f.ein[i]) o.push(`<circle cx="-4" cy="${f.ein[i][1]}" r="4.5" fill="${BG}" stroke="${rand}" stroke-width="1.8"/>`); });
  if (t.name && t.art !== 'text') { const li = !f.ein.length && f.aus.length; txt(li ? -8 : t.art === 'led' ? 42 : f.b / 2, li || t.art === 'led' ? 20 : -6, t.name, 16, li ? 'end' : t.art === 'led' ? 'start' : 'middle'); }
  return o.join('');
}
export const pfad = (p) => 'M' + p.map((q) => q.join(' ')).join('L');

export function schaltung(s, lauf, { wahl = new Set(), ziehen = null, ansi = s.norm === 'ansi', griffe = false } = {}) {
  const o = [], knoten = new Map(), an = [];
  s.draehte.forEach((d, i) => {
    const p = draht(s, d);
    if (!p) return;
    const w = lauf?.wert(...d.von), g = wahl.has('d' + i), t = `<g data-d="${i}">${griffe ? `<path d="${pfad(p)}" fill="none" stroke="transparent" stroke-width="16"/>` : ''}<path d="${pfad(p)}" fill="none" stroke="${g ? WAHL : w ? AN : AUS}" stroke-width="${g ? 4 : w ? 3 : 2}" stroke-linejoin="round"/></g>`;
    (w ? an : o).push(t);
    const k = d.von.join(':'); if (!knoten.has(k)) knoten.set(k, { w, p: [] }); knoten.get(k).p.push(p);
  });
  o.push(...an);
  // Punkte, wo sich Drähte desselben Ausgangs verzweigen
  for (const { w, p } of knoten.values()) if (p.length > 1) { const da = new Set(), knicke = p.filter((q) => q.length > 2).map((q) => q[1]).sort((a, b) => a[0] - b[0]), max = Math.max(...p.map((q) => (q.length === 2 ? Infinity : q[1][0]))); for (const [x, y] of knicke) if ((x < max || knicke.filter((q) => q[0] === x).length > 1) && !da.has(x)) { da.add(x); o.push(`<circle cx="${x}" cy="${y}" r="4.5" fill="${w ? AN : AUS}"/>`); } }
  for (const t of s.teile) o.push(`<g data-t="${esc(t.id)}" transform="translate(${t.x} ${t.y})">${teil(t, s, lauf, { gewaehlt: wahl.has(t.id), ansi })}</g>`);
  if (griffe) for (const t of s.teile) { const f = form(t, s); for (const [art, l] of [['ein', f.ein], ['aus', f.aus]]) l.forEach(([x, y], i) => { const neg = art === 'ein' && t.inv?.[i]; o.push(`<g data-pin="${esc(t.id)}|${art}|${i}" class="pin"><circle cx="${t.x + x + (art === 'ein' ? -3 : 3)}" cy="${t.y + y}" r="10" fill="transparent"/><circle cx="${t.x + x - (neg ? 3 : 0)}" cy="${t.y + y}" r="${neg ? 3.5 : 4}" fill="${BG}" stroke="${INK}" stroke-width="1.5"/></g>`); }); } // am negierten Eingang weiter außen, sonst verdeckt der Punkt den Negationskreis
  if (ziehen) o.push(`<path d="M${ziehen.join(' ')}" stroke="${WAHL}" stroke-width="3" stroke-dasharray="6 5" pointer-events="none"/>`);
  return o.join('');
}
export function kasten(s) {
  if (!s.teile.length) return null;
  let k = [Infinity, Infinity, -Infinity, -Infinity];
  for (const t of s.teile) { const f = form(t, s); k = [Math.min(k[0], t.x - 40), Math.min(k[1], t.y - 20), Math.max(k[2], t.x + f.b + 40), Math.max(k[3], t.y + f.h + 20)]; }
  // Namen stehen links vom Schalter, rechts von der LED, sonst über dem Teil
  for (const t of s.teile) if (t.name && t.art !== 'text') { const f = form(t, s), b = [...t.name].length * 10 + 8, li = !f.ein.length && f.aus.length; if (li) k[0] = Math.min(k[0], t.x - 8 - b); else if (t.art === 'led') k[2] = Math.max(k[2], t.x + 42 + b); else { k[0] = Math.min(k[0], t.x + f.b / 2 - b / 2); k[1] = Math.min(k[1], t.y - 26); k[2] = Math.max(k[2], t.x + f.b / 2 + b / 2); } }
  return k;
}
export function schaltungBild(s) {
  const k = kasten(s);
  return k ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${k[0]} ${k[1]} ${k[2] - k[0]} ${k[3] - k[1]}" width="${k[2] - k[0]}" height="${k[3] - k[1]}" role="img" aria-label="Schaltplan">${schaltung(s, new Lauf(structuredClone(s)))}</svg>` : '';
}
