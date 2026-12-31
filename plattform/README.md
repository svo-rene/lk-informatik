# Informatiklabor

Zwölf Werkzeuge für den Informatikunterricht in Sek I und Sek II, die ohne Installation und ohne Konto im Browser laufen.
Rechts steht die App, links ein Markdown-Dokument: eigene Notizen oder eine Übungsaufgabe, die sich selbst prüft.

| App | Adresse | Vorbild | Öffnet | Speichert |
| --- | --- | --- | --- | --- |
| Blöcke: Käfer, Schildkröte, eigene Spiele | `#bloecke` | Blocksprachen allgemein | nur das eigene Format | `.py`, SVG |
| Webseiten mit HTML, CSS, JavaScript | `#web` | keins | `.html`, `.css`, `.js`, `.zip` | `.html`, `.zip` |
| Zahlen, Zeichen, Pixelbilder, Speichergrößen | `#zahlen` | keins | nur das eigene Format | siehe „Speichern“ |
| Modellrechner: Von-Neumann-Rechner mit Assembler | `#rechner` | der Mini-Rechner des Kurses | `.txt`, `.asm` | `.asm`, Maschinensprache |
| Verschlüsseln, Unterschreiben, Knacken | `#krypto` | keins | `.txt` | `.txt` |
| KI: Nachbarn, Baum, neuronales Netz, Regression, k-Means, Bilder | `#ki` | keins | `.csv`, `.txt`, `.tsv` | `.csv`, `.txt` |
| Automaten, Grammatiken, reguläre Ausdrücke | `#automaten` | FLACI | FLACI-JSON (Automat, Grammatik) | FLACI-JSON, SVG |
| Netzwerke | `#netz` | Filius | `.fls` | `.fls`, SVG |
| Python mit Debugger, Turtle, Kara, GUI-Designer, Struktogramm | `#python` | Thonny, GuiPy | `.py`, `.zip`, dazu Daten und Bilder | `.py`, `.zip` |
| Logik | `#logik` | LogicSim | `.lsim` | SVG |
| Datenbank | `#daten` | DB Browser for SQLite | `.sqlite`, `.sql`, `.csv` | `.sqlite`, `.sql` |
| Diagramme: ER-Modell, Relationen, UML, Struktogramm, Ablaufplan, Netzplan, Gantt-Diagramm, Kanban-Board, Baum, Mindmap, Syntaxdiagramm | `#diagramme` | keins | nur das eigene Format | PNG, SVG |

Dazu kommt bei jeder App das eigene Format `.json`. Es enthält den Stand der App und auf Wunsch das Dokument daneben, siehe „Dateien“.

Die Apps sind eigenständig geschrieben und enthalten keinen Code, keine Grafiken und keine Texte der Vorbilder. Mit deren Projekten besteht keine Verbindung.

Auf der Kursseite trägt `bauen.py` außerdem die Simulationen und Spiele des Kurses in `<script id="simulationen">` ein. Sie bekommen Kacheln
auf der Startseite und öffnen sich ebenfalls neben dem Editor. Ein Bild `vorlage/werkzeuge/<name>.webp` (800 × 500) ist Voraussetzung.

Alles liegt im Browser (localStorage, Schlüssel `labor.…`). Es gibt keinen Server und keine Abrufe von fremden Adressen.

## Starten und testen

```
npm start     # http://localhost:8080
npm test      # Node 20 oder neuer, keine Pakete nötig
```

`test/kurs.test.mjs` rechnet Aufgaben der Kursseite nach (LB 1, 6, 7, 9). `test/aufgaben.test.mjs` prüft bei jeder Aufgabe:
Der Startstand besteht die Prüfung noch nicht, die Musterlösung im Test besteht sie.

## Aufbau

