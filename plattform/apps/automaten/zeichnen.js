// Automaten und Ableitungsbäume als SVG-Text zeichnen.
import { esc } from '../../js/kern.js';
import { huebsch, EPS } from './modell.js';

export const R = 27;
const rad = (z) => Math.max(R, Math.min(58, 13 + [...z.name].length * 4.2));
const F = 'font-family="IBM Plex Sans, Plex, sans-serif"';

/** Verlauf einer Kante: { d, tx, ty } */
export function verlauf(a, k) {
  const v = a.zustaende.find((z) => z.id === k.von), n = a.zustaende.find((z) => z.id === k.nach), rv = rad(v), rn = rad(n);
  if (v === n) {
    // Schleife dorthin, wo die wenigsten Kanten liegen
    const wege = a.kanten.filter((x) => x.von !== x.nach && (x.von === v.id || x.nach === v.id)).map((x) => { const o = a.zustaende.find((z) => z.id === (x.von === v.id ? x.nach : x.von)); return Math.atan2(o.y - v.y, o.x - v.x); });
    if (v.start) wege.push(Math.PI);
    const abstand = (w) => Math.min(9, ...wege.map((x) => Math.abs(Math.atan2(Math.sin(x - w), Math.cos(x - w)))));
    const w = [-Math.PI / 2, Math.PI / 2, -Math.PI / 4, Math.PI / 4, -3 * Math.PI / 4, 3 * Math.PI / 4, 0].reduce((b, x) => (abstand(x) > Math.max(abstand(b), 0) + (abstand(b) > 0.6 ? 9 : 0.05) ? x : b));
    const p = (r, d) => [v.x + r * Math.cos(w + d), v.y + r * Math.sin(w + d)].map((x) => x.toFixed(1)).join(' ');
    return { d: `M${p(rv, -0.42)}C${p(rv + 52, -0.62)} ${p(rv + 52, 0.62)} ${p(rv + 2, 0.42)}`, tx: v.x + (rv + 50 + Math.abs(Math.cos(w)) * 8) * Math.cos(w), ty: v.y + (rv + 50) * Math.sin(w), anker: Math.abs(Math.cos(w)) < 0.3 ? 'middle' : Math.cos(w) > 0 ? 'start' : 'end' };
  }
  const dx = n.x - v.x, dy = n.y - v.y, l = Math.hypot(dx, dy) || 1, ex = dx || dy ? dx / l : 1, ey = dy / l, nx = ey, ny = -ex;
  let b = a.kanten.some((x) => x.von === k.nach && x.nach === k.von) ? 28 : 0;
  if (!b) for (const z of a.zustaende) if (z !== v && z !== n) { const t = (z.x - v.x) * ex + (z.y - v.y) * ey, s = (z.x - v.x) * nx + (z.y - v.y) * ny; if (t > 0 && t < l && Math.abs(s) < rad(z) + 14) { b = (s > 0 ? -1 : 1) * (rad(z) + 52 - Math.abs(s)) * 1.25; break; } }
  if (b === 0) return { d: `M${v.x + ex * rv} ${v.y + ey * rv}L${n.x - ex * (rn + 2)} ${n.y - ey * (rn + 2)}`, tx: (v.x + n.x) / 2 + nx * 14, ty: (v.y + n.y) / 2 + ny * 14, anker: Math.abs(nx) < 0.45 ? 'middle' : nx > 0 ? 'start' : 'end' };
  const cx = (v.x + n.x) / 2 + nx * b * 2, cy = (v.y + n.y) / 2 + ny * b * 2, e = (z, r) => { const m = Math.hypot(cx - z.x, cy - z.y) || 1; return [z.x + (cx - z.x) / m * r, z.y + (cy - z.y) / m * r]; };
  const p1 = e(v, rv), p2 = e(n, rn + 2), o = Math.sign(b) * 15;
  return { d: `M${p1}Q${cx} ${cy} ${p2}`, tx: (p1[0] + 2 * cx + p2[0]) / 4 + nx * o, ty: (p1[1] + 2 * cy + p2[1]) / 4 + ny * o, anker: Math.abs(nx) < 0.45 ? 'middle' : nx * b > 0 ? 'start' : 'end' };
}
export function kasten(a) {
  if (!a.zustaende.length) return null;
  const x = a.zustaende.map((z) => z.x), y = a.zustaende.map((z) => z.y);
  const k = [Math.min(...x) - 60, Math.min(...y) - 60, Math.max(...x) + 60, Math.max(...y) + 60], nimm = (l, o, r, u) => { k[0] = Math.min(k[0], l); k[1] = Math.min(k[1], o); k[2] = Math.max(k[2], r); k[3] = Math.max(k[3], u); };
  for (const z of a.zustaende) { const r = rad(z); nimm(z.x - r - (z.start ? 44 : 10), z.y - r - 10, z.x + r + 10, z.y + r + 10); }
  // Bögen, Schleifen und ihre Beschriftung reichen über die Zustände hinaus
  for (const e of a.kanten) {
    if (!a.zustaende.some((z) => z.id === e.von) || !a.zustaende.some((z) => z.id === e.nach)) continue;
    const w = verlauf(a, e), z = huebsch(a.typ, e.text).split(/;\s*/), b = Math.max(...z.map((t) => [...t].length)) * 9.5 + 8, h = z.length * 18 + 8, li = w.anker === 'end' ? b : w.anker === 'middle' ? b / 2 : 8;
    nimm(w.tx - li, w.ty - h, w.tx + b - li + 8, w.ty + h);
  }
  return k.map(Math.round);
}
// Jede Zeichnung hat eigene Pfeilspitzen: Mit gleicher id gilt die erste auf der Seite, und die ist auf dem Handy oft ausgeblendet.
let nr = 0;
/** Inneres der Zeichnung. mehr: { aktiv: id[], kanten: index[], wahl: { z | k }, pfeil } */
export function inhalt(a, { aktiv = [], kanten = [], wahl = {}, ziehen = null } = {}) {
  const pf = `pf${++nr}`, an = new Set(aktiv), kan = new Set(kanten);
  const teile = [`<defs><marker id="${pf}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto" markerUnits="userSpaceOnUse" ><path d="M0 0L10 5L0 10z" fill="var(--ink,#15181d)"/></marker><marker id="${pf}a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="14" markerHeight="14" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L10 5L0 10z" fill="#e08a00"/></marker></defs>`];
  const texte = [];
  a.kanten.forEach((k, i) => {
    if (!a.zustaende.some((z) => z.id === k.von) || !a.zustaende.some((z) => z.id === k.nach)) return;
    const w = verlauf(a, k), hell = kan.has(i), gew = wahl.k === i, zeilen = huebsch(a.typ, k.text).split(/;\s*/);
    teile.push(`<g data-k="${i}"><path d="${w.d}" fill="none" stroke="transparent" stroke-width="20"/><path d="${w.d}" fill="none" stroke="${hell ? '#e08a00' : gew ? '#2a50d8' : 'var(--ink,#15181d)'}" stroke-width="${hell ? 4 : gew ? 3 : 1.8}" marker-end="url(#${pf}${hell ? 'a' : ''})"/></g>`);
    const hoch = zeilen.length * 18, y0 = w.ty - (hoch - 18) / 2 + 5 + (zeilen.length > 1 && w.anker === 'middle' ? Math.sign(w.ty - a.zustaende.find((z) => z.id === k.von).y || -1) * (hoch - 18) / 2 : 0);
    texte.push(`<g data-k="${i}" style="cursor:pointer"><text text-anchor="${w.anker}" ${F} font-size="16" font-weight="600" fill="${gew ? '#2a50d8' : hell ? 'var(--a-text,#7a5400)' : 'var(--ink,#15181d)'}" stroke="var(--bg,#fff)" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${zeilen.map((t, j) => `<tspan x="${w.tx.toFixed(1)}" y="${(y0 + j * 18).toFixed(1)}">${esc(t || '?')}</tspan>`).join('')}</text></g>`);
  });
  for (const z of a.zustaende) {
    const r = rad(z), akt = an.has(z.id), w = wahl.z === z.id;
    teile.push(`<g data-z="${esc(z.id)}" style="cursor:grab">${z.start ? `<path d="M${z.x - r - 34} ${z.y}H${z.x - r - 3}" stroke="var(--ink,#15181d)" stroke-width="1.8" marker-end="url(#${pf})"/>` : ''}<circle cx="${z.x}" cy="${z.y}" r="${r}" fill="${akt ? '#ffc629' : 'var(--bg,#fff)'}" stroke="${w ? '#2a50d8' : 'var(--ink,#15181d)'}" stroke-width="${w ? 3.5 : 1.8}"/>${z.end ? `<circle cx="${z.x}" cy="${z.y}" r="${r - 5}" fill="none" stroke="${akt ? '#1d1600' : 'var(--ink,#15181d)'}" stroke-width="1.8"/>` : ''}<text x="${z.x}" y="${z.y + (a.typ === 'MOORE' ? -1 : 5)}" text-anchor="middle" ${F} font-size="${z.name.length > 7 ? 13 : 16}" font-weight="600" fill="${akt ? '#1d1600' : 'var(--ink,#15181d)'}">${esc(z.name)}</text>${a.typ === 'MOORE' ? `<path d="M${z.x - r + 7} ${z.y + 4}h${2 * r - 14}" stroke="var(--linie2,#888)"/><text x="${z.x}" y="${z.y + 18}" text-anchor="middle" ${F} font-size="13" fill="${akt ? '#1d1600' : 'var(--ink2,#4a505a)'}">${esc(z.aus || EPS)}</text>` : ''}</g>`);
    if (w && !ziehen) teile.push(`<g data-griff="${esc(z.id)}" style="cursor:crosshair"><title>Ziehen für einen Übergang</title><circle cx="${z.x + r * 0.78 + 9}" cy="${z.y - r * 0.78 - 9}" r="20" fill="transparent"/><circle cx="${z.x + r * 0.78 + 9}" cy="${z.y - r * 0.78 - 9}" r="11" fill="#2a50d8"/><path d="M${z.x + r * 0.78 + 4} ${z.y - r * 0.78 - 4}l9-9m-6 0h6v6" fill="none" stroke="#fff" stroke-width="2"/></g>`);
  }
  if (ziehen) teile.push(`<path d="M${ziehen[0]} ${ziehen[1]}L${ziehen[2]} ${ziehen[3]}" stroke="#2a50d8" stroke-width="2.5" stroke-dasharray="6 5" marker-end="url(#${pf})" pointer-events="none"/>`);
  return teile.join('') + texte.join('');
}
export function automatBild(a) {
  const k = kasten(a);
  return k ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${k[0]} ${k[1]} ${k[2] - k[0]} ${k[3] - k[1]}" width="${k[2] - k[0]}" height="${k[3] - k[1]}" role="img" aria-label="Zustandsdiagramm">${inhalt(a)}</svg>` : '';
}
export function baumBild(b) {
  let x = 0, tief = 0;
  const lege = (k, t) => { tief = Math.max(tief, t); k.ty = 24 + t * 56; if (!k.kinder.length) { k.tx = 24 + x++ * 44; return; } for (const c of k.kinder) lege(c, t + 1); k.tx = (k.kinder[0].tx + k.kinder.at(-1).tx) / 2; };
  lege(b, 0);
  const l = [], t = [];
  const geh = (k) => { for (const c of k.kinder) { l.push(`<path d="M${k.tx} ${k.ty}L${c.tx} ${c.ty}" stroke="var(--linie2)" stroke-width="1.6"/>`); geh(c); } t.push(`<circle cx="${k.tx}" cy="${k.ty}" r="17" fill="${k.nt ? 'var(--a)' : 'var(--bg3)'}"/><text x="${k.tx}" y="${k.ty + 5}" text-anchor="middle" font-size="${k.s.length > 2 ? 11 : 15}" font-weight="600" fill="${k.nt ? 'var(--a-ink)' : 'var(--ink)'}">${esc(k.s)}</text>`); };
  geh(b);
  const w = 48 + Math.max(0, x - 1) * 44, hh = 48 + tief * 56;
  return `<svg viewBox="0 0 ${w} ${hh}" width="${w}" height="${hh}" role="img" aria-label="Ableitungsbaum">${l.join('')}${t.join('')}</svg>`;
}
