import { ARTEN } from './arten.js';
import { DRUCK } from './formen.js';
import { bildSvg } from './zeichnen.js';
import { adresse } from '../../js/umgebung.js';
/** Zeichnung mit eingebetteter Schrift, damit sie überall gleich aussieht */
async function svg(b) {
  const t = bildSvg(b, DRUCK, { rand: 20 });
  try { const l = await Promise.all([400, 700].map(async (g) => { const u = new Uint8Array(await (await fetch(adresse(`vendor/schrift/ibm-plex-sans-latin-${g}-normal.woff2`))).arrayBuffer()); let z = ''; for (let i = 0; i < u.length; i += 8192) z += String.fromCharCode(...u.subarray(i, i + 8192)); return `@font-face{font-family:"IBM Plex Sans";font-weight:${g};src:url(data:font/woff2;base64,${btoa(z)})}`; })); return t.replace(/(<svg[^>]*>)/, `$1<style>${l.join('')}</style>`); } catch { return t; /* dann eben mit der Schrift des Geräts */ }
}
async function png(b) { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(await svg(b)); await i.decode(); const c = document.createElement('canvas'); c.width = i.width * 2; c.height = i.height * 2; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return new Promise((r) => c.toBlob(r, 'image/png')); }
export const endungen = [];
export const formate = (s) => { const b = s.blaetter[s.offen]; if (!bildSvg(b, DRUCK, { rand: 20 })) return []; const info = s.blaetter.length > 1 ? `Nur das Blatt „${b.name}“.` : ''; return [{ titel: 'Bild', endung: 'png', name: b.name, info, mach: () => png(b) }, { titel: 'Vektorgrafik', endung: 'svg', name: b.name, info, typ: 'image/svg+xml', mach: () => svg(b) }]; };
export const lies = async () => null;
export const kennt = (j) => (Array.isArray(j?.blaetter) && j.blaetter.length && j.blaetter.every((b) => ARTEN[b.art]) ? { offen: 0, ...j } : null);
