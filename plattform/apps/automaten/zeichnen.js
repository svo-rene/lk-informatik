// Automaten und Ableitungsbäume als SVG-Text zeichnen.
import { esc } from '../../js/kern.js';
import { huebsch, EPS } from './modell.js';

export const R = 27;
const rad = (z) => Math.max(R, Math.min(58, 13 + [...z.name].length * 4.2));
const F = 'font-family="IBM Plex Sans, Plex, sans-serif"';

// ---------------------------------------------------------------- Linienführung
// Übergänge weichen fremden Zuständen, Schleifen und Beschriftungen aus. Die gerade Linie (hin und zurück: der flache Bogen)
// bleibt, solange nichts im Weg ist. Sonst wird die nächstliegende freie Biegung gesucht.
const BIEGUNGEN = [0, 15, 28, 40, 55, 70, 85, 100, 115, 130, 150, 175, 200, 235, 270];
const STELLEN = [0.5, 0.38, 0.62, 0.28, 0.72]; // Stellen entlang der Linie, an denen die Beschriftung stehen kann
const RICHTUNGEN = [-Math.PI / 2, Math.PI / 2, -Math.PI / 4, Math.PI / 4, -3 * Math.PI / 4, 3 * Math.PI / 4, 0]; // für Schleifen

const fern = (p, z) => Math.hypot(p[0] - z.x, p[1] - z.y);
const drin = (p, f, m = 0) => p[0] > f[0] - m && p[0] < f[2] + m && p[1] > f[1] - m && p[1] < f[3] + m;
const trifft = (f, g, m = 0) => f[0] < g[2] + m && g[0] < f[2] + m && f[1] < g[3] + m && g[1] < f[3] + m;
const amKreis = (f, z) => Math.hypot(z.x - Math.max(f[0], Math.min(z.x, f[2])), z.y - Math.max(f[1], Math.min(z.y, f[3]))) < rad(z) + 3;
const nah = (P, Q, m) => P.some((p) => Q.some((q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 < m * m));
const rahmen = (P) => { const k = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, y] of P) { if (x < k[0]) k[0] = x; if (y < k[1]) k[1] = y; if (x > k[2]) k[2] = x; if (y > k[3]) k[3] = y; } return k; };
const amRahmen = (z, f) => z.x > f[0] - rad(z) - 8 && z.x < f[2] + rad(z) + 8 && z.y > f[1] - rad(z) - 8 && z.y < f[3] + rad(z) + 8;
const umschlossen = (p, P) => { let in_ = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > p[1] !== P[j][1] > p[1] && p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) in_ = !in_; return in_; };
const kreuzt = (P, Q) => { const s = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); for (let i = 1; i < P.length; i += 2) for (let j = 1; j < Q.length; j += 2) { const a = P[Math.max(0, i - 2)], b = P[i], c = Q[Math.max(0, j - 2)], d = Q[j]; if (s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0) return true; } return false; };

/** Lage der Beschriftung: erste Grundlinie y0 und das Feld, das sie belegt */
function schrift(zeilen, tx, ty, anker, vy) {
  const hoch = (zeilen.length - 1) * 18, b = Math.max(1, ...zeilen.map((t) => [...t].length)) * 9;
  const y0 = ty - hoch / 2 + 5 + (hoch && anker === 'middle' ? Math.sign(ty - vy || -1) * hoch / 2 : 0), x = anker === 'start' ? tx : anker === 'end' ? tx - b : tx - b / 2;
  return { zeilen, tx, ty, anker, y0, feld: [x, y0 - 13, x + b, y0 + hoch + 4] };
}

