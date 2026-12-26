import { machZip, liesZip } from '../../js/zip.js';
const BILD = { png: 'image/png', gif: 'image/gif', jpg: 'image/jpeg', jpeg: 'image/jpeg' }, end = (n) => n.split('.').pop().toLowerCase(), sauber = (n) => n.replace(/[^\wÄÖÜäöüß./-]+/g, '_'), GRENZE = 1.5e6;
const zuUrl = (b, typ) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return `data:${typ};base64,${btoa(s)}`; }, vonUrl = (u) => Uint8Array.from(atob(u.slice(u.indexOf(',') + 1)), (c) => c.charCodeAt(0));
const roh = (t) => (/^data:[\w/+.-]+;base64,/.test(t) ? vonUrl(t) : t);
/** Text aus einer Datei: UTF-8, sonst Windows-Zeichensatz (ältere Python- und CSV-Dateien) */
const alsText = (b) => { let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { t = new TextDecoder('windows-1252').decode(b); } return t.replace(/\r\n/g, '\n'); }, inhalt = (n, b) => (BILD[end(n)] ? zuUrl(b, BILD[end(n)]) : alsText(b));
export const endungen = ['py', 'zip'], auch = ['txt', 'csv', 'json', 'md', 'html', 'sql', 'png', 'gif', 'jpg', 'jpeg'];
export const formate = (s) => {
  const n = s.offen, alle = Object.keys(s.dateien), kurz = n.split('/').at(-1);
  return [{ titel: end(n) === 'py' ? 'Python' : 'Nur diese Datei', endung: end(n), name: kurz.replace(/\.\w+$/, ''), info: alle.length > 1 ? `Nur ${n}, die gerade offen ist.` : '', typ: end(n) === 'py' ? 'text/x-python' : 'text/plain', mach: () => roh(s.dateien[n]) }, alle.length > 1 && { titel: 'Alle Dateien', endung: 'zip', name: 'Python', info: alle.join(', '), mach: () => machZip(Object.fromEntries(alle.map((k) => [k, roh(s.dateien[k])]))) }].filter(Boolean);
};
export async function lies(d, alt) {
  if (d.size > GRENZE) throw new Error('Die Datei ist größer als 1,5 MB.'); const b = new Uint8Array(await d.arrayBuffer());
  if (end(d.name) === 'zip') {
    const z = [...liesZip(b)].filter(([n]) => !/(^|\/)(__MACOSX|__pycache__|\.)/.test(n) && [...endungen, ...auch].includes(end(n)) && end(n) !== 'zip'); if (!z.some(([n]) => end(n) === 'py')) throw new Error('In diesem ZIP-Archiv steckt keine Python-Datei.');
    const ordner = z[0][0].includes('/') && z.every(([n]) => n.startsWith(z[0][0].split('/')[0] + '/')) ? z[0][0].split('/')[0].length + 1 : 0, dateien = {}; let summe = 0; for (const [n, hol] of z) { const t = await hol(); summe += t.length; if (summe > GRENZE) throw new Error('Die Dateien sind zusammen größer als 1,5 MB.'); dateien[sauber(n.slice(ordner))] = inhalt(n, t); }
    const py = Object.keys(dateien).filter((n) => end(n) === 'py'); return { stand: { dateien, offen: py.find((n) => /^(main|start)\.py$/.test(n)) ?? py[0] } };
  }
  const n = sauber(d.name), dateien = structuredClone(alt.dateien ?? {}), haltepunkte = { ...alt.haltepunkte }; delete haltepunkte[n];
  if (Object.keys(dateien).length === 1 && !dateien['main.py']?.trim()) delete dateien['main.py']; // das leere Anfangsblatt braucht dann niemand mehr
  dateien[n] = inhalt(n, b); const gui = alt.gui?.datei === n ? undefined : alt.gui; return { stand: { ...alt, dateien, haltepunkte, gui, offen: n }, name: n };
}
