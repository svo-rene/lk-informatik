// Alles Sichtbare als Text: Blöcke und Struktogramm als HTML, die drei Welten als SVG.
import { esc } from '../../js/kern.js';
import { BLOECKE, HUETE, WAHL, FARBEN, BREITE, HOEHE, stuecke, felder, istBlock, form, skripte, liesKarte, zeige, alsZahl, voll } from './modell.js';

// ---------------------------------------------------------------- Blöcke
// o: { fest: ohne Eingabefelder, stand, pfade: Map Block → Pfad }
const wahlListe = (art, o) => (art === 'v' ? o.stand.variablen : art === 'figur' ? o.stand.spiel.figuren.map((f) => f.name) : art === 'ziel' ? ['Rand', ...o.stand.spiel.figuren.map((f) => f.name)] : art === 'bild' ? Object.keys(FIGUREN) : WAHL[art]);
const ANZEIGE = { bild: (x) => FIGUREN[x]?.[0] ?? x };
function feld(x, b, p, o) {
  const w = b.w?.[x.f], zeig = ANZEIGE[x.art] ?? String, daten = `data-p="${p}" data-s="${x.f}" data-t="${x.art}"`;
  if (istBlock(w)) return `<span class="blk-in" ${o.fest ? '' : daten}>${block(w, `${p}.w.${x.f}`, o)}</span>`;
  if (x.art === 'b') return `<span class="blk-loch" ${o.fest ? '' : daten}></span>`;
  if ('zt'.includes(x.art)) return o.fest ? `<span class="blk-ein ${x.art}">${esc(w ?? '') || ' '}</span>` : `<input class="blk-ein ${x.art}" ${daten} value="${esc(w ?? '')}" size="${Math.max(2, String(w ?? '').length)}" ${x.art === 'z' ? 'inputmode="decimal"' : ''} aria-label="${x.name ? esc(x.name) : x.art === 'z' ? 'Zahl' : 'Text oder Zahl'}" autocomplete="off" spellcheck="false">`;
  if (o.fest) return `<span class="blk-wahl">${x.art === 'farbe' ? `<i style="background:${FARBEN[w]}"></i>` : ''}${esc(zeig(w ?? '…'))}</span>`;
  const l = wahlListe(x.art, o); return `<select class="blk-wahl" ${daten} style="width:${Math.max(2, zeig(w ?? '').length) + 4.5}ch" aria-label="Auswahl">${(l.includes(w) ? l : [w ?? '', ...l]).map((n) => `<option value="${esc(n)}"${n === w ? ' selected' : ''}>${esc(zeig(n) || '…')}</option>`).join('')}</select>`;
}
const satz = (t, b, p, o) => stuecke(t).map((x) => (typeof x === 'string' ? `<span>${esc(x.trim())}</span>` : feld(x, b, p, o))).join('');
function inhalt(b, p, o) {
  if (b.a === 'var' || b.a === 'par') return `<span>${esc(b.n)}</span>`;
  if (b.a === 'ruf') return `<span>${esc(b.n)}</span>` + felder(b, skripte(o.stand)).map((x) => `<span class="blk-name">${esc(x.name)}</span>${feld(x, b, p, o)}`).join('');
  return satz(BLOECKE[b.a].t, b, p, o);
}
export function block(b, p, o) {
  o.pfade?.set(b, p); const d = BLOECKE[b.a], f = form(b), an = o.fest ? '' : ` data-b="${p}"`;
  if (f !== 'befehl') return `<span class="blk ${f} g-${d.g}"${an}>${inhalt(b, p, o)}</span>`;
  const mund = (k, n) => `<div class="blk-k"${o.fest ? '' : ` data-l="${p}.${n}"`}>${liste(k, `${p}.${n}`, o)}</div>`;
  return `<div class="blk befehl g-${d.g}${d.k ? ' mund' : ''}"${an}><div class="blk-z">${inhalt(b, p, o)}</div>${d.k ? mund(b.k ?? [], 'k') : ''}${d.k === 2 ? `<div class="blk-z"><span>sonst</span></div>${mund(b.k2 ?? [], 'k2')}` : ''}${d.k ? `<div class="blk-z unterteil">${d.fuss ? satz(d.fuss, b, p, o) : ''}</div>` : ''}</div>`;
}
export const liste = (l, p, o) => l.map((b, i) => block(b, `${p}.${i}`, o)).join('');
export function skript(s, i, o) {
  const neuPar = (n) => `<span class="blk wert g-eigene"${o.fest ? '' : ` data-neu="${esc(JSON.stringify({ a: 'par', n }))}"`}><span>${esc(n)}</span></span>`;
  return `<div class="skript"${o.fest ? '' : ` data-i="${i}"`}><div class="blk hut g-${s.art === 'def' ? 'eigene' : 'ablauf'}"${o.fest ? '' : ` data-b="${i}"`}><div class="blk-z"><span>${esc(s.art === 'def' ? `definiere ${s.name}` : '')}</span>${s.art === 'def' ? (s.p ?? []).map(neuPar).join('') : satz(HUETE[s.art], s, i, o)}</div></div><div class="blk-k haupt"${o.fest ? '' : ` data-l="${i}.k"`}>${liste(s.k, `${i}.k`, o)}</div></div>`;
}
/** Alle Skripte einer Welt ohne Bedienelemente, für Dokument und PDF */
export function bloeckeFest(s0) {
  const s = voll(s0), o = { fest: true, stand: s }, alle = (l) => l.filter((x) => x.k.length || x.art !== 'start').map((x, i) => skript(x, i, o)).join('');
  if (s.welt !== 'spiel') { const h = alle(skripte(s)); return h && `<div class="skripte fest">${h}</div>`; }
  return s.spiel.figuren.map((f) => { const h = alle(f.skripte); return h && `<div class="skripte fest"><h4>${esc(f.name)}</h4>${h}</div>`; }).join('');
}

