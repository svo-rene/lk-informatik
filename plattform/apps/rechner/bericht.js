import { teil, tab, quelltext, satz, angaben, kuerzer } from '../../js/blatt.js';
import * as M from './modell.js';
/** Programm, Bitmuster im Speicher, Ergebnis und Ablauf */
export function bericht(s0) {
  const s = { ...M.leer(), ...s0 }, m = s.modell; if (!s.quelle.trim()) return ''; const u = M.uebersetze(s.quelle, m), kopf = teil('Programm', angaben([['Rechner', `${M.MODELLE[m].titel}, ${M.MODELLE[m].info}`], ['Eingaben', s.eingaben]]), quelltext(s.quelle)); if (u.fehler.length) return kopf + teil('Fehler', ...u.fehler.map((f) => satz(`Zeile ${f.zeile}: ${f.text}`)));
  const p = M.lauf(M.starte(u.speicher, m, M.liesEingaben(s.eingaben), s.anzeige), 2000), wert = (w) => M.zeige(w, m, s.anzeige); return kopf + teil('Ergebnis', angaben([['Ausgabe', p.aus.map(wert).join(', ') || 'keine'], ['Ausgeführte Befehle', p.zyklus]]), p.fehler && satz(p.fehler), p.wartet && satz('Das Programm wartet auf eine weitere Eingabe.'))
    + teil('Speicher', tab(['Zelle', 'Name', 'Inhalt', 'als Befehl', 'als Zahl', 'am Ende'], Object.keys(u.zeilen).map((a) => [a, u.marken[a] ?? ' ', M.alsBits(u.speicher[a], m), M.entschluessle(u.speicher[a], m)?.text ?? ' ', wert(u.speicher[a]), p.speicher[a] === u.speicher[a] ? ' ' : wert(p.speicher[a])]))) /*[r-protokoll*/ + teil('Ablauf', tab(['Zyklus', 'Befehlszähler', 'Befehl', 'Akku danach', 'Sonstiges'], p.protokoll.slice(0, 60).map((x) => [x.zyklus, x.bz, x.befehl, wert(x.akku), x.sonst || ' '])), kuerzer(p.protokoll.length, 60, 'Befehlen')) /*]*/;
}
