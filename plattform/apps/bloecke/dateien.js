import { Lauf, skripte, voll, lesbar } from './modell.js';
import { schildkroete } from './zeichnen.js';
/*[b-python*/ import { bloeckeAlsPython } from './modell.js'; /*]*/
export const endungen = [];
export function formate(s0) {
  const s = voll(s0), l = []; if (!skripte(s).some((x) => x.k.length)) return l;
  /*[b-python*/ if (s.welt !== 'spiel') l.push({ titel: 'Python-Programm', endung: 'py', name: 'programm', mach: () => bloeckeAlsPython(s) }); /*]*/
  if (s.welt === 'schildkroete') l.push({ titel: 'Bild der Schildkröte', endung: 'svg', name: 'Zeichnung', typ: 'image/svg+xml', mach: () => schildkroete(new Lauf(s).durch().t, { tier: false }) });
  return l;
}
export async function lies() { return null; }
export function kennt(j) {
  if (!['kaefer', 'schildkroete', 'spiel'].includes(j?.welt) || !j[j.welt]) return null;
  if (!lesbar(j)) throw new Error('Die Datei enthält Blöcke, die diese Fassung nicht kennt, oder ist beschädigt.');
  return j;
}