function schleife(v, w, zeilen) {
  const rv = rad(v), p = (r, d) => [v.x + r * Math.cos(w + d), v.y + r * Math.sin(w + d)];
  const q = [p(rv, -0.42), p(rv + 52, -0.62), p(rv + 52, 0.62), p(rv + 2, 0.42)], [p0, p1, p2, p3] = q.map((x) => x.map((c) => c.toFixed(1)).join(' '));
  const punkte = Array.from({ length: 25 }, (_, i) => { const t = i / 24, u = 1 - t; return [0, 1].map((k) => u * u * u * q[0][k] + 3 * u * u * t * q[1][k] + 3 * u * t * t * q[2][k] + t * t * t * q[3][k]); });
  const tx = v.x + (rv + 50 + Math.abs(Math.cos(w)) * 8) * Math.cos(w), ty = v.y + (rv + 50) * Math.sin(w), anker = Math.abs(Math.cos(w)) < 0.3 ? 'middle' : Math.cos(w) > 0 ? 'start' : 'end';
  return { d: `M${p0}C${p1} ${p2} ${p3}`, z: v, punkte, box: rahmen(punkte), ...schrift(zeilen, tx, ty, anker, v.y) };
}

/** Schleife dorthin, wo die wenigsten Kanten liegen und kein anderer Zustand im Weg ist */
function legeSchleife(a, v, zeilen, welt) {
  const wege = a.kanten.filter((x) => x.von !== x.nach && (x.von === v.id || x.nach === v.id)).map((x) => { const o = a.zustaende.find((z) => z.id === (x.von === v.id ? x.nach : x.von)); return o ? Math.atan2(o.y - v.y, o.x - v.x) : null; }).filter((x) => x !== null);
  if (v.start) wege.push(Math.PI);
  const platz = (w) => Math.min(9, ...wege.map((x) => Math.abs(Math.atan2(Math.sin(x - w), Math.cos(x - w)))));
  const erste = RICHTUNGEN.reduce((b, x) => (platz(x) > Math.max(platz(b), 0) + (platz(b) > 0.6 ? 9 : 0.05) ? x : b));
  const stoert = (s) => welt.zustaende.filter((z) => z !== v && (amKreis(s.feld, z) || s.punkte.some((p) => fern(p, z) < rad(z) + 6))).length
    + welt.pfeile.filter((f) => f.z !== v && (trifft(s.feld, f.feld) || s.punkte.some((p) => drin(p, f.feld, 3)))).length + welt.schleifen.filter((o) => trifft(s.feld, o.feld) || nah(s.punkte, o.punkte, 6)).length;
  let best = schleife(v, erste, zeilen), wert = stoert(best) * 10;
  if (wert) for (const w of RICHTUNGEN) { const s = schleife(v, w, zeilen), neu = stoert(s) * 10 - Math.min(platz(w), 1.5); if (neu < wert) { best = s; wert = neu; } }
  return best;
}

/** Gerade (b = 0) oder Bogen, dessen Mitte um b von der Verbindung abweicht. t und seite legen die Beschriftung fest. */
function bogen(v, n, b, zeilen, t = 0.5, seite = 1) {
  const rv = rad(v), rn = rad(n), dx = n.x - v.x, dy = n.y - v.y, l = Math.hypot(dx, dy) || 1, ex = dx || dy ? dx / l : 1, ey = dy / l, nx = ey, ny = -ex;
  let d, punkt, tx, ty, anker;
  if (!b) {
    const p1 = [v.x + ex * rv, v.y + ey * rv], p2 = [n.x - ex * (rn + 2), n.y - ey * (rn + 2)];
    d = `M${p1[0]} ${p1[1]}L${p2[0]} ${p2[1]}`; punkt = (u) => [p1[0] + (p2[0] - p1[0]) * u, p1[1] + (p2[1] - p1[1]) * u];
    tx = v.x + dx * t + nx * 14 * seite; ty = v.y + dy * t + ny * 14 * seite; anker = Math.abs(nx) < 0.45 ? 'middle' : nx * seite > 0 ? 'start' : 'end';
  } else {
    const cx = (v.x + n.x) / 2 + nx * b * 2, cy = (v.y + n.y) / 2 + ny * b * 2, e = (z, r) => { const m = Math.hypot(cx - z.x, cy - z.y) || 1; return [z.x + (cx - z.x) / m * r, z.y + (cy - z.y) / m * r]; };
    const p1 = e(v, rv), p2 = e(n, rn + 2), o = Math.sign(b) * 15 * seite;
    d = `M${p1}Q${cx} ${cy} ${p2}`; punkt = (u) => [(1 - u) ** 2 * p1[0] + 2 * u * (1 - u) * cx + u * u * p2[0], (1 - u) ** 2 * p1[1] + 2 * u * (1 - u) * cy + u * u * p2[1]];
    const [mx, my] = punkt(t); tx = mx + nx * o; ty = my + ny * o; anker = Math.abs(nx) < 0.45 ? 'middle' : nx * b * seite > 0 ? 'start' : 'end';
  }
  const zahl = Math.max(12, Math.min(90, Math.ceil((l + Math.abs(b)) / 7)));
  const punkte = Array.from({ length: zahl + 1 }, (_, i) => punkt(i / zahl));
  return { d, b, punkte, box: rahmen(punkte), ...schrift(zeilen, tx, ty, anker, v.y) };
}

