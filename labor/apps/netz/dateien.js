import { ausZip, ausFilius } from './fls.js';
import { alsFilius } from './fls-schreiben.js';
import { planBild } from './zeichnen.js';
import { ARTEN } from './modell.js';
import { liesZip } from '../../js/zip.js';
export const endungen = ['fls', 'zip'];
/** Was steckt in einer .zip-Datei? null: ein Python-Projekt, das nimmt Python. */
function ausArchiv(puffer) {
  let namen;
  try { namen = [...liesZip(puffer).keys()]; } catch { return true; } // beschädigt: Das sagt ausZip genauer
  if (namen.some((n) => /konfiguration\.xml$/.test(n))) return true;
  if (namen.some((n) => /\.py$/i.test(n))) return null; // auch mit .fls daneben: wie auf der Startseite
  if (namen.some((n) => /\.fls$/i.test(n))) throw new Error('In diesem ZIP-Archiv steckt eine .fls-Datei. Entpacke das Archiv zuerst und öffne dann die .fls-Datei.');
  throw new Error('In diesem ZIP-Archiv steckt weder ein Filius-Netz (projekt/konfiguration.xml) noch eine Python-Datei.');
}
export const formate = (s) => (s.plan.knoten.length ? [{ titel: 'Filius', endung: 'fls', name: 'Netz', info: s.plan.knoten.some((k) => k.vlan || k.nics?.some((c) => c.vlan)) ? 'VLANs gehen in dieser Datei verloren.' : '', mach: () => alsFilius(s.plan) }, { titel: 'Bild', endung: 'svg', name: 'Netz', typ: 'image/svg+xml', mach: () => planBild(s.plan) }] : []);
export async function lies(d, alt) {
  const puffer = await d.arrayBuffer();
  if (/\.zip$/i.test(d.name) && !ausArchiv(puffer)) return null;
  const r = ausFilius(await ausZip(puffer, /konfiguration\.xml$/));
  // Die Datei zur Fehlersuche aus dem Kurs: Wie in der Aufgabe verraten Diagnose und Hinweise hier nichts.
  if (/fehlersuche/i.test(d.name)) { r.plan.ohneHilfe = true; r.hinweise.push('Hinweise im Netzplan und die Diagnose „Wo bleibt das Paket?“ sind bei dieser Datei abgeschaltet: Die Fehler suchst du selbst.'); }
  return { stand: { ...alt, plan: r.plan }, hinweise: r.hinweise };
}
export function kennt(j) {
  const l = j?.plan?.knoten;
  if (!Array.isArray(l)) return null;
  const ganz = Array.isArray(j.plan.kabel) && l.every((k) => k && ARTEN[k.art] && (k.art === 'switch' || Array.isArray(k.nics))) && j.plan.kabel.every((c) => Array.isArray(c?.a) && Array.isArray(c?.b));
  if (ganz) return j;
  // Sieht nach einem Netz aus, ist aber kaputt: Dann nicht an andere Apps weiterreichen.
  if (l.some((k) => ARTEN[k?.art])) throw new Error('Diese Netz-Datei ist unvollständig oder beschädigt: Geräte oder Kabel fehlen. Es wurde nichts geändert.');
  return null;
}
