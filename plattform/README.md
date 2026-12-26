# Informatiklabor

Sechs Werkzeuge für den Informatikunterricht in Sek I und Sek II, die ohne Installation und ohne Konto im Browser laufen.
Rechts steht die App, links ein Markdown-Dokument: eigene Notizen oder eine Übungsaufgabe, die sich selbst prüft.

| App | Adresse | Vorbild | Öffnet Dateien von dort |
| --- | --- | --- | --- |
| Automaten, Grammatiken, reguläre Ausdrücke | `#automaten` | FLACI | JSON |
| Netzwerke | `#netz` | Filius | `.fls` |
| Python mit Debugger, Turtle, Kara, GUI-Designer, Struktogramm | `#python` | Thonny, GuiPy | `.py` |
| Logik | `#logik` | LogicSim | `.lsim` |
| Datenbank | `#daten` | DB Browser for SQLite | `.sqlite`, `.sql`, `.csv` |
| Diagramme: ER-Modell, Relationen, UML, Struktogramm, Ablaufplan, Netzplan, Baum, Mindmap, Syntaxdiagramm | `#diagramme` | keins | eigenes JSON |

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
js/apps.js, js/bilder.js         Liste der Apps, Kachelbilder
apps/<name>/ansicht.js           Oberfläche einer App
apps/<name>/modell.js u. a.      Rechenteil ohne Oberfläche, wird von den Tests benutzt
aufgaben/liste.json, *.md        Übungsaufgaben
vendor/                          Natter (Python), sql.js, CodeMirror mit markdown-it, Schriften
```

Eine weitere App braucht einen Eintrag in `js/apps.js`, ein Kachelbild in `js/bilder.js` und `apps/<name>/ansicht.js` mit
`export default { leer(), bild(stand), pruefe(stand, angaben), mount(el, ctx) }`. `mount` gibt `{ holen(), setzen(stand), weg() }` zurück.

## Eigene Aufgabe

1. `aufgaben/<name>.md` schreiben.
2. In `aufgaben/liste.json` eintragen: `slug` (Dateiname), `titel`, `app`, `stufe` („Klasse 8“ oder „Leistungskurs“), `thema`.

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
| logik | `formel: f = a & !b`, `gatter` (erlaubte Arten), `hoechstens` (Anzahl Gatter) |
| netz | `geraete`, `ping`, `dns`, `http`, `dhcp` |
| python | `aufruf: f(2) = 4`, `eingabe`, `ausgabe`, `enthaelt`, `ohne`, `fehlerfrei`, `beeren`, `datei` |
| daten | `ergebnis` (Muster-Abfrage), `reihenfolge: ja`, `enthaelt`, `ohne`, `tabelle`, `schluessel`, `fremdschluessel`, `stimmt` |
| diagramme | immer `art`; dann `entitaet: Kurs(Nr*, Name)`, `beziehung: A 1 - n B (Attribute)`, `relation: Name(Nr*, ↑FremdNr)`, `klasse: Name(attribute; methoden)`, `verbindung: A 1 aggregation 0..16 B`, `nachricht: A -> B: text`, `paket: P2 2 nach P1`, `dauer`, `kritisch`, `praeordnung`, `inordnung`, `postordnung`, `ebenen`, `suchbaum: ja`, `hoehe`, `knoten`, `kante: A -> B: text`, `sauber: ja`; Struktogramm und Ablaufplan werden mit `eingabe`, `ausgabe`, `aufruf` ausgeführt; mehrere erlaubte Namen mit <code>&#124;</code>, zusätzliche Teile erlaubt `weitere: ja` |

Die mitgelieferten Aufgaben zeigen alle Schreibweisen. Die Angaben sind im Browser lesbar, wer sucht, findet also die Lösung.
Für Leistungskontrollen ist das Labor nicht gedacht.

## Grenzen

- Python: kein pandas, kein sklearn, kein Zuweisungsausdruck (`:=`). Vorhanden sind unter anderem turtle, tkinter, guizero, matplotlib, numpy und pygame zero in Auszügen.
- Netzwerke: kein Heimrouter (NAT) und kein VLAN. Beim Öffnen einer Filius-Datei nennt die App, was fehlt.
- Browserspeicher: rund 5 MB für alles zusammen. Bei größeren Datenbanken warnt das Labor, dann als Datei speichern.