// ---------------------------------------------------------------- Struktogramm in Worten
export function inWorten(b, s) {
  if (!istBlock(b)) return b === undefined || b === '' ? '…' : String(b);
  if (b.a === 'var' || b.a === 'par') return b.n;
  if (b.a === 'ruf') return b.n + (felder(b, skripte(s)).length ? ` (${felder(b, skripte(s)).map((x) => `${x.name}: ${inWorten(b.w?.[x.f], s)}`).join(', ')})` : '');
  const vn = b.w?.v || '…';
  if (b.a === 'setze') return `${vn} ← ${inWorten(b.w?.n, s)}`; if (b.a === 'aendere') { const t = inWorten(b.w?.n, s), ab = !istBlock(b.w?.n) && alsZahl(t) < 0; return `${vn} ← ${vn} ${ab ? '−' : '+'} ${ab ? t.trim().slice(1) : t}`; }
  if (b.a === 'sage') return `Ausgabe: ${inWorten(b.w?.t, s)}`; if (b.a === 'frage') return `Eingabe: ${vn} (${b.w?.x ?? 'ganze Zahl'})`;
  const eng = (x) => (istBlock(x) && ['und', 'oder', 'rechne'].includes(x.a) ? `(${inWorten(x, s)})` : inWorten(x, s));
  return stuecke(BLOECKE[b.a].t).map((x) => (typeof x === 'string' ? x : 'zt b'.includes(x.art) ? eng(b.w?.[x.f]) : ANZEIGE[x.art]?.(b.w?.[x.f]) ?? b.w?.[x.f] ?? '…')).join('');
}
const zeile = (t) => `<div class="s">${esc(t)}</div>`;
function nsdListe(l, s) { return l.length ? l.map((b) => nsd(b, s)).join('') : '<div class="s leer">–</div>'; }
function nsd(b, s) {
  const bed = () => inWorten(b.w?.b, s).replace(/\?$/, '');
  if (b.a === 'falls' || b.a === 'sonst') return `<div class="v"><div class="kopfzeile"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0L50 100L100 0" fill="none" stroke="currentColor" stroke-width="1.3" vector-effect="non-scaling-stroke"/></svg><span>${esc(bed())}?</span><small>ja</small><small>nein</small></div><div class="arme"><div>${nsdListe(b.k, s)}</div><div>${nsdListe(b.k2 ?? [], s)}</div></div></div>`;
  if (b.a === 'bis') return `<div class="w fussw"><div>${nsdListe(b.k, s)}</div><div class="s">wiederhole, bis ${esc(bed())}</div></div>`;
  if (b.k) return `<div class="w">${zeile(b.a === 'solange' ? `wiederhole, solange ${bed()}` : inWorten(b, s))}<div>${nsdListe(b.k, s)}</div></div>`;
  return zeile(inWorten(b, s));
}
export function bloeckeStruktogramm(s0) {
  const s = voll(s0);
  return skripte(s).filter((x) => x.k.length).map((x) => `<figure><h3>${esc(x.art === 'start' ? 'Hauptprogramm' : x.art === 'def' ? x.name + (x.p?.length ? ` (${x.p.join(', ')})` : '') : x.art === 'taste' ? `Taste ${x.w?.t}` : 'Beim Anklicken')}</h3><div class="nsd">${nsdListe(x.k, s)}</div></figure>`).join('');
}

