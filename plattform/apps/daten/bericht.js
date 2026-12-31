// PDF: Tabellen mit Schlüsseln und Daten, Beziehungen, SQL-Abfragen mit Ergebnis
import * as M from './modell.js';
/*[d-bild*/ import { lege, male } from './zeichnen.js'; /*]*/
import { teil, unter, tab, satz, quelltext, zeichnung, kuerzer } from '../../js/blatt.js';

const ZEILEN = 25, ERGEBNIS = 40, zelle = (v) => (v === null ? 'NULL' : v instanceof Uint8Array ? `BLOB, ${v.length} Byte` : v === '' ? '„“' : v), klein = (n) => (n > 6 ? 'winzig' : 'klein');
const regeln = (c) => [c.nn && 'NOT NULL', c.u && 'UNIQUE', c.vorgabe !== null && c.vorgabe !== undefined && `DEFAULT ${c.vorgabe}`].filter(Boolean).join(', ');
/** Jede Abfrage auf einer Kopie ausführen. Befehle, die etwas ändern, stehen nur da: Sie sind schon gelaufen. */
function abfragen(db, sql) {
  return M.befehle(sql).map((b) => {
    let e = '';
    if (/^(select|with|values|pragma|explain)\b/i.test(b.rein)) { const r = M.fuehreAus(db, b.text)[0]; if (r?.fehler) e = satz(`Fehler: ${M.erklaere(r.fehler, db, r.ort)}`); else if (r?.spalten) e = r.zeilen.length ? tab(r.spalten, r.zeilen.slice(0, ERGEBNIS).map((z) => z.map(zelle)), klein(r.spalten.length)) + kuerzer(r.anzahl, ERGEBNIS, 'Datensätzen') : satz('Das Ergebnis ist leer.'); }
    return `<div class="b-abfrage">${quelltext(b.text, false)}${e}</div>`;
  }).join('');
}
export async function bericht(s, aktuell, wasm) {
  const db = await M.oeffne(s, wasm);
  try {
    const st = M.struktur(db), t = st.filter((x) => !x.sicht); let bild = '';
    /*[d-bild*/ if (t.length) { const r = male(lege(st, s.lage), st); bild = `<svg xmlns="http://www.w3.org/2000/svg" class="dbbild" viewBox="0 0 ${Math.ceil(r.b)} ${Math.ceil(r.h)}" width="${Math.ceil(r.b)}" height="${Math.ceil(r.h)}">${r.svg}</svg>`; } /*]*/
    const daten = teil(`Datenbank ${s.name}`, ...st.map((x) => {
        const n = db.exec(`SELECT COUNT(*) FROM ${M.q(x.name)}`)[0]?.values[0][0] ?? 0, r = db.exec(`SELECT * FROM ${M.q(x.name)} LIMIT ${ZEILEN}`)[0];
        return unter(x.sicht ? `${x.name} (Sicht)` : x.name, x.sicht ? quelltext(x.sql, false) : tab(['Spalte', 'Typ', 'Schlüssel', 'Regeln'], x.spalten.map((c) => [c.name, c.typ, [c.pk && 'Primärschlüssel', c.fk && `Fremdschlüssel auf ${c.fk.tabelle}(${M.zielspalte(c.fk, st) ?? ''})${c.fk.loeschen === 'NO ACTION' ? '' : ` ON DELETE ${c.fk.loeschen}`}`].filter(Boolean).join(', '), regeln(c)]), 'klein'), r ? tab(r.columns, r.values.map((z) => z.map(zelle)), klein(r.columns.length)) : satz('Die Tabelle ist leer.'), kuerzer(n, ZEILEN, 'Datensätzen'));
      }));
    return teil('SQL', s.sql?.trim() && abfragen(db, s.sql)) + teil('Beziehungen', zeichnung(bild)) + daten; // Abfragen zuletzt: Sie könnten die Kopie ändern
  } finally { db.close(); }
}
