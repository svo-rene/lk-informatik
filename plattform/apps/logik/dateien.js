import { ausLogicSim } from './modell.js';
import { liesJava } from './lsim.js';
import { schaltungBild } from './zeichnen.js';
export const endungen = ['lsim'];
/** In der Datei feste helle Farben: var() und light-dark() versteht außerhalb des Browsers kaum ein Programm */
const fest = (svg) => svg.replace(/var\(--[\w-]+,\s*(#[0-9a-f]+)\)/gi, '$1').replace(/light-dark\((#[0-9a-f]+),\s*#[0-9a-f]+\)/gi, '$1');
export const formate = (s) => (s.teile.length ? [{ titel: 'Bild', endung: 'svg', name: 'Schaltung', typ: 'image/svg+xml', mach: () => fest(schaltungBild(s)) }] : []);
export async function lies(d, alt) { const j = liesJava(await d.arrayBuffer()); if (!j?.gates) throw new Error('Das ist keine LogicSim-Datei.'); const r = ausLogicSim(j); return { stand: { ...r.schaltung, norm: alt.norm }, hinweise: r.unbekannt.map((x) => `Den Baustein „${x}“ gibt es hier noch nicht.`) }; }
export const kennt = (j) => (Array.isArray(j?.teile) && Array.isArray(j?.draehte) ? j : null);
