import { voll, ergebnis, TITEL } from './modell.js';
/*[z-bild*/ import { raster } from './zeichnen.js'; /*]*/
export const endungen = ['pbm'];
export function formate(s0) {
  const s = voll(s0), t = s.offen === 'ueben' ? '' : ergebnis(s), l = []; /*[z-bild*/ if (s.offen === 'bild') { const z = s.bild; l.push({ titel: 'Bild als SVG', endung: 'svg', name: 'Pixelbild', typ: 'image/svg+xml', mach: () => raster(z).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" ') }); if (z.tiefe === 1) l.push({ titel: 'Bild als PBM', endung: 'pbm', name: 'Pixelbild', info: 'Ein Bildformat, das nur aus Text besteht: Größe und dann die Bits.', mach: () => `P1\n${z.b} ${z.h}\n${t}\n` }); } /*]*/
  if (t) l.push({ titel: 'Nur das Ergebnis als Text', endung: 'txt', name: TITEL[s.offen], mach: () => t + '\n' }); return l;
}
export async function lies(d, alt) { const t = (await d.text()).replace(/#.*$/gm, '').trim(), m = /^P1\s+(\d+)\s+(\d+)\s+([01\s]+)$/.exec(t); if (!m) throw new Error('Das ist kein PBM-Bild als Text.'); const [b, h] = [+m[1], +m[2]], p = m[3].replace(/\s/g, ''); if (b > 32 || h > 32) throw new Error('Das Bild darf höchstens 32 mal 32 Pixel haben.'); if (p.length < b * h) throw new Error(`In der Datei stehen zu wenige Pixel für ${b} mal ${h}.`); return { stand: { ...voll(alt), offen: 'bild', bild: { b, h, tiefe: 1, pixel: p.slice(0, b * h) } } }; }
export const kennt = (j) => (j?.umrechnen && j.komplement ? j : null);