// ---------------------------------------------------------------- Käferwelt, 40 Einheiten je Feld
const F = 40, xy = (k) => k.split(',').map((n) => +n * F + F / 2);
export const TEIL = {
  baum: '<path d="M-4 8h8v9h-8z" fill="#7a4a22"/><circle r="15" cy="-3" fill="#1f7a3d"/><circle cx="-5" cy="-8" r="6" fill="#3c9a57"/>',
  beere: '<path d="M0-7C1-12 5-13 8-12" stroke="#2f7d3b" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="-4" cy="3" r="6.5" fill="#c81e3a"/><circle cx="5" cy="1" r="6.5" fill="#e0304c"/><circle cx="-6" cy="1" r="1.6" fill="#fff"/><circle cx="3" cy="-1" r="1.6" fill="#fff"/>',
  pilz: '<path d="M-5 1h10l1 13h-12z" fill="#f2e3c6"/><path d="M-15 3a15 13 0 0 1 30 0z" fill="#b5651d"/><circle cx="-6" cy="-3" r="2.5" fill="#fff"/><circle cx="4" cy="-6" r="2" fill="#fff"/><circle cx="9" cy="-1" r="1.6" fill="#fff"/>',
  kaefer: '<g stroke="#15181d" stroke-width="2" stroke-linecap="round"><path d="M-7-10l-3-6M1-11l0-6M8-9l4-5M-7 10l-3 6M1 11l0 6M8 9l4 5"/></g><circle cx="11" r="7" fill="#15181d"/><circle cx="14" cy="-3" r="1.8" fill="#fff"/><circle cx="14" cy="3" r="1.8" fill="#fff"/><ellipse cx="-2" rx="14" ry="12" fill="#e2382a"/><path d="M-16 0H11" stroke="#15181d" stroke-width="1.8"/><circle cx="-8" cy="-6" r="2.6" fill="#15181d"/><circle cx="-8" cy="6" r="2.6" fill="#15181d"/><circle cx="1" cy="-6" r="2.4" fill="#15181d"/><circle cx="1" cy="6" r="2.4" fill="#15181d"/>',
};
/** k: Welt aus liesKarte oder aus einem Lauf. winkel zählt über 360° weiter, damit der Käfer nicht rückwärts herumwirbelt */
export function kaeferwelt(k, { winkel = 90 * k.d, feld } = {}) {
  const b = k.b * F, h = k.h * F, setz = (menge, t) => [...menge].map((n) => { const [x, y] = xy(n); return `<g transform="translate(${x} ${y})">${TEIL[t]}</g>`; }).join('');
  return `<svg viewBox="-2 -2 ${b + 4} ${h + 4}" class="welt" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Welt des Käfers"><rect width="${b}" height="${h}" fill="#dcefc9"/><path d="${Array.from({ length: k.b + 1 }, (_, i) => `M${i * F} 0V${h}`).join('')}${Array.from({ length: k.h + 1 }, (_, i) => `M0 ${i * F}H${b}`).join('')}" stroke="#a9cc8e" stroke-width="1.5"/>${feld ? `<rect x="${feld[0] * F}" y="${feld[1] * F}" width="${F}" height="${F}" fill="#fff8"/>` : ''}${setz(k.beere, 'beere')}${setz(k.pilz, 'pilz')}${setz(k.baum, 'baum')}<g class="kaefer" style="transform:translate(${k.x * F + F / 2}px,${k.y * F + F / 2}px) rotate(${-winkel}deg)">${TEIL.kaefer}</g></svg>`;
}
export const feldVon = (svg, e, k) => { const r = svg.getBoundingClientRect(), z = Math.min(r.width / (k.b * F + 4), r.height / (k.h * F + 4)), x = (e.clientX - r.left - (r.width - (k.b * F + 4) * z) / 2) / z - 2, y = (e.clientY - r.top - (r.height - (k.h * F + 4) * z) / 2) / z - 2, i = Math.floor(x / F), j = Math.floor(y / F); return i >= 0 && j >= 0 && i < k.b && j < k.h ? [i, j] : null; };

