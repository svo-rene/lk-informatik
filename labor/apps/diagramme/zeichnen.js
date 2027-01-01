// Ein Blatt als SVG, für die Arbeitsfläche, das Dokument und den Export.
import { FORMEN, SCHIRM, DRUCK, kante, wege, zeilen, textBreite, r1 } from './formen.js';
import { ARTEN } from './arten.js';
import { bereit, rechneNetz } from './modell.js';
import { struktogrammSvg } from './struktogramm.js';
import { sequenzSvg } from './sequenz.js';
import { syntaxSvg } from './syntax.js';
import { ganttPlanSvg, kanbanSvg } from './planung.js';
DRUCK.druck = true;

/** Balkenplan zum Netzplan: jedes Paket an seiner frühesten Lage, Puffer gestrichelt. */
export function ganttSvg(b, F) {
  const r = rechneNetz(b); if (!r || !r.ordnung.length) return { svg: '', b: 100, h: 40 };
  const l = [...r.ordnung].sort((p, q) => r.R.get(p.id).FA - r.R.get(q.id).FA), links = Math.max(60, ...l.map((n) => textBreite(n.text))) + 16, E = Math.max(8, Math.min(42, 620 / Math.max(1, r.dauer))), schritt = [1, 2, 5, 10, 20, 50, 100].find((s) => s * E >= 24) ?? 200, h = 34, H = l.length * h; let o = '';
  for (let t = 0; t <= r.dauer; t += schritt) o += `<path d="M${r1(links + t * E)} 24V${28 + H}" stroke="${F.ink2}" stroke-width=".7" opacity=".55"/>` + zeilen([String(t)], links + t * E, 12, { F, px: 13, farbe: F.ink2 });
  l.forEach((n, i) => { const k = r.R.get(n.id), y = 28 + i * h; o += zeilen([n.text], links - 10, y + h / 2, { F, anker: 'end' }) + (k.GP ? `<rect x="${r1(links + k.FE * E)}" y="${y + 10}" width="${r1(k.GP * E)}" height="${h - 20}" fill="none" stroke="${F.ink2}" stroke-dasharray="4 3"/>` : '') + `<rect x="${r1(links + k.FA * E)}" y="${y + 5}" width="${r1(Math.max(2, (k.FE - k.FA) * E))}" height="${h - 10}" rx="3" fill="${k.kritisch ? F.rot : F.weich}" stroke="${k.kritisch ? F.rot : F.ink}" stroke-width="1.4"/>`; });
  return { svg: o, b: links + r.dauer * E + 16, h: 34 + H };
}
/** → { svg, x, y, b, h, … } */
export function blattSvg(b, F, o = {}) {
  if (b.art === 'struktogramm') return { x: 0, y: 0, ...struktogrammSvg(b, F, o) };
  if (b.art === 'sequenz') return sequenzSvg(b, F, o);
  if (b.art === 'syntax') return { x: 0, y: 0, ...syntaxSvg(b, F) };
  if (b.art === 'gantt') return ganttPlanSvg(b, F, o);
  if (b.art === 'kanban') return kanbanSvg(b, F, o);
  /*[g-zeiten*/ if (b.art === 'netzplan' && b.gantt) return { x: 0, y: 0, ...ganttSvg(b, F) }; /*]*/
  const A = ARTEN[b.art], { knoten, kanten } = bereit(b), W = wege(knoten, kanten, A.linie), wahl = o.wahl ?? new Set(); let s = '';
  const hinten = knoten.filter((n) => FORMEN[n.form].behaelter), vorn = knoten.filter((n) => !FORMEN[n.form].behaelter), g = (n) => `<g data-n="${n.id}">${FORMEN[n.form].svg(n, F)}</g>`;
  s += hinten.map(g).join('');
  for (const k of kanten) { const w = W.get(k); if (!w) continue; const a = k.lose ? { dash: true } : A.kanten[k.art] ?? Object.values(A.kanten)[0], kk = b.art === 'erm' && !k.lose ? { ...k, text: '', ...(FORMEN[knoten.find((n) => n.id === k.von).form] === FORMEN.entitaet ? { va: k.text } : { vb: k.text }) } : k; s += `<g data-k="${k.id}"><path d="${w.d}" fill="none" stroke="transparent" stroke-width="18"/>${kante(kk, w, a, F, { wahl: wahl.has(k.id) })}</g>`; }
  s += vorn.map(g).join('');
  let [x1, y1, x2, y2] = [Infinity, Infinity, -Infinity, -Infinity]; const nimm = (x, y, m = 0) => { x1 = Math.min(x1, x - m); y1 = Math.min(y1, y - m); x2 = Math.max(x2, x + m); y2 = Math.max(y2, y + m); };
  for (const n of knoten) { nimm(n.x - n.b / 2, n.y - n.h / 2); nimm(n.x + n.b / 2, n.y + n.h / 2); }
  for (const k of kanten) { const w = W.get(k); if (!w) continue; for (const p of w.pts) nimm(p[0], p[1], 4); if (k.text && w.mitte && b.art !== 'erm') { const t = textBreite(k.text); if (w.senkrecht) nimm(w.mitte[0] + 9 + t, w.mitte[1]); else { nimm(w.mitte[0] - t / 2, w.mitte[1] - 20); nimm(w.mitte[0] + t / 2, w.mitte[1]); } } }
  if (x1 === Infinity) [x1, y1, x2, y2] = [0, 0, 300, 160];
  /*[art-netzplan*/ if (b.art === 'netzplan' && knoten.some((n) => n.form === 'paket')) { // Legende: ein Musterknoten zeigt, welche Zahl wo steht
    const x = x1, y = y2 + 26, felder = { FA: 'FA', FE: 'FE', SA: 'SA', SE: 'SE', GP: 'GP' }, text = ['FA, FE: frühester Anfang, frühestes Ende', 'SA, SE: spätester Anfang, spätestes Ende', 'GP: Gesamtpuffer'];
    s += `<g pointer-events="none">${FORMEN.paket.svg({ x: x + 72, y: y + 40, b: 144, h: 80, text: 'Paket', dauer: 'Dauer', netz: felder }, F)}${zeilen(text, x + 156, y + 40, { F, px: 13, anker: 'start', farbe: F.ink2 })}</g>`;
    nimm(x, y); nimm(x + 156 + Math.max(...text.map((t) => textBreite(t, 13))), y + 80);
  } /*]*/
  return { svg: s, x: x1, y: y1, b: x2 - x1, h: y2 - y1, knoten, kanten, wege: W };
}
export function bildSvg(b, F = SCHIRM, { rand = 14, mass = true } = {}) {
  const z = blattSvg(b, F), w = Math.ceil(z.b + 2 * rand), h = Math.ceil(z.h + 2 * rand), leer = !(b.knoten?.length || b.block?.length || b.teilnehmer?.length || b.vorgaenge?.length || b.spalten?.length || b.text);
  if (leer) return '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${Math.floor(z.x - rand)} ${Math.floor(z.y - rand)} ${w} ${h}"${mass ? ` width="${w}" height="${h}"` : ''} font-family="${F === DRUCK ? "'IBM Plex Sans', 'Segoe UI', Arial, sans-serif" : 'inherit'}" role="img" aria-label="${ARTEN[b.art].titel}">${F === DRUCK ? `<rect x="${Math.floor(z.x - rand)}" y="${Math.floor(z.y - rand)}" width="${w}" height="${h}" fill="#fff"/>` : ''}${z.svg}</svg>`;
}
