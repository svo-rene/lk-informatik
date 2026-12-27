// PDF: Zeichnung, Tabelle, getestete Wörter, Grammatik, regulärer Ausdruck
import * as M from './modell.js';
import { automatBild } from './zeichnen.js';
import { teil, unter, tab, satz, angaben, quelltext, zeichnung } from '../../js/blatt.js';

const liste = (t) => [...new Set(String(t ?? '').split('\n').map((x) => x.trim()).filter(Boolean))].slice(0, 200), leer = (w) => (w === 'ε' ? '' : w), menge = (l) => `{ ${l.join(', ')} }`;
/*[a-tab*/ function tabelle(a) {
  const u = M.uebergaenge(a), n = (id) => { const z = a.zustaende.find((x) => x.id === id); return (z?.start ? '→ ' : '') + (z?.name ?? '?') + (z?.end ? ' *' : ''); }, nach = (x) => M.nameVon(a, x.nach), e = (t) => t || 'ε';
  if (a.typ === 'TM') return tab(['Zustand', 'liest', 'schreibt', 'Richtung', 'neuer Zustand'], u.map((x) => [n(x.von), x.l, x.s, x.r, nach(x)]), 'mittig');
  if (a.typ === 'DKA' || a.typ === 'NKA') return tab(['Zustand', 'Eingabe', 'Kellerspitze', 'neuer Zustand', 'neue Spitze'], u.map((x) => [n(x.von), e(x.l), e(x.k), nach(x), e(x.s)]), 'mittig');
  const al = M.alphabet(a); if (u.some((x) => x.l === '')) al.push('');
  return tab(['Zustand', ...al.map(e), ...(a.typ === 'MOORE' ? ['Ausgabe'] : [])], a.zustaende.map((z) => [n(z.id), ...al.map((c) => { const l = u.filter((x) => x.von === z.id && x.l === c).map((x) => nach(x) + (a.typ === 'MEALY' ? ' / ' + e(x.aus) : '')); return a.typ === 'NEA' ? (l.length ? `{${l.join(', ')}}` : '∅') : l.join(', '); }), ...(a.typ === 'MOORE' ? [e(z.aus)] : [])]), 'mittig');
} /*]*/
/*[a-sim*/ function woerter(a, worte) { return tab(['Wort', 'Ergebnis'], worte.map((w) => { const r = M.simuliere(a, leer(w)); return [w, r.ausgabe !== undefined ? `Ausgabe ${r.ausgabe || 'ε'}` : r.ok ? 'akzeptiert' : 'abgelehnt']; })); } /*]*/

export function bericht(s) {
  const a = s.automat, da = a.zustaende.length > 0, keller = a.typ === 'DKA' || a.typ === 'NKA', al = da ? M.alphabet(a) : [], worte = [...new Set([...(a.wort ? [a.wort] : []), ...liste(s.worte)])];
  let regex = ''; const aus = s.regex?.trim();
  if (aus) { regex = quelltext(aus, false); /*[a-sim*/ try { const n = M.regexZuNea(aus); regex += tab(['Wort', 'Ergebnis'], liste(s.rworte).map((w) => [w, M.akzeptiert(n, leer(w)) ? 'passt' : 'passt nicht'])); } catch (e) { regex += satz(e.message); } /*]*/ }
  return teil(M.TYPEN[a.typ], da && zeichnung(automatBild(a)),
    da && angaben([['Zustände', menge(a.zustaende.map((z) => z.name))], ['Eingabealphabet', al.length ? menge(al) : ''], ['Startzustand', M.startVon(a)?.name], ['Endzustände', ['MEALY', 'MOORE'].includes(a.typ) ? '' : menge(a.zustaende.filter((z) => z.end).map((z) => z.name))], ['Kellerboden', keller ? a.boden : ''], ['akzeptiert mit', keller ? (a.akz === 'keller' ? 'leerem Keller' : 'Endzustand') : '']]),
    /*[a-tab*/ da && a.kanten.length > 0 && unter('Übergangstabelle', tabelle(a), satz('→ Startzustand, * Endzustand')), /*]*/
    /*[a-sim*/ da && worte.length > 0 && unter('Getestete Wörter', woerter(a, worte)) /*]*/)
    /*[a-gram*/ + teil('Grammatik', s.grammatik?.trim() && quelltext(s.grammatik, false)) /*]*/
    /*[a-regex*/ + teil('Regulärer Ausdruck', regex) /*]*/;
}
