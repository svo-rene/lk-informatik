// PDF: jedes Blatt als Zeichnung, bei Projektplänen auch die Angaben als Tabelle (auf dem Bild sind sie gekürzt)
import { ARTEN } from './arten.js';
import { DRUCK } from './formen.js';
import { bildSvg } from './zeichnen.js';
/*[g-zeiten*/ import { rechneNetz, kritischText } from './modell.js'; /*]*/
import * as P from './planung.js';
import { teil, unter, tab, satz, quelltext, zeichnung } from '../../js/blatt.js';

const zahl = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const mehr = (b) => {
  /*[art-kanban*/ if (b.art === 'kanban') return unter('Karten', tab(['Aufgabe', 'Spalte', 'zuständig', 'Tags', 'Endtermin'], b.spalten.flatMap((sp) => P.inSpalte(b, sp.id).map((k) => [k.text, sp.titel, k.wer, (k.tags ?? []).join(', '), k.bis ? P.schreibDatum(k.bis) : ''])), 'klein')); /*]*/
  /*[art-gantt*/ if (b.art === 'gantt') return unter('Vorgänge', b.beginn && satz(`Beginn des Projekts: ${P.schreibDatum(b.beginn)}`), tab(['Vorgang', `Start (${b.einheit})`, 'Dauer', 'Vorgänger'], b.vorgaenge.map((v) => [v.text, v.start, v.meilenstein ? 'Meilenstein' : `${zahl(v.dauer)} ${v.dauer === 1 ? b.einheit : P.EINHEIT[b.einheit]}`, v.nach.map((id) => P.vorgang(b, id)?.text).filter(Boolean).join(', ')]), 'klein')); /*]*/
  /*[g-zeiten*/ if (b.art === 'netzplan' && !b.verdeckt) { const r = rechneNetz(b); return r && r.ordnung.length ? unter('Zeiten', tab(['Vorgang', 'Dauer', 'FA', 'FE', 'SA', 'SE', 'GP'], r.ordnung.map((n) => { const z = r.R.get(n.id); return [n.text, n.dauer, ...[z.FA, z.FE, z.SA, z.SE, z.GP].map(zahl)]; }), 'klein'), satz(`Dauer ${zahl(r.dauer)}, ${kritischText(b, r)}`)) : ''; } /*]*/
  /*[art-syntax*/ if (b.art === 'syntax') return unter('EBNF', quelltext(b.text, false)); /*]*/
  return '';
};
export function bericht(s) { return s.blaetter.map((b) => { const t = ARTEN[b.art].titel, bild = bildSvg(b, DRUCK, { rand: 6 }); return bild ? teil(b.name && b.name !== t ? `${b.name} (${t})` : t, zeichnung(bild), mehr(b)) : ''; }).join(''); }
