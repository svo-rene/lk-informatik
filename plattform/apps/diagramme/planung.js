// Gantt-Diagramm und Kanban-Board: Rechnen, Zeichnen, Prüfen. Ohne DOM.
import { textBreite, umbruch, zeilen, r1, fuell } from './formen.js';

export const EINHEIT = { Tag: 'Tage', Woche: 'Wochen', Monat: 'Monate' };
const neueId = (l, v) => { const da = new Set(l.map((x) => x.id)); let i = 1; while (da.has(v + i)) i++; return v + i; };

// ---------------------------------------------------------------- Gantt
// vorgaenge: { id, text, start (ab 1), dauer, nach: [ids], meilenstein? }. Ein Meilenstein liegt am Anfang seiner Spalte, also am Ende der vorigen.
export const letzterTag = (v) => (v.meilenstein ? v.start - 1 : v.start + v.dauer - 1);
export const vorgang = (b, id) => b.vorgaenge.find((v) => v.id === id);
export function neuerVorgang(b, o = {}, nach) { const v = { id: neueId(b.vorgaenge, 'v'), text: o.meilenstein ? 'Meilenstein' : 'Vorgang ' + (b.vorgaenge.filter((x) => !x.meilenstein).length + 1), start: 1, dauer: 2, nach: [], ...o }; const i = nach ? b.vorgaenge.indexOf(nach) + 1 : b.vorgaenge.length; b.vorgaenge.splice(i, 0, v); return v; }
/** a muss fertig sein, bevor v beginnt. */
export function haengeAn(b, v, a) {
  if (v === a) throw new Error('Ein Vorgang kann nicht auf sich selbst warten.'); if (v.nach.includes(a.id)) throw new Error('Diese Abhängigkeit gibt es schon.');
  const wartet = (x, da = new Set()) => { for (const id of x.nach) if (!da.has(id)) { da.add(id); const y = vorgang(b, id); if (y) wartet(y, da); } return da; };
  if (wartet(a).has(v.id)) throw new Error(`„${a.text}“ wartet selbst schon auf „${v.text}“, das wäre ein Kreis.`); v.nach.push(a.id);
}
export const loescheVorgang = (b, id) => { b.vorgaenge = b.vorgaenge.filter((v) => v.id !== id); for (const v of b.vorgaenge) v.nach = v.nach.filter((x) => x !== id); };
export const konflikte = (b) => b.vorgaenge.flatMap((v) => v.nach.map((id) => vorgang(b, id)).filter((a) => a && v.start <= letzterTag(a)).map((a) => [v, a]));
/** Alles, was zu früh beginnt, nach hinten schieben. → Anzahl der verschobenen Vorgänge */
export function rueckeNach(b) { const n = new Set(); for (let r = 0; r <= b.vorgaenge.length; r++) { const k = konflikte(b); if (!k.length) break; for (const [v, a] of k) if (v.start <= letzterTag(a)) { v.start = letzterTag(a) + 1; n.add(v.id); } } return n.size; }
export const projektende = (b) => Math.max(0, ...b.vorgaenge.map(letzterTag));
export const parallel = (b) => { const l = b.vorgaenge.filter((v) => !v.meilenstein); return Math.max(0, ...l.map((v) => l.filter((x) => x.start <= v.start && letzterTag(x) >= v.start).length)); };
export function liesDatum(t) { let m = String(t).trim().match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})$/); m = m ? [m[3], m[2], m[1]] : String(t).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/)?.slice(1); if (!m) return null; const d = new Date(Date.UTC(+m[0], m[1] - 1, +m[2])); return d.getUTCMonth() === m[1] - 1 && d.getUTCDate() === +m[2] ? d.toISOString().slice(0, 10) : null; }
export const schreibDatum = (iso) => iso.split('-').reverse().map(Number).join('.');
const spaltenText = (b, i) => { if (!b.beginn) return String(i); const d = new Date(b.beginn + 'T00:00:00Z'); if (b.einheit === 'Monat') { d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + i - 1); return ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'][d.getUTCMonth()]; } d.setUTCDate(d.getUTCDate() + (i - 1) * (b.einheit === 'Woche' ? 7 : 1)); return `${d.getUTCDate()}.${d.getUTCMonth() + 1}.`; };

const ZEILE = 38, KOPF = 34;
export function ganttPlanSvg(b, F, { wahl = null, bedienung = false, E } = {}) {
  const V = b.vorgaenge, titel = V.map((v) => umbruch(v.text, 190).slice(0, 2)), links = Math.max(100, ...titel.flat().map((t) => textBreite(t))) + 22, n = Math.max(bedienung ? 12 : 5, projektende(b) + (bedienung ? 2 : 0)); E ??= n <= 24 ? 34 : n <= 45 ? 22 : 12;
  const X = (t) => links + (t - 1) * E, y0 = (i) => KOPF + i * ZEILE, H = V.length * ZEILE, breit = links + n * E, schritt = [1, 2, 5, 7, 10, 20, 50, 100].find((s) => s * E >= (b.beginn ? 40 : 26)) ?? 100; let o = '', p = '';
  o += zeilen([b.einheit], links - 12, 16, { F, px: 13, anker: 'end', farbe: F.ink2 });
  for (let i = 1; i <= n; i++) { if ((i - 1) % schritt === 0) o += zeilen([spaltenText(b, i)], schritt === 1 ? X(i) + E / 2 : X(i) + 3, 16, { F, px: 13, farbe: F.ink2, anker: schritt === 1 ? 'middle' : 'start' }); }
  for (let i = 1; i <= n + 1; i++) if (E > 14 || (i - 1) % schritt === 0) p += `M${r1(X(i))} ${KOPF - 6}V${KOPF + H}`;
  for (let i = 0; i <= V.length; i++) p += `M0 ${y0(i)}H${r1(breit)}`;
  o += `<path d="${p}" stroke="${F.ink2}" stroke-width=".7" opacity=".4" fill="none"/>`;
  V.forEach((v, i) => { const sel = wahl?.v === v.id; o += `<g data-v="${v.id}"><rect x="0" y="${y0(i)}" width="${r1(links - 4)}" height="${ZEILE}" fill="${sel ? F.weich : 'transparent'}"/>${zeilen(titel[i], links - 12, y0(i) + ZEILE / 2, { F, anker: 'end', px: titel[i].length > 1 ? 13 : 14 })}</g>`; });
  V.forEach((v, j) => v.nach.forEach((id) => {
    const i = V.findIndex((x) => x.id === id), a = V[i]; if (!a) return; const zuFrueh = v.start <= letzterTag(a), sel = wahl?.dep === `${v.id}|${id}`, c = sel ? F.wahl : zuFrueh ? F.rot : F.ink, xa = X(letzterTag(a) + 1) + (a.meilenstein ? 11 : 0), ya = y0(i) + ZEILE / 2, xb = X(v.start), yb = y0(j) + ZEILE / 2, r = j > i ? 1 : -1; let d, spitze;
    if (zuFrueh) { const ym = j === i ? ya : ya + r * ZEILE / 2, ein = xb - (v.meilenstein ? 11 : 0); d = `M${r1(xa)} ${ya}h9V${ym}H${r1(ein - 14)}V${yb}H${r1(ein - 6)}`; spitze = `M${r1(ein)} ${yb}l-9 -4.5v9z`; } else { const z = v.meilenstein ? xb : xb + 8, rand = yb - r * (v.meilenstein ? 11 : ZEILE / 2 - 7); d = `M${r1(xa)} ${ya}H${r1(z)}V${r1(rand - r * 6)}`; spitze = `M${r1(z)} ${r1(rand)}l-4.5 ${-9 * r}h9z`; }
    o += `<g data-dep="${v.id}|${id}"><path d="${d}" fill="none" stroke="transparent" stroke-width="14"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${sel ? 2.8 : 1.5}"/><path d="${spitze}" fill="${c}"/></g>`;
  }));
  V.forEach((v, i) => {
    const sel = wahl?.v === v.id, y = y0(i), m = y + ZEILE / 2, x = X(v.start), w = v.dauer * E, c = sel ? F.wahl : F.ink, sw = sel ? 2.8 : 1.4;
    o += `<g data-v="${v.id}" data-balken="1" style="cursor:grab">` + (v.meilenstein ? `<circle cx="${r1(x)}" cy="${m}" r="16" fill="transparent"/><path d="M${r1(x)} ${m - 11}l11 11l-11 11l-11 -11z" fill="${fuell(v, F, F.ink)}" stroke="${c}" stroke-width="${sw}"/>` : `<rect x="${r1(x)}" y="${y + 7}" width="${r1(Math.max(4, w))}" height="${ZEILE - 14}" rx="4" fill="${fuell(v, F, F.druck ? '#a9d8bd' : 'light-dark(#a9d8bd, #2c6a4b)')}" stroke="${c}" stroke-width="${sw}"/>`) + '</g>';
    if (sel && bedienung) { const e = v.meilenstein ? x + 11 : x + w; if (!v.meilenstein) o += `<g data-rand="${v.id}" style="cursor:ew-resize"><rect x="${r1(e - 12)}" y="${y}" width="20" height="${ZEILE}" fill="transparent"/><rect x="${r1(e - 4)}" y="${m - 9}" width="8" height="18" rx="4" fill="${F.bg}" stroke="${F.wahl}" stroke-width="2"/></g>`; o += `<g data-anker="${v.id}" class="griffpunkt"><circle cx="${r1(e + 25)}" cy="${m}" r="16" fill="transparent"/><circle cx="${r1(e + 25)}" cy="${m}" r="10" fill="${F.wahl}"/><path d="M-4 0H4M1 -3.5L4.5 0L1 3.5" transform="translate(${r1(e + 25)} ${m})" fill="none" stroke="${F.bg}" stroke-width="2" pointer-events="none"/></g>`; }
  });
  if (bedienung) o += `<g data-dazu="vorgang" style="cursor:pointer"><rect x="0" y="${KOPF + H}" width="${r1(links - 4)}" height="${ZEILE}" fill="transparent"/>${zeilen(['+ Vorgang'], links - 12, KOPF + H + ZEILE / 2, { F, anker: 'end', farbe: F.ink2 })}</g>`;
  return { svg: o, x: 0, y: 0, b: breit + 2, h: KOPF + H + (bedienung ? ZEILE : 2), links, E, X, zeileBei: (y) => Math.floor((y - KOPF) / ZEILE), y0, kopf: KOPF, ZEILE };
}

// ---------------------------------------------------------------- Kanban
// spalten: { id, titel, limit? }, karten: { id, spalte, text, wer?, tags?, bis? (2027-05-03), farbe? } (Reihenfolge im Feld = Reihenfolge in der Spalte)
export const inSpalte = (b, id) => b.karten.filter((k) => k.spalte === id);
export const ueberfuellt = (b) => b.spalten.filter((s) => s.limit && inSpalte(b, s.id).length > s.limit);
export const freieId = (b) => neueId(b.karten, 'k');
export function neueKarte(b, spalte, o = {}, i) { const k = { id: neueId(b.karten, 'k'), text: 'Aufgabe', ...o, spalte: spalte ?? b.spalten[0]?.id }; legeKarte(b, k, k.spalte, i ?? Infinity); return k; }
export function neueSpalte(b, titel = 'Neue Spalte', i = b.spalten.length) { const s = { id: neueId(b.spalten, 's'), titel }; b.spalten.splice(i, 0, s); return s; }
/** Karte an Stelle i der Spalte legen, gezählt ohne die Karte selbst */
export function legeKarte(b, k, spalte, i) { b.karten = b.karten.filter((x) => x !== k); k.spalte = spalte; const z = inSpalte(b, spalte)[i]; if (z) b.karten.splice(b.karten.indexOf(z), 0, k); else b.karten.push(k); }
export const loescheSpalte = (b, id) => { b.spalten = b.spalten.filter((s) => s.id !== id); b.karten = b.karten.filter((k) => k.spalte !== id); };

const LUECKE = 12, OBEN = 48, RAND = 9;
/** Spaltenbreite: bei vielen Spalten schmaler, damit die Schrift lesbar bleibt */
const spaltenBreite = (b) => [216, 216, 216, 216, 196][b.spalten.length] ?? 184;
/** Heutiges Datum am Gerät, als 2027-05-03 */
export const heute = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
/** Endtermin vorbei? In der letzten Spalte ist die Karte erledigt. */
export const ueberfaellig = (b, k, tag = heute()) => !!k.bis && k.bis < tag && !(b.spalten.length > 1 && b.spalten.at(-1).id === k.spalte);
export const alleTags = (b) => [...new Set(b.karten.flatMap((k) => k.tags ?? []))].sort((x, y) => x.localeCompare(y, 'de'));
export const personen = (k) => (k.wer ?? '').split(',').map((x) => x.trim()).filter(Boolean);
export const allePersonen = (b) => [...new Set(b.karten.flatMap(personen))].sort((x, y) => x.localeCompare(y, 'de'));
const kuerze = (t, breite, px, fett) => { if (textBreite(t, px, fett) <= breite) return t; while (t.length > 2 && textBreite(t + '…', px, fett) > breite) t = t.slice(0, -1); return t.trimEnd() + '…'; };
const terminText = (k, spaet) => { const [j, m, t] = k.bis.split('-').map(Number); return `bis ${t}.${m}.${j === new Date().getFullYear() ? '' : j}${spaet ? ', überfällig' : ''}`; };
/** Aufteilung einer Karte: Text, Tags in Reihen, unten Endtermin und Person */
function karteMass(k, KB, spaet) {
  const innen = KB - 24, text = umbruch(k.text, innen), reihen = []; let x = Infinity;
  for (const t of k.tags ?? []) { const s = kuerze(t, innen - 14, 13), w = textBreite(s, 13) + 14; if (x + w > innen) { reihen.push([]); x = 0; } reihen.at(-1).push({ s, x, w }); x += w + 5; }
  const bis = k.bis ? terminText(k, spaet) : '', wer = k.wer ? kuerze(k.wer, innen, 13) : '', zwei = !!bis && !!wer && textBreite(bis, 13, spaet) + textBreite(wer, 13) + 10 > innen, ht = Math.max(18, text.length * 18.5), fuss = bis || wer ? (zwei ? 40 : 21) : 0;
  return { text, reihen, bis, wer, zwei, ht, h: 22 + ht + (reihen.length ? reihen.length * 24 + 5 : 0) + fuss };
}
export function karteSvg(k, F, x, y, sel, KB, spaet = false) {
  const m = karteMass(k, KB, spaet), l = x + 13, unten = y + m.h - 16; let o = `<rect x="${r1(x)}" y="${r1(y)}" width="${KB}" height="${r1(m.h)}" rx="6" fill="${fuell(k, F, F.bg)}" stroke="${sel ? F.wahl : F.ink2}" stroke-width="${sel ? 2.8 : 1.2}"/>${zeilen(m.text, l, y + 11 + m.ht / 2, { F, anker: 'start' })}`;
  m.reihen.forEach((r, i) => { const ty = y + 11 + m.ht + 8 + i * 24; for (const t of r) o += `<rect x="${r1(l + t.x)}" y="${r1(ty)}" width="${r1(t.w)}" height="20" rx="4" fill="${F.bg}" stroke="${F.ink2}" stroke-width=".9"/>${zeilen([t.s], l + t.x + t.w / 2, ty + 10, { F, px: 13 })}`; });
  if (m.bis) o += zeilen([m.bis], l, unten - (m.zwei ? 19 : 0), { F, px: 13, anker: 'start', fett: spaet, farbe: spaet ? F.rot : F.ink2 });
  if (m.wer) o += zeilen([m.wer], x + KB - 12, unten, { F, px: 13, anker: 'end', farbe: F.ink2 });
  return o;
}
export function kanbanSvg(b, F, { wahl = null, bedienung = false, ohne } = {}) {
  const SB = spaltenBreite(b), KB = SB - 2 * RAND, S = b.spalten.map((s, i) => { const l = inSpalte(b, s.id); let y = OBEN; return { s, x: i * (SB + LUECKE), n: l.length, karten: l.filter((k) => k.id !== ohne).map((k) => { const r = { k, y, h: karteMass(k, KB, ueberfaellig(b, k)).h }; y += r.h + 10; return r; }), ende: y }; }), H = Math.max(bedienung ? 260 : 160, ...S.map((s) => s.ende + (bedienung ? 40 : 6))), grund = F.druck ? '#f1f2ef' : 'var(--bg2)'; let o = '';
  for (const { s, x, n, karten, ende } of S) {
    const voll = s.limit && n > s.limit, sel = wahl?.sp === s.id, zahl = s.limit ? `${n}/${s.limit}` : String(n), zb = textBreite(zahl, 13, true) + 16, platz = SB - zb - 32; let t = s.titel; while (t.length > 3 && textBreite(t, 15, true) > platz) t = t.slice(0, -2) + '…';
    o += `<rect x="${x}" y="0" width="${SB}" height="${r1(H)}" rx="8" fill="${grund}" stroke="${sel ? F.wahl : voll ? F.rot : 'none'}" stroke-width="${sel ? 2.8 : 2}"/><g data-sp="${s.id}" style="cursor:pointer"><rect x="${x}" y="0" width="${SB}" height="${OBEN - 6}" fill="transparent"/>${zeilen([t], x + 12, 23, { F, px: 15, fett: true, anker: 'start' })}<rect x="${r1(x + SB - zb - 10)}" y="12" width="${r1(zb)}" height="22" rx="11" fill="${voll ? F.rot : F.bg}"/>${zeilen([zahl], x + SB - 10 - zb / 2, 23, { F, px: 13, fett: true, farbe: voll ? (F.druck ? '#fff' : 'light-dark(#fff, #14171c)') : F.ink2 })}</g>`;
    for (const { k, y } of karten) o += `<g data-karte="${k.id}" style="cursor:grab">${karteSvg(k, F, x + RAND, y, wahl?.k === k.id, KB, ueberfaellig(b, k))}</g>`;
    if (bedienung) o += `<g data-dazu="${s.id}" style="cursor:pointer"><rect x="${x + RAND}" y="${r1(ende)}" width="${KB}" height="32" fill="transparent"/>${zeilen(['+ Karte'], x + 23, ende + 15, { F, anker: 'start', farbe: F.ink2 })}</g>`;
  }
  const stelle = (p) => { let c = S[0]; for (const s of S) if (Math.abs(s.x + SB / 2 - p.x) < Math.abs(c.x + SB / 2 - p.x)) c = s; if (!c) return null; let i = c.karten.findIndex((k) => k.y + k.h / 2 > p.y); if (i < 0) i = c.karten.length; return { spalte: c.s.id, i, x: c.x + RAND, y: (c.karten[i]?.y ?? c.ende) - 5, w: KB }; };
  return { svg: o, x: 0, y: 0, b: Math.max(SB, S.length * (SB + LUECKE) - LUECKE), h: H, S, KB, RAND, stelle };
}

// ---------------------------------------------------------------- Hinweise und Prüfung
export function planHinweise(b) {
  if (b.art === 'kanban') return ueberfuellt(b).map((s) => ({ art: 'fehler', text: `„${s.titel}“: ${inSpalte(b, s.id).length} Karten, das WIP-Limit ist ${s.limit}.` })).concat(b.karten.filter((k) => ueberfaellig(b, k)).map((k) => ({ art: 'fehler', text: `„${k.text.split('\n')[0]}“ ist überfällig, Endtermin war der ${schreibDatum(k.bis)}` })));
  const k = konflikte(b).map(([v, a]) => ({ art: 'fehler', text: `„${v.text}“ beginnt, bevor „${a.text}“ fertig ist.` }));
  return k.length || !b.vorgaenge.length ? k : [{ art: 'info', text: `Projektdauer: ${zahl(projektende(b))} ${projektende(b) === 1 ? b.einheit : EINHEIT[b.einheit]}` }];
}
const zahl = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
export function pruefePlan(b, spec, { sag, gleich, liste, mz, erster }) {
  const nr = (t) => Number(String(t).replace(',', '.')), mind = (ist, soll, was) => sag(ist >= soll, `${ist} ${was}, verlangt sind mindestens ${soll}.`, `Erst ${ist} ${was}, verlangt sind mindestens ${soll}.`);
  if (b.art === 'gantt') {
    for (const z of mz(spec.vorgang)) {
      const m = z.match(/^(.+?)\s+([\d,.]+)(?:\s+ab\s+([\d,.]+))?(?:\s+nach\s+(.+))?$/); if (!m) { sag(false, '', `Angabe nicht verstanden: ${z}`); continue; }
      const v = b.vorgaenge.find((x) => gleich(x.text, m[1])); if (!v) { sag(false, '', `Der Vorgang ${erster(m[1])} fehlt.`); continue; }
      const soll = liste(m[4]), ist = v.nach.map((id) => vorgang(b, id)); if ((v.meilenstein ? 0 : v.dauer) !== nr(m[2])) sag(false, '', nr(m[2]) ? `${v.text}: Die Dauer stimmt nicht.` : `${v.text}: Das soll ein Meilenstein sein.`); else if (ist.length !== soll.length || !soll.every((t) => ist.some((x) => gleich(x.text, t)))) sag(false, '', `${v.text}: Prüfe die Abhängigkeiten.`); else if (m[3] && v.start !== nr(m[3])) sag(false, '', `${v.text}: Der Beginn stimmt nicht.`); else sag(true, `${v.text} stimmt.`);
    }
    const echte = b.vorgaenge.filter((v) => !v.meilenstein).length; if (spec.mindestens) mind(echte, nr(spec.mindestens), 'Vorgänge'); if (spec.parallel) { const p = parallel(b); sag(p >= nr(spec.parallel), `${p} Vorgänge laufen gleichzeitig.`, `Es sollen mindestens ${spec.parallel} Vorgänge gleichzeitig laufen.`); }
    if (spec.abhaengig) { const n = b.vorgaenge.reduce((s, v) => s + v.nach.length, 0); sag(n >= nr(spec.abhaengig), `${n} ${n === 1 ? 'Abhängigkeit ist' : 'Abhängigkeiten sind'} eingezeichnet.`, `Zeichne mindestens ${nr(spec.abhaengig) === 1 ? 'eine Abhängigkeit' : spec.abhaengig + ' Abhängigkeiten'} ein.`); }
    if (spec.konfliktfrei) { const k = konflikte(b)[0]; sag(!k && b.vorgaenge.length > 0, 'Kein Vorgang beginnt zu früh.', k ? `„${k[0].text}“ beginnt, bevor „${k[1].text}“ fertig ist.` : 'Es gibt noch keine Vorgänge.'); }
    if (spec.dauer) sag(projektende(b) === nr(spec.dauer), `Die Projektdauer beträgt ${zahl(projektende(b))}.`, `Die Projektdauer ist ${zahl(projektende(b))}, erwartet wird etwas anderes.`);
    return;
  }
  const spalte = (t) => b.spalten.find((s) => gleich(s.titel, t)); let vor = -1;
  for (const z of mz(spec.spalte)) { const s = spalte(z), i = b.spalten.indexOf(s); if (!s) sag(false, '', `Die Spalte „${erster(z)}“ fehlt.`); else if (i < vor) sag(false, '', `Die Spalte „${s.titel}“ steht an der falschen Stelle.`); else { sag(true, `Spalte „${s.titel}“ ist da.`); vor = i; } }
  for (const z of mz(spec.limit)) { const m = z.match(/^(.+?)(?:\s+(\d+))?$/), s = spalte(m[1]); sag(!!s?.limit && (!m[2] || s.limit === +m[2]), `WIP-Limit für „${s?.titel}“: ${s?.limit}.`, s?.limit ? `Das WIP-Limit für „${s.titel}“ stimmt nicht.` : `Lege ein WIP-Limit für „${erster(m[1])}“ fest.`); }
  if (spec.karten) mind(b.karten.length, nr(spec.karten), 'Karten');
  for (const z of mz(spec.karte)) { const [t, wo] = z.split(/\s*->\s*/), k = b.karten.find((x) => gleich(x.text.split('\n')[0], t)), s = k && b.spalten.find((x) => x.id === k.spalte); if (!k) sag(false, '', `Die Karte „${erster(t)}“ fehlt.`); else if (wo && !gleich(s?.titel, wo)) sag(false, '', `„${k.text.split('\n')[0]}“ liegt in der falschen Spalte.`); else sag(true, `„${k.text.split('\n')[0]}“ liegt in „${s.titel}“.`); }
  for (const z of mz(spec.zugewiesen)) { const s = spalte(z), l = s ? inSpalte(b, s.id) : [], k = l.find((x) => !personen(x).length); sag(l.length > 0 && !k, `In „${s?.titel}“ hat jede Karte eine verantwortliche Person.`, !s ? `Die Spalte „${erster(z)}“ fehlt.` : k ? `Für „${k.text.split('\n')[0]}“ ist niemand verantwortlich.` : `In „${s.titel}“ liegt noch keine Karte.`); }
  if (spec.termine) mind(b.karten.filter((k) => k.bis).length, nr(spec.termine), 'Karten mit Endtermin'); if (spec.tags) mind(alleTags(b).length, nr(spec.tags), 'verschiedene Tags');
  if (spec.verteilt) { const l = b.spalten.find((s) => !inSpalte(b, s.id).length); sag(!l, 'In jeder Spalte liegt eine Karte.', `In „${l?.titel}“ liegt noch keine Karte.`); }
  if (spec.eingehalten) { const l = ueberfuellt(b); sag(!l.length, 'Alle WIP-Limits sind eingehalten.', `In „${l[0]?.titel}“ liegen mehr Karten, als das WIP-Limit erlaubt.`); }
}
