import { machZip, liesZip } from '../../js/zip.js';
import { endung, istBild, istSeite, hauptseite, baueSeite, VORLAGE } from './modell.js';
/*[beispiele*/ import { BEISPIELE } from './beispiele.js'; /*]*/
const BILDTYP = { png: 'image/png', gif: 'image/gif', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml' }, WEBGRENZE = 2e6, TEXTE = ['html', 'htm', 'css', 'js', 'svg', 'txt', 'json'];
const lesen = (b) => { try { return new TextDecoder('utf-8', { fatal: true }).decode(b).replace(/\r\n/g, '\n'); } catch { return new TextDecoder('windows-1252').decode(b).replace(/\r\n/g, '\n'); } };
const hinein = (n, b) => { if (TEXTE.includes(endung(n))) return lesen(b); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return `data:${BILDTYP[endung(n)]};base64,${btoa(s)}`; }, heraus = (t) => (/^data:[\w/+.-]+;base64,/.test(t) ? Uint8Array.from(atob(t.slice(t.indexOf(',') + 1)), (c) => c.charCodeAt(0)) : t);
export const webName = (n) => n.trim().replace(/[^\wÄÖÜäöüß./-]+/g, '_').replace(/^\/+/, '');
export const endungen = ['html', 'htm', 'css', 'js'], auch = ['zip', ...Object.keys(BILDTYP)];
export function formate(s) {
  const d = s.dateien, n = s.offen, seite = hauptseite(d); return [
    { titel: 'Alle Dateien', endung: 'zip', name: 'Webseite', info: 'Entpackt und mit einem Doppelklick auf index.html läuft die Seite in jedem Browser.', mach: () => machZip(Object.fromEntries(Object.entries(d).map(([k, t]) => [k, heraus(t)]))) },
    seite && { titel: 'Eine einzige HTML-Datei', endung: 'html', name: seite.replace(/\.\w+$/, ''), typ: 'text/html', info: 'Gestaltung, Programm und Bilder stecken mit in der Datei.', mach: () => baueSeite(d, seite).html },
    !istBild(n) && { titel: `Nur ${n}`, endung: endung(n), name: n.split('/').at(-1).replace(/\.\w+$/, ''), mach: () => d[n] },
  ].filter((x, i, l) => x && !(i === 2 && x.endung === 'html' && l[1] && Object.keys(d).length === 1));
}
const fremd = (n) => /\.(py|fls)$|(^|\/)konfiguration\.xml$/i.test(n); // damit gehört ein Archiv Python oder dem Netzwerk-Labor
const eintraege = (b) => [...liesZip(b).keys()].filter((n) => !/(^|\/)(__MACOSX|__pycache__|\.)/.test(n));
/** Eine gezippte Webseite: mit HTML, ohne Python-Programm und ohne Netz. Die öffnet sich auch, wenn eine andere App offen ist. */
export function istWebZip(b) { let n; try { n = eintraege(b); } catch { return false; } return n.some(istSeite) && !n.some(fremd); }
export async function lies(d, alt) {
  if (d.size > WEBGRENZE) throw new Error('Die Datei ist größer als 2 MB.'); const b = new Uint8Array(await d.arrayBuffer());
  if (endung(d.name) === 'zip') {
    const z = [...liesZip(b)].filter(([n]) => !/(^|\/)(__MACOSX|\.)/.test(n) && [...TEXTE, ...Object.keys(BILDTYP)].includes(endung(n))); if (!z.some(([n]) => istSeite(n))) { if (eintraege(b).some(fremd)) return null; throw new Error('In diesem ZIP-Archiv steckt keine HTML-Datei.'); } const erst = z[0][0].split('/')[0] + '/', ab = z.every(([n]) => n.startsWith(erst)) ? erst.length : 0, dateien = {}; let summe = 0;
    for (const [n, hol] of z) { const t = await hol(); summe += t.length; if (summe > WEBGRENZE) throw new Error('Die Dateien sind zusammen größer als 2 MB.'); dateien[n.slice(ab)] = hinein(n, t); } return { stand: { dateien, offen: hauptseite(dateien) } };
  }
  const n = webName(d.name), dateien = structuredClone(alt?.dateien ?? {}); let blatt = Object.values(dateien).every((t) => !t.trim()) || dateien['index.html'] === VORLAGE; /*[beispiele*/ blatt ||= BEISPIELE.some((x) => JSON.stringify(x.dateien) === JSON.stringify(dateien)); /*]*/
  const neu = istSeite(n) && blatt ? {} : dateien; neu[n] = hinein(n, b); return { stand: { ...alt, dateien: neu, offen: n }, name: n };
}
/** Bild einlesen, für „Bild hinzufügen“ */
export const liesBild = async (d) => { if (d.size > WEBGRENZE / 2) throw new Error('Das Bild ist größer als 1 MB. Verkleinere es zuerst.'); return [webName(d.name), hinein(d.name.toLowerCase(), new Uint8Array(await d.arrayBuffer()))]; };
export const kennt = (j) => (j?.dateien && Object.keys(j.dateien).some(istSeite) ? { ...j, offen: j.offen ?? hauptseite(j.dateien) } : null);
