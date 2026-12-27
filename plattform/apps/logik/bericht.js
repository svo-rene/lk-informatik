// PDF: Schaltplan, Bauteile, Wahrheitstabelle, Formeln, eigene Bausteine
import * as M from './modell.js';
import { schaltungBild } from './zeichnen.js';
/*[l-kv*/ import { kvBild, term, alsGruppe } from './kv.js'; /*]*/
import { teil, unter, tab, satz, angaben, zeichnung } from '../../js/blatt.js';

/*[l-tab*/ function wahrheit(s) { const t = M.tabelle(s, 6); return t.fehler ? '' : tab([...t.einNamen, ...t.ausNamen], t.zeilen.map((z) => [...z.ein, ...z.aus].map(Number)), 'mittig schmal aus-' + t.ausNamen.length) + (t.speicher ? satz('Die Schaltung merkt sich etwas. Die Tabelle zeigt, was nach dem Anlegen der Eingänge der Reihe nach herauskommt.') : ''); } /*]*/
/*[l-formel*/ function formelTeil(s) {
  try { const t = M.tabelle(s, 8); if (t.fehler) return ''; return M.formeln(s).map((x, i) => { const n = M.normalformen(t.einNamen, t.zeilen.map((z) => z.aus[i])); return angaben([[`${x.name}, abgelesen`, M.schreibeFormel(x.baum)], ['so kurz wie möglich', n.min], ['disjunktive Normalform', n.dnf], ['konjunktive Normalform', n.knf]]); }).join(''); } catch { return ''; }
} /*]*/
export function bericht(s) {
  const zahl = new Map(); for (const t of s.teile) if (t.art !== 'text') { const n = t.art === 'modul' ? t.modul : M.ARTEN[t.art]?.titel ?? t.art; zahl.set(n, (zahl.get(n) ?? 0) + 1); }
  const module = Object.entries(s.module ?? {});
  return teil('Schaltung', s.teile.length > 0 && zeichnung(schaltungBild(s)), angaben([['Bauteile', [...zahl].map(([n, z]) => `${z} × ${n}`).join(', ')]]),
    /*[l-tab*/ s.teile.length > 0 && unter('Wahrheitstabelle', wahrheit(s)), /*]*/ /*[l-formel*/ s.teile.length > 0 && unter('Formeln', formelTeil(s)) /*]*/)
    /*[l-kv*/ + (s.kv?.werte.trim() ? teil('KV-Diagramm', angaben([['Funktion', s.kv.ziel ? `Ausgang ${s.kv.ziel}` : ''], ['Vereinfachte Formel', s.kv.formel]]), kvBild(s.kv), angaben(s.kv.gruppen.map((l, i) => [`Gruppe ${i + 1}`, `${l.length} ${l.length === 1 ? 'Feld' : 'Felder'}` /*[l-kvpruef*/ + `, ${term(s.kv.namen, alsGruppe(l))}` /*]*/]))) : '') /*]*/
    + teil('Eigene Bausteine', ...module.map(([n, m]) => unter(n, zeichnung(schaltungBild({ ...m, module: s.module, norm: s.norm })))));
}