```
index.html, css/, js/start.js    Startseite, geteilter Bildschirm, Dokumente, Sicherung
js/doku.js                       Markdown schreiben und lesen, besondere Blöcke
js/dateien.js, js/zip.js         Dateien speichern, erkennen und öffnen
js/bericht.js, js/blatt.js       PDF aus Dokument und Arbeitsstand
js/apps.js, js/bilder.js         Liste der Apps, Kachelbilder
js/herunterladen.js, js/packen.js, js/funktionen.js   Offline-Fassung zusammenstellen
apps/<name>/ansicht.js           Oberfläche einer App
apps/<name>/modell.js u. a.      Rechenteil ohne Oberfläche, wird von den Tests benutzt
aufgaben/liste.json, *.md        Übungsaufgaben
vendor/                          Natter (Python), sql.js, CodeMirror mit markdown-it, Schriften
```

Python läuft mit Natter (MIT-Lizenz, `vendor/natter/LICENSE.txt`). Eine Stelle in `natter-web.js` ist geändert: `importModule` fragt zuerst
`host.ersatz`. Darüber kommt `apps/python/zufall-py.js` ins Spiel, sobald ein Programm `random.seed` oder `random.Random` benutzt, und liefert dieselben
Zahlen wie Thonny. Bei einer neuen Natter-Version muss die Stelle wieder hinein. `apps/python/module-py.js` liefert `heapq`, `bisect`, `queue`, `abc`, `hashlib`, `sqlite3` und `bytes`, die Natter fehlen. Natter kennt kein `match`/`case`, kein `:=` und kein `{**d}`.

Eine weitere App braucht einen Eintrag in `js/apps.js` und `js/bericht.js`, ein Kachelbild in `js/bilder.js`, `apps/<name>/dateien.js`, `apps/<name>/bericht.js` und `apps/<name>/ansicht.js` mit
`export default { leer(), bild(stand), pruefe(stand, angaben), mount(el, ctx) }`. `mount` gibt `{ holen(), setzen(stand), weg() }` zurück.

## Dateien

„Datei öffnen“ nimmt alles an: eigene Dateien, Sicherungen, Markdown und die Formate der Vorbilder. Ziehen ins Fenster geht auch.
Die passende App öffnet sich von selbst. Eine `.csv` gehört zu Python oder zur Datenbank, je nachdem, was gerade offen ist.

Eigenes Format: `{ "art": "labor-datei", "version": 1, "app": "netz", "stand": {…}, "dokument": { "titel", "text", "aufgabe" } }`, `dokument` kann fehlen.

Ein Jupyter-Notebook (`.ipynb`) wird geteilt: Text und Code werden zum Dokument, aller Code zusammen zum Python-Programm.

Fremde Formate beschreibt jede App in `apps/<name>/dateien.js`: `formate(stand)` zum Speichern, `endungen` und `lies(datei, stand)` zum
Öffnen, `kennt(json)` für fremdes JSON. `test/dateien.test.mjs` schreibt und liest jedes Format.

„PDF“ im Dialog „Speichern“ und im Menü des Dokuments baut in `js/bericht.js` eine Druckfassung aus Dokument und Arbeitsstand, das PDF macht der
Browser im Druckfenster. Was eine App hineinschreibt, steht in `apps/<name>/bericht.js`: `bericht(stand, aktuell)` gibt HTML-Text zurück, Bausteine dafür
liefert `js/blatt.js`. `aktuell` kommt aus `ansicht.aktuell()`, etwa die Ausgabe des letzten Programmlaufs. Hinein gehört alles, was man auf dem Bild
nicht sieht, bei Netzwerken also Adressen, Routing, Dienste und Dateien. Funktionen, die in der Offline-Fassung abschaltbar sind, brauchen auch hier Marken.

## Offline-Fassung

`#herunterladen` baut im Browser eine einzelne HTML-Datei mit den gewählten Laboren, Funktionen, Diagrammarten und Aufgaben. Sie läuft ohne Netz,
die CSP der Datei erlaubt keine Verbindungen nach außen. Was abgewählt ist, steht nicht in der Datei und lässt sich deshalb nicht einschalten.

- `js/funktionen.js` nennt die Funktionen. Der dritte Eintrag `true` heißt: in der Vorlage „Klausur“ aus. `BRAUCHT` nennt Abhängigkeiten.
- Im Quelltext umschließen Marken den Code einer Funktion: `/*[p-klassen*/ … /*]*/`, mit `|` für „eine davon genügt“, verschachtelt erlaubt.
- `js/packen.js` schneidet die Marken heraus und wirft danach weg, was niemand mehr benutzt.
- `js/umgebung.js` liefert Dateien vom Server oder aus dem Paket. Eigener Code lädt Dateien nur darüber.