// ---------------------------------------------------------------- Zeichnung der Schildkröte
const TIER = '<g stroke="#14502b" stroke-width="1.5"><ellipse cx="9" cy="-8" rx="5" ry="3.4" transform="rotate(-40 9 -8)" fill="#4aa564"/><ellipse cx="9" cy="8" rx="5" ry="3.4" transform="rotate(40 9 8)" fill="#4aa564"/><ellipse cx="-9" cy="-8" rx="5" ry="3.2" transform="rotate(40 -9 -8)" fill="#4aa564"/><ellipse cx="-9" cy="8" rx="5" ry="3.2" transform="rotate(-40 -9 8)" fill="#4aa564"/><circle cx="17" r="5.5" fill="#4aa564"/><ellipse rx="13" ry="11" fill="#1f7a3d"/><path d="M-6-5L0-8L6-5V5L0 8L-6 5zM-6-5L-11-6M6-5L11-6M-6 5L-11 6M6 5L11 6M0-8V-11M0 8V11" fill="none"/></g><circle cx="19" cy="-2" r="1.2"/><circle cx="19" cy="2" r="1.2"/>';
const z1 = (x) => +x.toFixed(2);
/** Bild der Schildkröte. rahmen [x0, y0, x1, y1] hält den Ausschnitt fest, sonst passt er sich an. */
export function schildkroete(t, { winkel = t.r, tier = true, rahmen } = {}) {
  let [x0, y0, x1, y1] = rahmen ?? [-200, -150, 200, 150]; const mit = (x, y, r) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, -y - r); y1 = Math.max(y1, -y + r); };
  for (const s of t.bild) if (s.von) { mit(...s.von, 10); mit(...s.nach, 10); } else if (s.punkt) mit(...s.punkt, s.d / 2 + 5);
  if (tier) mit(t.x, t.y, 24);
  const teile = t.bild.map((s) => (s.von ? `<path d="M${z1(s.von[0])} ${z1(-s.von[1])}L${z1(s.nach[0])} ${z1(-s.nach[1])}" stroke="${FARBEN[s.f]}" stroke-width="${s.b}" stroke-linecap="round"/>` : s.punkt ? `<circle cx="${z1(s.punkt[0])}" cy="${z1(-s.punkt[1])}" r="${s.d / 2}" fill="${FARBEN[s.f]}"/>` : `<path d="M${s.flaeche.map(([x, y]) => `${z1(x)} ${z1(-y)}`).join('L')}z" fill="${FARBEN[s.f]}"/>`)).join('');
  return `<svg viewBox="${z1(x0)} ${z1(y0)} ${z1(x1 - x0)} ${z1(y1 - y0)}" class="welt" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Zeichnung der Schildkröte"><rect x="${z1(x0)}" y="${z1(y0)}" width="${z1(x1 - x0)}" height="${z1(y1 - y0)}" fill="#fff"/>${teile}${tier ? `<g class="tier" style="transform:translate(${z1(t.x)}px,${z1(-t.y)}px) rotate(${-winkel}deg)"${t.unten ? '' : ' opacity=".55"'}>${TIER}</g>` : ''}</svg>`;
}

