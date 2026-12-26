// Verzeichnis der Werkzeuge. Eine neue App braucht einen Eintrag hier, ein Bild in bilder.js und apps/<name>/ansicht.js.
export const NAME = 'Informatiklabor';
export const APPS = {
  automaten: { titel: 'Automaten', text: 'Endliche Automaten, Kellerautomaten, Turingmaschinen, Grammatiken und reguläre Ausdrücke', k: '#ffc629', ki: '#1d1600' },
  netz: { titel: 'Netzwerke', text: 'Rechner verkabeln, Adressen vergeben, Server einrichten und die Pakete dabei beobachten', k: '#0b5a5e', ki: '#ffffff' },
  python: { titel: 'Python', text: 'Programmieren mit Debugger, Turtle, Kara, Fenstern und GUI-Designer', k: '#2a50d8', ki: '#ffffff' },
  logik: { titel: 'Logik', text: 'Schaltungen aus Gattern und Flipflops bauen, Wahrheitstabellen und Formeln ablesen', k: '#d63f1a', ki: '#ffffff' },
  daten: { titel: 'Datenbank', text: 'SQLite-Datenbanken öffnen oder selbst anlegen, Daten ansehen, SQL-Abfragen schreiben und Beziehungen zwischen Tabellen zeigen', k: '#5b1f4d', ki: '#ffffff' },
};
const geladen = {};
/** Ansicht einer App nachladen: { leer(), mount(el, ctx), bild(stand), pruefe(stand, spec) } */
export const ladeApp = (name) => (geladen[name] ??= import(`../apps/${name}/ansicht.js`).then((m) => m.default));
