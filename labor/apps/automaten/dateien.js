import { alsFlaci, ausFlaci, grammatikAusFlaci, grammatikFlaci, kantenFehler, lieseGrammatik } from './modell.js';
import { automatBild } from './zeichnen.js';
const basis = { bereich: 'automat', grammatik: '', gwort: '', regex: '', rworte: '' };
// FLACI kennt nur gültige Übergänge und Regeln: Was nicht stimmt, ginge in der Datei stillschweigend verloren.
const nurGanz = (fehler, datei) => { if (fehler) throw new Error(`${fehler.text} Berichtige das zuerst, sonst ginge es in der FLACI-Datei verloren.`); return datei(); };
export const endungen = [];
export const formate = (s) => [
  s.automat.zustaende.length && { titel: 'FLACI, Automat', endung: 'json', name: 'Automat', typ: 'application/json', mach: () => nurGanz(kantenFehler(s.automat).find((x) => !x.leer), () => JSON.stringify(alsFlaci(s.automat), null, 2)) },
  s.grammatik.trim() && { titel: 'FLACI, Grammatik', endung: 'json', name: 'Grammatik', typ: 'application/json', mach: () => nurGanz(lieseGrammatik(s.grammatik).fehler.find((x) => !x.hinweis), () => JSON.stringify(grammatikFlaci(s.grammatik), null, 2)) },
  s.automat.zustaende.length && { titel: 'Bild vom Automaten', endung: 'svg', name: 'Automat', typ: 'image/svg+xml', mach: () => automatBild(s.automat) },
].filter(Boolean);
export const lies = async () => null;
export const kennt = (j) => (j?.automat?.zustaende ? j : j?.automaton || Array.isArray(j?.States) ? { ...basis, automat: ausFlaci(j) } : j?.grammar && typeof j.text === 'string' ? { ...basis, bereich: 'grammatik', grammatik: grammatikAusFlaci(j) } : null);