/** Die gewohnte Biegung: hin und zurück auseinander, sonst gerade oder um den ersten Zustand herum, der dazwischen liegt */
function gewohnt(a, v, n, paar) {
  if (paar) return 28;
  const dx = n.x - v.x, dy = n.y - v.y, l = Math.hypot(dx, dy) || 1, ex = dx || dy ? dx / l : 1, ey = dy / l;
  for (const z of a.zustaende) if (z !== v && z !== n) { const t = (z.x - v.x) * ex + (z.y - v.y) * ey, s = (z.x - v.x) * ey - (z.y - v.y) * ex; if (t > 0 && t < l && Math.abs(s) < rad(z) + 14) return (s > 0 ? -1 : 1) * (rad(z) + 52 - Math.abs(s)) * 1.25; }
  return 0;
}

const beiSchleife = (f, o, eigene) => (trifft(f, o.feld, 3) || trifft(f, o.box, 7)) && (trifft(f, o.feld, 3) || o.punkte.some((p) => drin(p, f, eigene ? 2 : 7)) || (!eigene && umschlossen([(f[0] + f[2]) / 2, (f[1] + f[3]) / 2], o.punkte)));

/** Ist neben den beiden eigenen Zuständen nirgends an der Linie Platz für die Beschriftung? */
const eng = (g, { v, n, zeilen }) => { const auf = (f) => amKreis(f, v) || amKreis(f, n); return auf(g.feld) && [1, -1].every((seite) => STELLEN.every((t) => auf(bogen(v, n, g.b, zeilen, t, seite).feld))); };

/** Wie sehr stört eine Linie? 0 = sie läuft frei. Ab der Schranke ist sie ohnehin aus dem Rennen. */
function stoerung(g, e, welt, schranke = Infinity) {
  const { v, n } = e;
  const frei = g.punkte.filter((p) => fern(p, v) > rad(v) + 3 && fern(p, n) > rad(n) + 3);
  let s = eng(g, e) ? 900 : 0;
  for (const z of welt.zustaende) { if (z !== v && z !== n && amRahmen(z, g.box) && frei.some((p) => fern(p, z) < rad(z) + 8)) s += 1000; if (z !== v && z !== n && amKreis(g.feld, z)) s += 900; }
  for (const f of welt.pfeile) if (trifft(f.feld, g.box, 3) && frei.some((p) => drin(p, f.feld, 3)) || trifft(g.feld, f.feld)) s += 300;
  for (const o of welt.schleifen) {
    if (s >= schranke) return s;
    const eigene = o.z === v || o.z === n;
    if (trifft(g.box, o.box, 10)) { const l = eigene ? frei.filter((p) => fern(p, o.z) > rad(o.z) + 14) : frei; if (l.some((p) => drin(p, o.box, 10) && umschlossen(p, o.punkte)) || nah(l.filter((p) => drin(p, o.box, 10)), o.punkte, eigene ? 6 : 10)) s += eigene ? 300 : 800; }
    if (trifft(g.box, o.feld, 4) && frei.some((p) => drin(p, o.feld, 4))) s += 500;
    if (beiSchleife(g.feld, o, eigene)) s += 800;
  }
  // Im Mittelteil nicht auf einer anderen Linie entlanglaufen (am gemeinsamen Zustand laufen Linien immer zusammen)
  const m = g.punkte.length, mitte = g.punkte.slice(Math.floor(m * 0.2), Math.ceil(m * 0.8));
  for (const o of welt.linien) {
    if (s >= schranke) return s;
    if (!trifft(g.box, o.box, 5)) continue;
    let treffer = 0;
    for (const p of mitte) if (drin(p, o.box, 5) && nah([p], o.punkte, 5) && ++treffer > 6) { s += 400; break; }
  }
  return s;
}

