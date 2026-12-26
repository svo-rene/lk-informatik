import { ausLogicSim } from './modell.js';
import { liesJava } from './lsim.js';
import { schaltungBild } from './zeichnen.js';
export const endungen = ['lsim'];
export const formate = (s) => (s.teile.length ? [{ titel: 'Bild', endung: 'svg', name: 'Schaltung', typ: 'image/svg+xml', mach: () => schaltungBild(s) }] : []);
export async function lies(d, alt) { const r = ausLogicSim(liesJava(await d.arrayBuffer())); return { stand: { ...r.schaltung, norm: alt.norm }, hinweise: r.unbekannt.map((x) => `Den Baustein „${x}“ gibt es hier noch nicht.`) }; }
export const kennt = (j) => (Array.isArray(j?.teile) && Array.isArray(j?.draehte) ? j : null);