`test/packen.test.mjs` schaltet jede Funktion einzeln ab und an und sucht nach unbekannten Namen und verbotenen Resten.
Simulationen der Kursseite sind nicht enthalten. Die Datei sperrt keine anderen Programme oder Webseiten auf dem Rechner.

## Eigene Aufgabe

1. `aufgaben/<name>.md` schreiben.
2. In `aufgaben/liste.json` eintragen: `slug` (Dateiname), `titel`, `app`, `stufe` („Klasse 8“, „Grundkurs“ oder „Leistungskurs“, auch mehrere mit Komma), `thema`.

Neben normalem Markdown gibt es besondere Blöcke mit drei Akzentzeichen:

| Block | Wirkung |
| --- | --- |
| `app <app> <Titel>` | Stand einer App als Karte mit Knopf „In der App öffnen“. Am einfachsten: Stand in der App bauen, im Editor „App-Stand einfügen“ |
| `pruefen <app>` | Knopf „Prüfen“, der den Stand der App mit den Angaben vergleicht |
| `antwort` | Textfeld |
| `tipp <Titel>`, `loesung` | aufklappbar |

Angaben in `pruefen`, je Zeile `schlüssel: wert`:

| App | Angaben |
| --- | --- |
| automaten | `typ`, `zustaende` (höchstens), `vollstaendig: ja`, `akzeptiert`, `abgelehnt` (Wörter mit Komma), `aequivalent` (regulärer Ausdruck), `ausgabe` (Wort=Ausgabe), `bereich: grammatik` oder `regex` |
| logik | `formel: f = a & !b`, `gatter` (erlaubte Arten), `hoechstens` (Anzahl Gatter), `kv: <Formel>` (Werte, Gruppen und Formel im KV-Diagramm) |
| netz | `geraete`, `ping`, `keinping`, `dns`, `http`, `dhcp`, `vlan: PC 1 = 10; Router = trunk`, `routing: von Hand` |
| bloecke | `welt`, `enthaelt`, `ohne`, `hoechstens`, `beeren`, `steht: x,y`, `welten` (weitere Karten zum Testen), `figur: wdh 4 [vor 100 rechts 90]`, `farben`, `figuren`, `eingabe` und `ausgabe` (zeilenweise als Paare) |
| web | `seite`, `datei`, `titel`, `elemente: 2 h2, ul`, `text`, `verweis`, `stil: h1 color = red`, `skript`, `fehlerfrei` |
| zahlen | `bereich`, dann je nach Bereich `von`, `nach`, `zahl`, `bits`, `a`, `b`, `op`, `text`, `pixel`, `breite`, `hoehe`, `ergebnis`, `richtig` (Üben) |
| rechner | `rechner: klein` oder `gross`, `test: 3 5 -> 8`, `ausgabe`, `zelle`, `befehle`, `ohne`, `hoechstens` |
| krypto | `verfahren`, `richtung`, `eingabe`, `schluessel`, `p`, `q`, `e`, `g`, `a`, `b`, `ergebnis`, `mindestlaenge` |
| ki | `verfahren`, `ziel`, `k`, `testdaten`, `training`, `genauigkeit`, `fall: 5;5 -> Blau`, `neu`, `tiefe`, `klassen`, `jeklasse`, `ohne: Nr.` |
| python | `aufruf: f(2) = 4`, `eingabe`, `ausgabe`, `enthaelt`, `ohne`, `fehlerfrei`, `beeren`, `datei` |
| daten | `ergebnis` (Muster-Abfrage), `reihenfolge: ja`, `enthaelt`, `ohne`, `tabelle`, `schluessel`, `fremdschluessel`, `stimmt: SELECT … = Wert \| Klartext.` |
| diagramme | immer `art`; dann `entitaet: Kurs(Nr*, Name)`, `beziehung: A 1 - n B (Attribute)`, `relation: Name(Nr*, ↑FremdNr)`, `klasse: Name(attribute; methoden)`, `verbindung: A 1 aggregation 0..16 B`, `nachricht: A -> B: text`, `paket: P2 2 nach P1`, `dauer`, `kritisch`, `vorgang: Aufbau 2 ab 5 nach Planung, Technik` (Dauer 0 = Meilenstein), `mindestens`, `parallel`, `abhaengig`, `konfliktfrei: ja`, `spalte`, `limit: In Bearbeitung 3`, `karten` (mindestens), `karte: Text -> Spalte`, `zugewiesen: In Bearbeitung`, `termine` und `tags` (mindestens), `verteilt: ja`, `eingehalten: ja`, `praeordnung`, `inordnung`, `postordnung`, `ebenen`, `suchbaum: ja`, `hoehe`, `knoten`, `kante: A -> B: text`, `sauber: ja`; Struktogramm und Ablaufplan werden mit `eingabe`, `ausgabe`, `aufruf` ausgeführt; mehrere erlaubte Namen mit <code>&#124;</code>, zusätzliche Teile erlaubt `weitere: ja` |

