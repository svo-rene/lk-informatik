// Sequenzdiagramme. schritte: { von, nach, text, art: 'sync'|'async'|'antwort' } | { block: 'alt'|'opt'|'loop'|'sonst'|'ende', text } | { notiz: id, text }
import { textBreite, umbruch, zeilen, r1 } from './formen.js';
/** Bedingung auf hellem Grund, damit keine Lebenslinie durch den Text läuft */
const schild = (t, x, y, F) => `<rect x="${r1(x - 4)}" y="${r1(y - 10)}" width="${r1(textBreite(t, 13) + 8)}" height="20" fill="${F.bg}"/>${zeilen([t], x, y, { F, px: 13, anker: 'start' })}`;
export const NACHRICHTEN = { sync: 'Synchron', async: 'Asynchron', antwort: 'Antwort' };
export const BLOECKE = { alt: 'Alternative (alt)', sonst: 'sonst (else)', opt: 'Optional (opt)', loop: 'Schleife (loop)', ende: 'Rahmen schließen' };
const ZEILE = 46;
/** Wohin eine neue Nachricht kommt: hinter den gewählten Schritt k. Ist ein Rahmenkopf oder „sonst“ gewählt, ans Ende dieses Zweigs. */
export function einfuegeStelle(S, k) {
  if (k === undefined || !S[k]) return S.length;
  if (!S[k].block || S[k].block === 'ende') return k + 1;
  let tief = 0, j = k + 1;
  for (; j < S.length; j++) { const b = S[j].block; if (!tief && (b === 'sonst' || b === 'ende')) break; if (b === 'ende') tief--; else if (b && b !== 'sonst') tief++; }
  return j;
}
/** Worauf eine Antwort an der Stelle wo antwortet: der jüngste Aufruf ohne Antwort. Jeder Zweig eines alt-Rahmens beginnt mit demselben Stand. */
export function aufrufZurAntwort(S, wo) {
  let offen = []; const alt = [], vorher = S.slice(0, wo);
  for (const s of vorher) {
    if (s.block === 'sonst') { if (alt.at(-1)) offen = [...alt.at(-1)]; } else if (s.block === 'ende') alt.pop(); else if (s.block) alt.push(s.block === 'alt' ? [...offen] : null);
    else if (s.art === 'sync' && s.von !== s.nach) offen.push(s); else if (s.art === 'antwort') { const i = offen.findLastIndex((x) => x.nach === s.von); if (i >= 0) offen.splice(i, 1); }
  }
  return offen.at(-1) ?? vorher.findLast((x) => x.von && x.art !== 'antwort') ?? vorher.findLast((x) => x.von);
}
export function sequenzSvg(b, F, { wahl = null } = {}) {
  const T = b.teilnehmer, S = b.schritte, ix = new Map(T.map((t, i) => [t.id, i])), B = T.map((t) => Math.max(96, textBreite(t.name, 14, true) + 30)), X = [];
  T.forEach((t, i) => { if (!i) { X.push(B[0] / 2); return; } let d = (B[i - 1] + B[i]) / 2 + 30; for (const s of S) if (s.von) { const p = ix.get(s.von), q = ix.get(s.nach); if (Math.max(p, q) === i && Math.min(p, q) === i - 1) d = Math.max(d, textBreite(s.text) + 44); else if (p === q && p === i - 1) d = Math.max(d, Math.min(200, textBreite(s.text)) + 70); } X.push(X[i - 1] + d); });
  for (const s of S) if (s.von) { const [p, q] = [ix.get(s.von), ix.get(s.nach)].sort((a, c) => a - c); if (q - p > 1) { const fehlt = textBreite(s.text) + 44 - (X[q] - X[p]); if (fehlt > 0) for (let i = q; i < X.length; i++) X[i] += fehlt; } }
  const kopfH = T.some((t) => t.art === 'akteur') ? 84 : 44; let y = kopfH + 34; const Y = S.map((s) => { const h = s.block === 'ende' ? 26 : s.block ? 44 : s.von && s.von === s.nach ? 58 : s.notiz ? umbruch(s.text, 170).length * 18 + 26 : ZEILE, r = y; y += h; return r; }), ende = y + 6, breit = Math.max(B[0] ?? 0, (X.at(-1) ?? 0) + (B.at(-1) ?? 0) / 2 + (S.some((s) => s.von && s.von === s.nach && ix.get(s.von) === T.length - 1) ? 150 : 0));
  // Aktivierungen. Jeder Zweig eines alt-Rahmens beginnt mit demselben Stand, der Balken reicht bis zur letzten Antwort.
  const akt = [], vorAlt = []; let offen = new Map(T.map((t) => [t.id, []])); const stand = () => new Map([...offen].map(([id, l]) => [id, [...l]]));
  S.forEach((s, i) => { if (s.block === 'sonst') { if (vorAlt.at(-1)) { offen = vorAlt.at(-1); vorAlt[vorAlt.length - 1] = stand(); } return; } if (s.block === 'ende') { vorAlt.pop(); return; } if (s.block) { vorAlt.push(s.block === 'alt' ? stand() : null); return; } if (!s.von) return; if (s.art === 'sync' && s.von !== s.nach) { const a = { id: s.nach, y1: Y[i], y2: null, i, l: offen.get(s.nach)?.length ?? 0 }; akt.push(a); offen.get(s.nach)?.push(a); } if (s.art === 'antwort') { const a = offen.get(s.von)?.pop(); if (a) a.y2 = Math.max(a.y2 ?? 0, Y[i]); } }); for (const a of akt) a.y2 ??= Math.max(a.y1 + 24, ...S.map((s, i) => (i > a.i && s.von === a.id ? Y[i] + 8 : 0)));
  let o = '';
  const rahmen = []; { const st = []; S.forEach((s, i) => { if (s.block && !['ende', 'sonst'].includes(s.block)) st.push({ s, i, y: Y[i], sonst: [], tief: st.length }); else if (s.block === 'sonst') st.at(-1)?.sonst.push([Y[i], s, i]); else if (s.block === 'ende') { const r = st.pop(); if (r) rahmen.push({ ...r, y2: Y[i] + 8 }); } }); while (st.length) rahmen.push({ ...st.pop(), y2: ende - 4 }); }
  T.forEach((t, i) => { const s = wahl?.t === t.id; o += `<path d="M${r1(X[i])} ${kopfH}V${ende + 14}" stroke="${F.ink2}" stroke-width="1.4" stroke-dasharray="6 5"/><path data-linie="${t.id}" d="M${r1(X[i])} ${kopfH}V${ende + 14}" stroke="transparent" stroke-width="34" style="cursor:crosshair"/>`; o += `<g data-t="${t.id}">` + (t.art === 'akteur' ? `<rect x="${r1(X[i] - B[i] / 2)}" y="0" width="${r1(B[i])}" height="${kopfH}" fill="transparent"/><circle cx="${r1(X[i])}" cy="12" r="8" fill="${F.bg}" stroke="${s ? F.wahl : F.ink}" stroke-width="1.6"/><path d="M${r1(X[i])} 20V42M${r1(X[i] - 14)} 28h28M${r1(X[i])} 42l-11 16M${r1(X[i])} 42l11 16" fill="none" stroke="${s ? F.wahl : F.ink}" stroke-width="1.6"/>${zeilen([t.name], X[i], 72, { F, fett: true })}` : `<rect x="${r1(X[i] - B[i] / 2)}" y="${kopfH - 40}" width="${r1(B[i])}" height="40" fill="${F.weich}" stroke="${s ? F.wahl : F.ink}" stroke-width="${s ? 3 : 1.6}"/>${zeilen([t.name], X[i], kopfH - 20, { F, fett: true, strich: /:/.test(t.name) })}`) + '</g>'; });
  for (const a of akt) { const x = X[ix.get(a.id)]; if (x !== undefined) o += `<rect x="${r1(x - 6 + a.l * 5)}" y="${r1(a.y1)}" width="12" height="${r1(a.y2 - a.y1)}" fill="${F.bg}" stroke="${F.ink}" stroke-width="1.4"/>`; }
  for (const r of rahmen) { const d = r.tief * 8, l = -22 + d, br = breit + 44 - 2 * d, art = r.s.block, sel = wahl?.s === r.i; o += `<rect x="${l}" y="${r.y - 14}" width="${r1(br)}" height="${r1(r.y2 - r.y + 14)}" fill="none" stroke="${sel ? F.wahl : F.ink}" stroke-width="${sel ? 2.6 : 1.4}"/><g data-s="${r.i}"><rect x="${l}" y="${r.y - 14}" width="${r1(br)}" height="28" fill="transparent"/><path d="M${l} ${r.y - 14}h50v14l-8 8h-42z" fill="${F.bg}" stroke="${F.ink}" stroke-width="1.4"/>${zeilen([art], l + 23, r.y - 3, { F, px: 13, fett: true })}${schild(`[${r.s.text}]`, l + 60, r.y - 3, F)}</g>`; for (const [sy, s, i] of r.sonst) o += `<g data-s="${i}"><rect x="${l}" y="${sy - 14}" width="${r1(br)}" height="26" fill="transparent"/><path d="M${l} ${sy - 12}h${r1(br)}" stroke="${wahl?.s === i ? F.wahl : F.ink}" stroke-width="1.4" stroke-dasharray="7 5"/>${schild(`[${s.text || 'sonst'}]`, l + 60, sy + 1, F)}</g>`; }
  S.forEach((s, i) => {
    const sel = wahl?.s === i, c = sel ? F.wahl : F.ink, sw = sel ? 2.6 : 1.6;
    if (s.notiz) { const x = X[ix.get(s.notiz)] ?? 0, l = umbruch(s.text, 170), w = Math.max(80, ...l.map((t) => textBreite(t) + 24)), h = l.length * 18 + 12; o += `<g data-s="${i}"><path d="M${r1(x - w / 2)} ${Y[i] - 12}h${r1(w - 10)}l10 10v${h - 10}h${r1(-w)}z" fill="${F.druck ? '#fff6dc' : 'light-dark(#fff6dc, #3a3115)'}" stroke="${c}" stroke-width="${sel ? 2.6 : 1.3}"/>${zeilen(l, x, Y[i] - 12 + h / 2, { F })}</g>`; return; }
    if (!s.von) { if (sel && s.block === 'ende') o += `<path d="M-22 ${Y[i] + 8}h${r1(breit + 44)}" stroke="${F.wahl}" stroke-width="3"/>`; return; }
    const p = X[ix.get(s.von)], q = X[ix.get(s.nach)]; if (p === undefined || q === undefined) return; const yy = Y[i], hat = (id, sx) => akt.some((a) => a.id === id && yy >= a.y1 && yy <= a.y2) ? sx * 6 : 0, ende2 = s.art === 'sync' ? (x, d) => `<path d="M${r1(x)} ${yy}l${-12 * d} -5v10z" fill="${c}" stroke="${c}"/>` : (x, d) => `<path d="M${r1(x - 11 * d)} ${yy - 6}L${r1(x)} ${yy}L${r1(x - 11 * d)} ${yy + 6}" fill="none" stroke="${c}" stroke-width="${sw}"/>`;
    const dash = s.art === 'antwort' ? ' stroke-dasharray="7 5"' : ''; o += `<g data-s="${i}">`;
    if (p === q) { const x = p + hat(s.von, 1), l = umbruch(s.text, 200); o += `<rect x="${r1(x)}" y="${yy - 12}" width="150" height="46" fill="transparent"/><path d="M${r1(x)} ${yy - 6}h34v28H${r1(x + 2)}" fill="none" stroke="${c}" stroke-width="${sw}"${dash}/><path d="M${r1(x + 1)} ${yy + 22}l11 -5v10z" fill="${c}"/>${zeilen(l, x + 42, yy + 8, { F, anker: 'start' })}`; } else { const d = q > p ? 1 : -1, a = p + hat(s.von, d), z = q - hat(s.nach, d); o += `<rect x="${r1(Math.min(a, z))}" y="${yy - 24}" width="${r1(Math.abs(z - a))}" height="34" fill="transparent"/><path d="M${r1(a)} ${yy}H${r1(z - (s.art === 'sync' ? 8 * d : 0))}" stroke="${c}" stroke-width="${sw}"${dash}/>${ende2(z, d)}<text x="${r1((a + z) / 2)}" y="${yy - 8}" text-anchor="middle" font-size="14" fill="${c}" stroke="${F.bg}" stroke-width="4" paint-order="stroke">${s.text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`; }
    o += '</g>';
  });
  const mitRahmen = rahmen.length ? 24 : 0;
  return { svg: o, x: -mitRahmen, y: 0, b: breit + 2 * mitRahmen, h: ende + 16, X, Y, kopfH, ende };
}
/** Nachrichten aus Zeilen „A -> B: Text“ / „A --> B: Text“ (Antwort). */
export function ausText(text) {
  const t = [], s = [], id = (n) => { let i = t.findIndex((x) => x.name === n); if (i < 0) { t.push({ id: 't' + (t.length + 1), name: n }); i = t.length - 1; } return t[i].id; };
  for (const z of text.split('\n')) { const m = z.trim().match(/^(.+?)\s*(-->|->>|->)\s*(.+?)\s*(?::\s*(.*))?$/), r = z.trim().match(/^(alt|opt|loop|sonst|else|ende|end)\b\s*(.*)$/); if (r) s.push({ block: { else: 'sonst', end: 'ende' }[r[1]] ?? r[1], text: r[2] }); else if (m) s.push({ von: id(m[1]), nach: id(m[3]), text: m[4] ?? '', art: m[2] === '-->' ? 'antwort' : m[2] === '->>' ? 'async' : 'sync' }); }
  return { teilnehmer: t, schritte: s };
}