// ---------------------------------------------------------------- Spielfiguren, schauen im Original nach rechts
export const FIGUREN = {
  fuchs: ['Fuchs', '<path d="M-26 6C-34 0-32-14-22-14C-20-6-16-2-8 2z" fill="#d9641e"/><path d="M-27-6C-31-10-28-15-22-14l2 5z" fill="#fff"/><ellipse cx="-3" cy="6" rx="17" ry="11" fill="#e8762b"/><path d="M-14 13v10h5v-8M8 13v10h5V12" fill="#7a3510"/><path d="M6-20l5 9h8l5-9 3 14-9 13-13-4-4-9z" fill="#e8762b"/><path d="M12 2l8-6 6 1-7 11z" fill="#fff"/><circle cx="15" cy="-5" r="2" fill="#15181d"/><circle cx="26" cy="-1" r="2.6" fill="#15181d"/>'],
  maus: ['Maus', '<path d="M-20 8C-32 8-24-6-30-10" fill="none" stroke="#c98a94" stroke-width="3" stroke-linecap="round"/><ellipse cx="-3" cy="5" rx="19" ry="12" fill="#98a0ad"/><circle cx="10" cy="-8" r="8" fill="#98a0ad"/><circle cx="10" cy="-8" r="4.5" fill="#e7b3bb"/><path d="M8-4C18-6 26 2 26 6C22 11 12 12 6 10z" fill="#98a0ad"/><circle cx="17" cy="1" r="2" fill="#15181d"/><circle cx="26" cy="5" r="2.4" fill="#d6647a"/>'],
  geist: ['Geist', '<path d="M-20 24V-4a20 20 0 0 1 40 0v28l-7-6-6 6-7-6-7 6-6-6z" fill="#7b5bd6"/><circle cx="1" cy="-5" r="6" fill="#fff"/><circle cx="14" cy="-5" r="5" fill="#fff"/><circle cx="3.500" cy="-5" r="3" fill="#15181d"/><circle cx="16" cy="-5" r="2.6" fill="#15181d"/>'],
  rakete: ['Rakete', '<path d="M-20-8L-34 0l14 8z" fill="#ffb02e"/><path d="M-20-4L-27 0l7 4z" fill="#fff2b8"/><path d="M-12-9L-22-20H-10L2-10zM-12 9L-22 20H-10L2 10z" fill="#d62f1f"/><path d="M-20-10H8C20-10 28-3 31 0C28 3 20 10 8 10H-20z" fill="#e9edf3"/><path d="M14-9.500C22-8 28-3 31 0C28 3 22 8 14 9.500z" fill="#d62f1f"/><circle cx="4" r="5" fill="#2a50d8" stroke="#8a919c" stroke-width="2"/>'],
  komet: ['Komet', '<path d="M-34-12L0-16L6 12L-30 14L-14 4L-34 2L-16-4z" fill="#ffb02e"/><path d="M4-20l13 4 9 13-3 14-12 8-15-3-7-12 3-15z" fill="#7d6a5a"/><circle cx="8" cy="-6" r="4" fill="#5d4d40"/><circle cx="16" cy="6" r="3" fill="#5d4d40"/><circle cx="2" cy="7" r="2.500" fill="#5d4d40"/>'],
  stern: ['Stern', '<path d="M0-24L7-8L24-7L11 4L15 21L0 12L-15 21L-11 4L-24-7L-7-8z" fill="#ffc629" stroke="#b98500" stroke-width="2" stroke-linejoin="round"/>'],
  muenze: ['Münze', '<circle r="18" fill="#ffc629" stroke="#b98500" stroke-width="3"/><circle r="12" fill="none" stroke="#e0a300" stroke-width="2"/><path d="M-3-7h5v14M-4 7h11" fill="none" stroke="#8a6200" stroke-width="3"/>'],
  apfel: ['Apfel', '<path d="M0-12C2-20 6-22 10-22" fill="none" stroke="#7a4a22" stroke-width="3" stroke-linecap="round"/><path d="M4-15C8-22 16-20 17-18C14-12 8-12 4-15z" fill="#3c9a57"/><path d="M0-10C-8-16-20-10-19 3C-18 14-9 22-3 20C-1 19 1 19 3 20C9 22 18 14 19 3C20-10 8-16 0-10z" fill="#d62f1f"/><ellipse cx="-10" cy="-1" rx="3" ry="5" fill="#fff" opacity=".6"/>'],
  korb: ['Korb', '<path d="M-22-6C-20-30 20-30 22-6" fill="none" stroke="#8a5a2b" stroke-width="4"/><path d="M-28-6H28L22 22H-22z" fill="#c48a4a"/><path d="M-27 1H27M-25 9H25M-23 16H23M-16-6l3 28M0-6v28M16-6l-3 28" stroke="#8a5a2b" stroke-width="2.500"/><path d="M-30-8H30v6H-30z" fill="#8a5a2b"/>'],
  ball: ['Ball', '<circle r="20" fill="#f0532d"/><path d="M-20 0H20M0-20V20M-14-14C-4-6-4 6-14 14M14-14C4-6 4 6 14 14" fill="none" stroke="#7a1c06" stroke-width="2.500"/>'],
  schlaeger: ['Schläger', '<rect x="-42" y="-9" width="84" height="18" rx="9" fill="#2a50d8"/><rect x="-34" y="-5" width="68" height="4" rx="2" fill="#9db2ff"/>'],
  mauer: ['Mauer', '<rect x="-30" y="-30" width="60" height="60" fill="#b9532f"/><path d="M-30-10H30M-30 10H30M0-30V-10M-15-10V10M15-10V10M0 10V30" stroke="#f0d9c9" stroke-width="3"/>'],
  fisch: ['Fisch', '<path d="M-14 0L-30-13V13z" fill="#f08a00"/><path d="M-18 0C-10-16 16-18 28 0C16 18-10 16-18 0z" fill="#ffab3d"/><path d="M4-13C0-4 0 4 4 13" fill="none" stroke="#fff" stroke-width="5"/><circle cx="17" cy="-3" r="2.800" fill="#15181d"/>'],
  hai: ['Hai', '<path d="M-18 2L-34-14L-28 4L-34 16z" fill="#5b7390"/><path d="M-4-10L-6-27L12-11z" fill="#5b7390"/><path d="M-22 2C-10-16 18-16 32 0C24 5 24 5 20 5L25 9C12 16-8 14-22 2z" fill="#6f89a8"/><path d="M-10 9C4 14 16 13 25 9L20 5C10 9-2 9-10 9z" fill="#e9edf3"/><circle cx="19" cy="-4" r="2.200" fill="#15181d"/><path d="M4-3v8M8-3v8" stroke="#48607c" stroke-width="2"/>'],
};
export const GRUND = {
  wiese: ['Wiese', '<path d="M-240-180H240V180H-240z" fill="#bfe6fb"/><circle cx="180" cy="-125" r="26" fill="#ffd257"/><path d="M-240 60C-140 20-60 90 40 55S190 40 240 70V180H-240z" fill="#8fca6b"/><path d="M-240 110C-120 80 0 140 120 105S220 110 240 115V180H-240z" fill="#74b550"/>'],
  weltall: ['Weltall', `<path d="M-240-180H240V180H-240z" fill="#101535"/>${Array.from({ length: 60 }, (_, i) => `<circle cx="${(i * 137) % 480 - 240}" cy="${(i * 89) % 360 - 180}" r="${i % 5 ? 1 : 2}" fill="#fff" opacity="${i % 3 ? 0.6 : 1}"/>`).join('')}`],
  meer: ['Meer', '<path d="M-240-180H240V180H-240z" fill="#1f7fae"/><path d="M-240-180H240V-60C120-30-60-90-240-50z" fill="#3a9cc9"/><path d="M-240 150C-160 120-80 160 0 140S160 130 240 150V180H-240z" fill="#e2cf93"/><path d="M-190 150c-8-24 8-34 0-60M-176 150c8-20-8-34 2-52M170 146c-8-24 8-34 0-60" fill="none" stroke="#1d6b4c" stroke-width="6" stroke-linecap="round"/>'],
  feld: ['Weiß', '<path d="M-240-180H240V180H-240z" fill="#fff"/>'],
};
const liegt = (r) => { const w = ((r % 360) + 360) % 360; return w > 90 && w < 270; };
export const figurBild = (f) => `<g transform="translate(${z1(f.x)} ${z1(-f.y)}) scale(${f.g / 100}) ${f.fest ? (liegt(f.r) ? 'scale(-1 1)' : '') : `rotate(${-f.r})${liegt(f.r) ? ' scale(1 -1)' : ''}`}">${FIGUREN[f.bild]?.[1] ?? ''}</g>`;
export function spielfeld(s, figuren, { wahl, vars = [] } = {}) {
  const blase = (f) => { const t = f.sag.length > 34 ? f.sag.slice(0, 33) + '…' : f.sag, b = Math.max(34, t.length * 8.2 + 18), x = Math.min(236 - b, Math.max(-236, f.x + 14)), y = Math.max(-176, -f.y - 26 * f.g / 100 - 34); return `<g transform="translate(${z1(x)} ${z1(y)})"><path d="M12 24l-4 13 16-13z" fill="#fff"/><rect width="${b}" height="27" rx="10" fill="#fff" stroke="#15181d" stroke-width="1.500"/><text x="${b / 2}" y="18.500" text-anchor="middle" font-size="14" fill="#15181d">${esc(t)}</text></g>`; };
  return `<svg viewBox="${-BREITE / 2} ${-HOEHE / 2} ${BREITE} ${HOEHE}" class="welt spiel" xmlns="http://www.w3.org/2000/svg" font-family="Plex, sans-serif" role="img" aria-label="Spielfeld">${(GRUND[s.spiel.grund] ?? GRUND.wiese)[1]}${figuren.filter((f) => f.da !== false).map((f) => `<g data-f="${esc(f.id)}">${wahl === f.id ? `<circle cx="${z1(f.x)}" cy="${z1(-f.y)}" r="${36 * f.g / 100}" fill="none" stroke="#fff" stroke-width="5"/><circle cx="${z1(f.x)}" cy="${z1(-f.y)}" r="${36 * f.g / 100}" fill="none" stroke="#15181d" stroke-width="2" stroke-dasharray="5 4"/>` : ''}${figurBild(f)}</g>`).join('')}${figuren.filter((f) => f.da !== false && f.sag).map(blase).join('')}${vars.map(([n, w], i) => { const t = `${n}: ${zeige(w)}`; return `<g transform="translate(-232 ${-172 + i * 28})"><rect width="${t.length * 8 + 18}" height="23" rx="6" fill="#fff" opacity=".9"/><text x="9" y="16.500" font-size="14" font-weight="600" fill="#15181d">${esc(t)}</text></g>`; }).join('')}</svg>`;
}
/** Startwelt als Bild, für Dokument und PDF */
export function startbild(s0) { const s = voll(s0); return s.welt === 'kaefer' ? kaeferwelt(liesKarte(s.kaefer.karte)) : s.welt === 'spiel' ? spielfeld(s, s.spiel.figuren.map((f) => ({ ...f, sag: '' }))) : ''; }
