// PDF: Schaltplan, Bauteile, Wahrheitstabelle, Formeln, eigene Bausteine
import * as M from './modell.js';
import { schaltungBild } from './zeichnen.js';
/*[l-kv*/ import { kvBild, term, alsGruppe } from './kv.js'; /*]*/
import { teil, unter, tab, satz, angaben, zeichnung } from '../../js/blatt.js';

/*[l-tab*/ function wahrheit(s) { const t = M.tabelle(s, 6); return t.fehler ? '' : tab([...t.einNamen, ...t.ausNamen], t.zeilen.map((z) => [...z.ein.map(Number), ...z.aus.map((x, i) => (z.schwingt?.[i] ? 'schwingt' : z.verboten?.[i] ? 'verboten' : x === null ? 'speichert' : Number(x)))]), 'mittig schmal aus-' + t.ausNamen.length) + (t.zeilen.some((z) => z.schwingt) ? satz('Die Schaltung schwingt: Wo „schwingt“ steht, kippt der Wert ständig zwischen 0 und 1.') : t.speicher ? satz('Die Schaltung ist ein Schaltwerk: Sie merkt sich etwas. Wo „speichert“ steht, hängt der Wert davon ab, was vorher war.') : ''); } /*]*/
/*[l-formel*/ function formelTeil(s) {
  try { const t = M.tabelle(s, 8); if (t.fehler) return ''; return M.formeln(s).map((x, i) => { const n = M.normalformen(t.einNamen, t.zeilen.map((z) => z.aus[i])); return angaben([[`${x.name}, abgelesen`, M.schreibeFormel(x.baum)], ['minimale DNF', n.min], ['kanonische disjunktive Normalform (KDNF)', n.dnf], ['kanonische konjunktive Normalform (KKNF)', n.knf]]); }).join(''); } catch { return ''; }
} /*]*/
export function bericht(s) {
  const zahl = new Map(); for (const t of s.teile) if (t.art !== 'text') { const n = t.art === 'modul' ? t.modul : M.ARTEN[t.art]?.titel ?? t.art; zahl.set(n, (zahl.get(n) ?? 0) + 1); }
  const module = Object.entries(s.module ?? {});
  return teil('Schaltung', s.teile.length > 0 && zeichnung(schaltungBild(s)), angaben([['Bauteile', [...zahl].map(([n, z]) => `${z} × ${n}`).join(', ')]]),
    /*[l-tab*/ s.teile.length > 0 && unter('Wahrheitstabelle', wahrheit(s)), /*]*/ /*[l-formel*/ s.teile.length > 0 && unter('Formeln', formelTeil(s)) /*]*/)
    /*[l-kv*/ + (s.kv?.werte.trim() ? teil('KV-Diagramm', angaben([['Funktion', s.kv.ziel ? `Ausgang ${s.kv.ziel}` : ''], ['Vereinfachte Formel', s.kv.formel]]), kvBild(s.kv), angaben(s.kv.gruppen.map((l, i) => [`Gruppe ${i + 1}`, `${l.length} ${l.length === 1 ? 'Feld' : 'Felder'}` /*[l-kvpruef*/ + `, ${term(s.kv.namen, alsGruppe(l))}` /*]*/]))) : '') /*]*/
    + teil('Eigene Bausteine', ...module.map(([n, m]) => unter(n, zeichnung(schaltungBild({ ...m, module: s.module, norm: s.norm })))));
}
