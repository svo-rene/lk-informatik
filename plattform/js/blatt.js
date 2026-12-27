// Bausteine für das PDF: alles als HTML-Text, damit die Tests es ohne Browser prüfen können.
import { esc } from './kern.js';

export const teil = (titel, ...inhalt) => { const i = inhalt.filter(Boolean).join(''); return i ? `<section class="b-teil"><h2>${esc(titel)}</h2>${i}</section>` : ''; };
export const unter = (titel, ...inhalt) => { const i = inhalt.filter(Boolean).join(''); return i ? `<div class="b-unter"><h3>${esc(titel)}</h3>${i}</div>` : ''; };
export const satz = (t) => (t ? `<p>${esc(t)}</p>` : '');
/** Tabelle. Zellen sind Text; eine Zeile ohne Inhalt fällt weg. */
export const tab = (kopf, zeilen, klasse = '') => (zeilen.length ? `<table class="b-tab ${klasse}"><thead><tr>${kopf.map((k) => `<th>${esc(k)}</th>`).join('')}</tr></thead><tbody>${zeilen.map((z) => `<tr>${z.map((x) => `<td>${esc(x === '' || x === null || x === undefined ? '–' : x)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '');
/** Angaben als Liste „Name: Wert“, leere fallen weg */
export const angaben = (paare) => { const l = paare.filter(([, w]) => w !== '' && w !== null && w !== undefined); return l.length ? `<dl class="b-angaben">${l.map(([n, w]) => `<div><dt>${esc(n)}</dt><dd>${esc(w)}</dd></div>`).join('')}</dl>` : ''; };
/** Quelltext mit Zeilennummern, lange Zeilen brechen unter dem Text um */
export const quelltext = (t, nummern = true) => { const z = String(t).replace(/\n+$/, '').split('\n'); return `<div class="b-code${nummern ? '' : ' ohne'}">${z.map((x, i) => `<div>${nummern ? `<i>${i + 1}</i>` : ''}<span>${esc(x) || ' '}</span></div>`).join('')}</div>`; };
/** Zeichnung (SVG-Text). Sehr breite bekommen eine Seite im Querformat, wo der Browser das kann. */
export const zeichnung = (svg) => { if (!svg) return ''; const [, b, h] = svg.match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/) ?? [0, 0, 1]; return `<figure class="b-bild${b > 1250 && b / h > 1.25 ? ' quer' : ''}">${svg}</figure>`; };
export const kuerzer = (n, grenze, was) => (n > grenze ? satz(`Gezeigt sind ${grenze} von ${n} ${was}.`) : '');
