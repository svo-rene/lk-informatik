// Beziehungen zwischen den Tabellen als Bild
import { zielspalte } from './modell.js';
import { esc } from '../../js/kern.js';

const Z = 24, ZB = 8.4; // Zeilenhöhe, Zeichenbreite der dicktengleichen Schrift bei 14px
/** Tabellen verteilen: links, was auf nichts verweist. lage: von Hand verschobene Tabellen { Name: [x, y] } */
export function lege(st, lage = {}) {
  const l = st.filter((t) => !t.sicht), k = new Map(), stufe = (t, n = 0) => (n > 12 ? 0 : Math.max(0, ...t.fk.filter((f) => f.tabelle.toLowerCase() !== t.name.toLowerCase()).map((f) => { const z = l.find((x) => x.name.toLowerCase() === f.tabelle.toLowerCase()); return z ? 1 + stufe(z, n + 1) : 0; }))), spalten = [];
  const wo = new Map(l.map((t) => [t, t.fk.length ? stufe(t) : 0])), auf = (a, b) => a.fk.some((f) => f.tabelle.toLowerCase() === b.name.toLowerCase());
  // Tabellen ohne eigenen Fremdschlüssel rücken direkt vor die erste, die auf sie verweist, sonst läuft die Linie durch andere hindurch.
  for (const t of l) if (!l.some((x) => x !== t && auf(t, x))) { const v = l.filter((x) => x !== t && auf(x, t)).map((x) => wo.get(x)); if (v.length) wo.set(t, Math.max(0, Math.min(...v) - 1)); }
  for (const t of l) (spalten[wo.get(t)] ??= []).push(t);
  // viele Tabellen ohne Beziehung: mehrere Spalten
  const dicht = spalten.flatMap((sp) => (sp.length > 4 ? [sp.slice(0, Math.ceil(sp.length / 2)), sp.slice(Math.ceil(sp.length / 2))] : [sp]));
  let x = 20; for (const sp of dicht) { let y = 20, br = 0; for (const t of sp) { const b = Math.max(140, ...t.spalten.map((c) => (c.name.length + c.typ.length) * 8.2 + 74), t.name.length * 9.5 + 30), hh = 34 + t.spalten.length * Z + 6; const p = lage[t.name] ?? [x, y]; k.set(t.name, { t, x: p[0], y: p[1], b, h: hh }); y += hh + 34; br = Math.max(br, b); } x += br + 110; }
  const fest = [...k.values()].filter((v) => lage[v.t.name]);
  for (const v of k.values()) {
    if (lage[v.t.name]) continue;
    for (let o; (o = fest.find((o) => o.x < v.x + v.b && v.x < o.x + o.b && o.y < v.y + v.h && v.y < o.y + o.h));) v.y = o.y + o.h + 34;
    fest.push(v);
  }
  return k;
}
/** → { b, h, svg } */
export function male(k, st) {
  let o = '', li = '', oben = ''; const alle = [...k.values()]; let W = Math.max(...alle.map((q2) => q2.x + q2.b)) + 30, H = Math.max(...alle.map((q2) => q2.y + q2.h)) + 30;
  for (const a of alle) for (const f of a.t.fk) { const b = alle.find((q2) => q2.t.name.toLowerCase() === f.tabelle.toLowerCase()); if (!b) continue; const zeile = (q2, n) => q2.y + 34 + Math.max(0, q2.t.spalten.findIndex((c) => c.name.toLowerCase() === (n ?? '').toLowerCase())) * Z + Z / 2, ya = zeile(a, f.von), yb = zeile(b, zielspalte(f, st)), links = a.x > b.x + b.b, rechts = a.x + a.b < b.x, xa = links ? a.x : a.x + a.b, xb = links ? b.x + b.b : rechts ? b.x : b.x + b.b, ra = links ? -1 : 1, rb = links ? 1 : rechts ? -1 : 1, w = Math.max(36, Math.abs(xa - xb) / 2), spa = a.t.spalten.find((c) => c.name === f.von), eins = spa?.u || spa?.pk && a.t.spalten.filter((c) => c.pk).length === 1, d = `M${xa} ${ya}C${xa + ra * w} ${ya} ${xb + rb * w} ${yb} ${xb} ${yb}`, regel = f.loeschen === 'NO ACTION' ? '' : f.loeschen, name = `${a.t.name}.${f.von} → ${b.t.name}.${zielspalte(f, st) ?? ''}${regel ? `, ON DELETE ${regel}` : ''}`;
    li += `<g class="bez" data-von="${esc(a.t.name)}" data-spalte="${esc(f.von)}" tabindex="0" role="button" aria-label="Beziehung ${esc(name)}"><title>${esc(name)}</title><path d="${d}" fill="none" stroke="transparent" stroke-width="16"/><path d="${d}" fill="none" stroke="var(--a-text)" stroke-width="2"/><text x="${xa + ra * 11}" y="${ya - 6}" text-anchor="middle">${eins ? 1 : 'n'}</text><text x="${xb + rb * 11}" y="${yb - 6}" text-anchor="middle">1</text></g>`;
    if (regel) { const mitte = (xa + 3 * (xa + ra * w) + 3 * (xb + rb * w) + xb) / 8; W = Math.max(W, mitte + regel.length * 3.7 + 8); oben += `<text class="bei" x="${mitte}" y="${(ya + yb) / 2 - 5}" text-anchor="middle">${esc(regel)}</text>`; } }
  for (const q2 of alle) o += `<g data-t="${esc(q2.t.name)}" style="cursor:move"><rect x="${q2.x}" y="${q2.y}" width="${q2.b}" height="${q2.h}" rx="4" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.5"/><path d="M${q2.x} ${q2.y + 4}a4 4 0 0 1 4-4h${q2.b - 8}a4 4 0 0 1 4 4v26h${-q2.b}z" fill="var(--a)"/><text x="${q2.x + 11}" y="${q2.y + 21}" font-weight="700" style="fill:var(--a-ink)">${esc(q2.t.name)}</text>${q2.t.spalten.map((c, i) => {
    // Primärschlüssel unterstrichen: als eigene Linie, sonst verschwinden die Unterstriche im Namen
    const y = q2.y + 34 + i * Z, x = q2.x + 11, vor = c.fk ? 1 : 0, lang = (vor + c.name.length) * ZB;
    return `<g data-s="${esc(c.name)}"><rect x="${q2.x + 1}" y="${y}" width="${q2.b - 2}" height="${Z}" fill="transparent"/><text x="${x}" y="${y + 17}"${c.pk ? ` font-weight="600" textLength="${lang}"` : ''}>${vor ? '↑' : ''}${esc(c.name)}</text>${c.pk ? `<line x1="${x + vor * ZB}" x2="${x + lang}" y1="${y + 21}" y2="${y + 21}" stroke="var(--ink)"/>` : ''}<text class="typ" x="${q2.x + q2.b - 10}" y="${y + 17}" text-anchor="end">${esc(c.typ)}</text></g>`; }).join('')}</g>`;
  return { b: W, h: H, svg: li + o + oben };
}