/** Wie schlecht steht die Beschriftung dort? */
function enge(g, { v, n }, welt, selbst) {
  let s = 0;
  for (const z of welt.zustaende) if (amKreis(g.feld, z)) s += 900;
  for (const f of welt.pfeile) if (trifft(g.feld, f.feld)) s += 300;
  for (const o of welt.schleifen) if (beiSchleife(g.feld, o, o.z === v || o.z === n)) s += 800;
  for (const f of welt.felder) if (trifft(g.feld, f, 3)) s += 700;
  // keine andere Linie im Feld oder zwischen Feld und eigener Linie, sonst sieht die Schrift nach deren Beschriftung aus
  const m = [(g.feld[0] + g.feld[2]) / 2, (g.feld[1] + g.feld[3]) / 2], weg = [m, g.punkte.reduce((b, p) => (Math.hypot(p[0] - m[0], p[1] - m[1]) < Math.hypot(b[0] - m[0], b[1] - m[1]) ? p : b))];
  for (const o of welt.linien) if (o !== selbst && (trifft(g.feld, o.box, 1) && o.punkte.some((p) => drin(p, g.feld, 1)) || trifft(rahmen(weg), o.box) && kreuzt(weg, o.punkte))) s += 100;
  return s;
}

let zuletzt = [];
/** Alle Übergänge auf einmal, in der Reihenfolge von a.kanten: { d, zeilen, tx, ty, anker, y0, feld, punkte }.
 *  grob: beim Ziehen eines Zustands, damit es bei sehr vielen Übergängen flüssig bleibt (kein Suchen nach freien Wegen). */
