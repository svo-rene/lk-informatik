import { ausZip, ausFilius } from './fls.js';
import { alsFilius } from './fls-schreiben.js';
import { planBild } from './zeichnen.js';
export const endungen = ['fls'];
export const formate = (s) => (s.plan.knoten.length ? [{ titel: 'Filius', endung: 'fls', name: 'Netz', info: s.plan.knoten.some((k) => k.vlan || k.nics?.some((c) => c.vlan)) ? 'VLANs gehen in dieser Datei verloren.' : '', mach: () => alsFilius(s.plan) }, { titel: 'Bild', endung: 'svg', name: 'Netz', typ: 'image/svg+xml', mach: () => planBild(s.plan) }] : []);
export async function lies(d, alt) { const r = ausFilius(await ausZip(await d.arrayBuffer(), /konfiguration\.xml$/)); return { stand: { ...alt, plan: r.plan }, hinweise: r.hinweise }; }
export const kennt = (j) => (Array.isArray(j?.plan?.knoten) ? j : null);