Dazu:

- automaten: `typ: DKA|NKA` lässt mehrere Automatentypen zu. Bei `bereich: grammatik` ist `typ` die Nummer in der Chomsky-Hierarchie.
- bloecke: Bei `figur` ist der Drehsinn freigestellt, auch das Spiegelbild der Figur besteht.
- daten: `reihenfolge: ja` verlangt die Zeilen so wie in der Muster-Abfrage. Mit Spaltennummern (`reihenfolge: 2`) zählt nur die Folge in diesen
  Spalten der Muster-Abfrage, bei gleichen Werten ist die Reihenfolge dann frei. `stimmt` führt die Abfrage auf der bearbeiteten Datenbank aus und
  vergleicht ihren ersten Wert mit dem hinter dem letzten `=` vor dem `|`. Der Klartext danach ist die Rückmeldung.
- ki: `ohne` nennt Spalten, die kein Merkmal sein dürfen, zum Beispiel eine laufende Nummer.
- netz: `routing: von Hand` verlangt, dass das automatische Routing an allen Routern aus ist. Für Aufgaben zur Fehlersuche steht `"ohneHilfe": true`
  nicht im Prüfblock, sondern im Stand (`app netz`): Dann gibt es keine Hinweise im Netzplan und keine Diagnose, und „Prüfen“ verrät nicht, was
  wo falsch eingestellt ist.

Die mitgelieferten Aufgaben zeigen alle Schreibweisen. Die Angaben sind im Browser lesbar, wer sucht, findet also die Lösung.
Für Leistungskontrollen ist das Labor nicht gedacht.

## Grenzen

- Python: kein pandas, kein sklearn, kein `match`/`case`, kein Zuweisungsausdruck (`:=`), kein `{**d}` und keine `b"…"`-Literale. Vorhanden sind unter
  anderem turtle, tkinter, guizero, matplotlib, numpy und pygame zero in Auszügen.
- Python, eingebaute Funktionen: Es fehlen `eval`, `exec`, `format()` (f-Strings und `str.format` gehen), `dir`, `help`, `globals`, `locals`, `complex`,
  `bytearray`, `memoryview` und `ascii`. Von der Standardbibliothek fehlen unter anderem `enum`, `decimal`, `fractions`, `operator`, `logging`, `pathlib`,
  `calendar`, `threading` und `unittest`.
- GUI-Designer: Er schreibt nur zwischen den Zeilen `# GUI-Designer: Anfang (dieser Teil wird überschrieben)` und `# GUI-Designer: Ende`. Beide müssen
  wortgleich und mit ihrer Einrückung stehen bleiben. Fehlen sie, ändert er die Datei nicht und bietet an, in eine neue zu schreiben.
- Logik: LogicSim-Dateien lassen sich öffnen, aber nicht schreiben.
- Netzwerke: kein Heimrouter (NAT). VLANs gibt es an Switches und Routern, eine Filius-Datei kann sie nicht aufnehmen. Beim Öffnen einer Filius-Datei nennt die App, was fehlt.
- Browserspeicher: rund 5 MB für alles zusammen. Bei größeren Datenbanken warnt das Labor, dann als Datei speichern.