export function linien(a, grob = false) {
  grob &&= a.kanten.length > 40;
  // Zeichnung und Rahmen fragen nacheinander dasselbe, beim Abspielen ändert sich nur die Farbe
  const was = JSON.stringify([grob, a.typ, a.zustaende.map((z) => [z.id, z.name, z.x, z.y, z.start]), a.kanten.map((k) => [k.von, k.nach, k.text])]);
  if (zuletzt[0] !== was) zuletzt = [was, lege(a, grob)];
  return zuletzt[1];
}
function lege(a, grob) {
  const nach = new Map(a.zustaende.map((z) => [z.id, z])), aus = new Array(a.kanten.length);
  const welt = { zustaende: a.zustaende, pfeile: a.zustaende.filter((z) => z.start).map((z) => ({ z, feld: [z.x - rad(z) - 34, z.y - 4, z.x - rad(z) - 3, z.y + 4] })), schleifen: [], linien: [], felder: [] };
  const zeilen = (k) => huebsch(a.typ, k.text).split(/;(?!")\s*/), wege = []; // ";" ist ein Zeichen, keine neue Zeile
  a.kanten.forEach((k, i) => {
    const v = nach.get(k.von), n = nach.get(k.nach);
    if (!v || !n) return;
    if (v === n) { welt.schleifen.push(aus[i] = legeSchleife(a, v, zeilen(k), welt)); return; }
    const paar = a.kanten.some((x) => x.von === k.nach && x.nach === k.von);
    wege.push({ i, v, n, paar, zeilen: zeilen(k), b: gewohnt(a, v, n, paar) });
  });
  // Erst alle Linien, die schon frei laufen, dann die übrigen um sie herum
  const offen = wege.filter((e) => { const g = bogen(e.v, e.n, e.b, e.zeilen); if (!grob && stoerung(g, e, welt)) return true; welt.linien.push(e.g = g); return false; });
  for (const e of offen) {
    // Umweg: je Pixel ein Punkt. Hin- und Rückweg bleiben möglichst jeder auf seiner Seite.
    const umweg = (b) => Math.abs(b - e.b) + (e.paar && b <= 0 ? 80 : 0);
    let best = bogen(e.v, e.n, e.b, e.zeilen), wahl = e.b, wert = stoerung(best, e, welt);
    const weitest = Math.hypot(e.n.x - e.v.x, e.n.y - e.v.y) / 2 + 70; // kurze Übergänge holen nicht riesig aus
    for (const b of BIEGUNGEN.flatMap((x) => (x ? [x, -x] : [0])).sort((x, y) => umweg(x) - umweg(y))) {
      if (umweg(b) >= wert) break;
      if (Math.abs(b) > weitest) continue;
      const g = bogen(e.v, e.n, b, e.zeilen);
      let neu = umweg(b) + stoerung(g, e, welt, wert - umweg(b));
      if (neu < wert) neu += Math.min(80, 50 * welt.linien.filter((o) => trifft(g.box, o.box) && kreuzt(g.punkte, o.punkte)).length); // Kreuzungen lieber nicht, aber ohne große Umwege
      if (neu < wert) { best = g; wahl = b; wert = neu; }
    }
    e.b = wahl; welt.linien.push(e.g = best);
  }
  // Zuletzt rücken die Beschriftungen dorthin, wo sie nichts verdecken
  welt.felder = welt.schleifen.map((o) => o.feld);
  for (const e of wege) {
    let best = e.g, wert = grob ? 0 : enge(best, e, welt, e.g);
    if (wert) for (const seite of [1, -1]) for (const t of STELLEN) {
      const umweg = Math.abs(t - 0.5) * 100 + (seite < 0 ? 30 : 0);
      if (umweg >= wert) continue;
      const g = bogen(e.v, e.n, e.b, e.zeilen, t, seite), neu = umweg + enge(g, e, welt, e.g);
      if (neu < wert) { best = g; wert = neu; }
    }
    welt.felder.push(best.feld); aus[e.i] = best;
  }
  return aus;
}
/** Verlauf einer einzelnen Kante */
export const verlauf = (a, k) => linien(a)[a.kanten.indexOf(k)];

export function kasten(a) {
  if (!a.zustaende.length) return null;
  const x = a.zustaende.map((z) => z.x), y = a.zustaende.map((z) => z.y);
  const k = [Math.min(...x) - 60, Math.min(...y) - 60, Math.max(...x) + 60, Math.max(...y) + 60], nimm = (l, o, r, u) => { k[0] = Math.min(k[0], l); k[1] = Math.min(k[1], o); k[2] = Math.max(k[2], r); k[3] = Math.max(k[3], u); };
  for (const z of a.zustaende) { const r = rad(z); nimm(z.x - r - (z.start ? 44 : 10), z.y - r - 10, z.x + r + 10, z.y + r + 10); }
  // Bögen, Schleifen und ihre Beschriftung reichen über die Zustände hinaus
  for (const w of linien(a)) {
    if (!w) continue;
    const z = w.zeilen, b = Math.max(...z.map((t) => [...t].length)) * 9.5 + 8, h = z.length * 18 + 8, li = w.anker === 'end' ? b : w.anker === 'middle' ? b / 2 : 8;
    nimm(w.tx - li, w.ty - h, w.tx + b - li + 8, w.ty + h);
    nimm(w.feld[0] - 4, w.feld[1] - 4, w.feld[2] + 4, w.feld[3] + 4);
    for (const [px, py] of w.punkte) nimm(px - 6, py - 6, px + 6, py + 6);
  }
  return k.map(Math.round);
}
// Jede Zeichnung hat eigene Pfeilspitzen: Mit gleicher id gilt die erste auf der Seite, und die ist auf dem Handy oft ausgeblendet.
let nr = 0;
/** Inneres der Zeichnung. mehr: { aktiv: id[], kanten: index[], wahl: { z | k }, pfeil, grob } */
export function inhalt(a, { aktiv = [], kanten = [], wahl = {}, ziehen = null, grob = false, rot = {} } = {}) {
  const pf = `pf${++nr}`, an = new Set(aktiv), kan = new Set(kanten), falschK = new Set(rot.k), falschZ = new Set(rot.z), ROT = 'var(--schlecht,#b3261e)';
  const teile = [`<defs><marker id="${pf}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto" markerUnits="userSpaceOnUse" ><path d="M0 0L10 5L0 10z" fill="var(--ink,#15181d)"/></marker><marker id="${pf}a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="14" markerHeight="14" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L10 5L0 10z" fill="#e08a00"/></marker>${falschK.size ? `<marker id="${pf}r" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L10 5L0 10z" fill="${ROT}"/></marker>` : ''}</defs>`];
  const texte = [];
  linien(a, grob).forEach((w, i) => {
    if (!w) return;
    const hell = kan.has(i), gew = wahl.k === i, falsch = falschK.has(i) && !hell && !gew;
    teile.push(`<g data-k="${i}"><path d="${w.d}" fill="none" stroke="transparent" stroke-width="20"/><path d="${w.d}" fill="none" stroke="${hell ? '#e08a00' : gew ? '#2a50d8' : falsch ? ROT : 'var(--ink,#15181d)'}" stroke-width="${hell ? 4 : gew || falsch ? 3 : 1.8}"${falsch ? ' data-falsch' : ''} marker-end="url(#${pf}${hell ? 'a' : falsch ? 'r' : ''})"/></g>`);
    texte.push(`<g data-k="${i}" style="cursor:pointer"><text text-anchor="${w.anker}" ${F} font-size="16" font-weight="600" fill="${gew ? '#2a50d8' : hell ? 'var(--a-text,#7a5400)' : falsch ? ROT : 'var(--ink,#15181d)'}" stroke="var(--bg,#fff)" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${w.zeilen.map((t, j) => `<tspan x="${w.tx.toFixed(1)}" y="${(w.y0 + j * 18).toFixed(1)}">${esc(t || '?')}</tspan>`).join('')}</text></g>`);
  });
  for (const z of a.zustaende) {
    const r = rad(z), akt = an.has(z.id), w = wahl.z === z.id, falsch = falschZ.has(z.id) && !w;
    // Lange Namen (aus der Potenzmengenkonstruktion) werden kleiner und notfalls schmaler, damit sie im Kreis bleiben.
    const platz = 2 * r - (z.end ? 18 : 10), lang = [...z.name].length, groesse = Math.max(9, Math.min(lang > 7 ? 13 : 16, Math.floor(platz / (lang * 0.6))));
    teile.push(`<g data-z="${esc(z.id)}" style="cursor:grab">${z.start ? `<path d="M${z.x - r - 34} ${z.y}H${z.x - r - 3}" stroke="var(--ink,#15181d)" stroke-width="1.8" marker-end="url(#${pf})"/>` : ''}<circle cx="${z.x}" cy="${z.y}" r="${r}" fill="${akt ? '#ffc629' : 'var(--bg,#fff)'}" stroke="${w ? '#2a50d8' : falsch ? ROT : 'var(--ink,#15181d)'}" stroke-width="${w || falsch ? 3.5 : 1.8}"${falsch ? ' data-falsch' : ''}/>${z.end ? `<circle cx="${z.x}" cy="${z.y}" r="${r - 5}" fill="none" stroke="${akt ? '#1d1600' : 'var(--ink,#15181d)'}" stroke-width="1.8"/>` : ''}<text x="${z.x}" y="${z.y + (a.typ === 'MOORE' ? -1 : 5)}" text-anchor="middle" ${F} font-size="${groesse}"${lang * groesse * 0.6 > platz ? ` textLength="${platz}" lengthAdjust="spacingAndGlyphs"` : ''} font-weight="600" fill="${akt ? '#1d1600' : 'var(--ink,#15181d)'}">${esc(z.name)}</text>${a.typ === 'MOORE' ? `<path d="M${z.x - r + 7} ${z.y + 4}h${2 * r - 14}" stroke="var(--linie2,#888)"/><text x="${z.x}" y="${z.y + 18}" text-anchor="middle" ${F} font-size="13" fill="${akt ? '#1d1600' : 'var(--ink2,#4a505a)'}">${esc(z.aus || EPS)}</text>` : ''}</g>`);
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
