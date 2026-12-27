// Was sich beim Herunterladen weglassen lässt. Im Quelltext steht jede Funktion zwischen Marken:
//   /*[name*/ … /*]*/       bleibt nur, wenn „name“ gewählt ist
//   /*[name|andere*/ … /*]*/  bleibt, wenn eine von beiden gewählt ist
// js/packen.js schneidet Abgewähltes heraus und wirft danach alles weg, was niemand mehr aufruft.
// Eintrag: [name, Titel, in der Vorlage „Klausur“ weglassen?]
export const ALLGEMEIN = [
  ['pruefen', 'Aufgaben automatisch prüfen', true],
  ['loesungen', 'Lösungen in Aufgaben zeigen', true],
  ['beispiele', 'Beispiele in den Apps', true],
  ['oeffnen', 'Dateien öffnen', true],
];
export const FUNKTIONEN = {
  automaten: [
    ['a-gram', 'Grammatiken'], ['a-regex', 'Reguläre Ausdrücke'],
    ['a-sim', 'Wörter abspielen und testen', true], ['a-tab', 'Übergangstabelle anzeigen', true],
    ['a-wandel', 'Umwandeln, minimieren und vergleichen', true], ['a-ableiten', 'Wörter ableiten, kürzeste Wörter zeigen', true],
    ['a-typ', 'Chomsky-Typ einer Grammatik bestimmen', true], ['a-hinweise', 'Hinweise auf Fehler im Automaten', true],
  ],
  netz: [['n-austausch', 'Datenaustausch mitlesen'], ['n-vlan', 'VLANs einrichten']],
  python: [
    ['p-debug', 'Debugger und Variablen'], ['p-gui', 'GUI-Designer'], ['p-vervoll', 'Wörter beim Tippen vorschlagen'], ['p-sqlite', 'Datenbanken mit sqlite3'],
    ['p-ablauf', 'Struktogramm aus dem Programm zeichnen', true], ['p-klassen', 'Klassendiagramm aus dem Programm zeichnen', true],
  ],
  logik: [
    ['l-tab', 'Wahrheitstabelle anzeigen', true], ['l-formel', 'Formeln und Normalformen ablesen', true],
    ['l-bauen', 'Schaltung aus einer Formel bauen', true], ['l-kv', 'KV-Diagramm ausfüllen'], ['l-kvpruef', 'KV-Diagramm prüfen und lösen', true], ['l-baustein', 'Eigene Bausteine anlegen'],
  ],
  daten: [
    ['d-bauen', 'Tabellen ohne SQL anlegen und ändern', true], ['d-zeilen', 'Datensätze ohne SQL ändern', true],
    ['d-create', 'CREATE-Befehle anzeigen', true], ['d-bild', 'Beziehungen als Bild'],
  ],
  diagramme: [
    ['g-erm', 'ER-Modell in Relationen umwandeln', true], ['g-sql', 'SQL aus Relationen erzeugen', true],
    ['g-klpy', 'Klassendiagramm in Python-Code umwandeln', true], ['g-pykl', 'Klassendiagramm aus Python-Code', true],
    ['g-stpy', 'Struktogramm in Python-Code umwandeln', true], ['g-pyst', 'Struktogramm aus Python-Code', true],
    ['g-zeiten', 'Zeiten und kritischen Pfad im Netzplan berechnen', true], ['g-plan', 'Netzplan und Gantt-Diagramm ineinander umwandeln', true],
    ['g-baum', 'Baum durchlaufen und einsortieren', true], ['g-hinweise', 'Hinweise auf Fehler im Diagramm', true],
  ],
  web: [['w-hinweise', 'Fehler in HTML und CSS anzeigen', true], ['w-vervoll', 'Wörter beim Tippen vorschlagen', true]],
  zahlen: [['z-weg', 'Rechenwege anzeigen', true], ['z-rechnen', 'Rechnen mit Bits', true], ['z-gleit', 'Gleitkommazahlen'], ['z-bild', 'Pixelbilder malen'], ['z-ueben', 'Übungsaufgaben']],
  rechner: [['r-protokoll', 'Ablauf als Tabelle', true], ['r-lesart', 'Zellen als Zahl und als Befehl erklären', true]],
  ki: [['i-rechnung', 'Rechenwege anzeigen', true], ['i-beste', 'Beste Gerade und bestes k finden', true], ['i-bilder', 'Eigene Bilder malen und erkennen']],
  krypto: [
    ['k-zahlen', 'RSA, Diffie-Hellman und digitale Signatur'], ['k-schritte', 'Rechenweg Schritt für Schritt zeigen', true],
    ['k-knacken', 'Geheimtexte ohne Schlüssel knacken', true], ['k-auto', 'Beim Knacken den Schlüssel vorschlagen', true],
  ],
  bloecke: [['b-python', 'Python-Text zu den Blöcken anzeigen', true], ['b-strukto', 'Struktogramm zu den Blöcken anzeigen', true]],
};
export const DIAGRAMMARTEN = ['erm', 'relationen', 'klassen', 'objekte', 'sequenz', 'anwendungsfall', 'aktivitaet', 'zustand', 'pap', 'struktogramm', 'netzplan', 'gantt', 'kanban', 'baum', 'mindmap', 'syntax', 'frei'];
/** Funktionen, die ohne eine bestimmte Diagrammart sinnlos sind */
export const BRAUCHT = { 'g-erm': ['erm', 'relationen'], 'g-sql': ['relationen'], 'g-klpy': ['klassen'], 'g-pykl': ['klassen'], 'g-stpy': ['struktogramm'], 'g-pyst': ['struktogramm'], 'g-zeiten': ['netzplan'], 'g-plan': ['netzplan', 'gantt'], 'g-baum': ['baum'] };
