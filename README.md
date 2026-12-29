# Leistungskurs Informatik – Kurswebseite

Statische Webseite für den Leistungskurs Informatik, veröffentlicht mit GitHub Pages.

- Branch `main`: Quellen (`inhalt/`, `vorlage/`, `bauen.py`)
- Branch `gh-pages`: fertig gebaute Seite, wird von `python bauen.py --veroeffentlichen` jedes Mal neu geschrieben;
  Ordner, die nur online liegen (z. B. `pythonia`), bleiben erhalten, außer sie stehen in `ONLINE_ENTFERNEN` in `bauen.py`
  Das Spiel `helgrind` ist eine Kopie aus dem Repo `svo-rene/helgrind`: Nach Änderungen dort die Dateien in diesen Ordner kopieren. Der alte Ordner `tiefenwissen` leitet nur noch dorthin weiter.
  (bricht ab, wenn auf GitHub in `main` Änderungen liegen, die lokal fehlen: dann erst `git pull origin main`)

## Aufbau

```
inhalt/
  kurs.json                         Titel, Reihenfolge der Lernbereiche, Bildnachweise
  lb6-sprachen-automaten/
    bereich.json                    Nummer, Titel, Kurztext, Kapitel mit ihren Themen
    6-2-formale-sprache/
      thema.json                    Nummer, Titel, Unterseiten (Reiter)
      index.html                    Einführung: Theorie, Beispiele, „Das Wichtigste“, Grundaufgaben
      uebungen.html                 Übungen: weitere Aufgaben, Notebooks, Übungen für zu Hause
      vertiefung.html               Vertiefung: anspruchsvolle Aufgaben, Lösungswege
    img/  vid/  material/  notebooks/   Dateien, in den Seiten verlinkt als ../img/… usw.
vorlage/                            Stylesheets, Skripte, Icon der Seite
plattform/                          Informatiklabor (Automaten, Netzwerke, Python, Logik, Datenbank, Diagramme), online unter /labor/
bauen.py                            erzeugt _site/ aus inhalt/
```

Die Seiten in `inhalt/` enthalten nur den Seiteninhalt (ohne `<html>`, `<head>`).
Kopf, Seitenleiste, Reiter und Blättern erzeugt `bauen.py`.
Die Kästen (`merke`, `aufgabe`, `beispiel klappbar`, `hinweis`, `praxisbezug` …) sind dieselben wie in OPAL.

## Ausführbarer Python-Code

Ein Codeblock `<pre class="ausfuehrbar"><code class="language-python">…</code></pre>` bekommt die Knöpfe
„Ausführen“ und „Ändern“. Ausgeführt wird mit [Natter](https://github.com/wi-wissen/Natter) im Browser
(wird erst beim ersten Klick geladen). Natter kann keine eigenen Module aus Nachbardateien, kein `csv`,
kein `typing`, keine Typangaben an Attributen (`self.x: int = …`) und kein `pow(a, b, m)` –
solche Blöcke nicht markieren. Alle anderen Codeblöcke bekommen nur „Kopieren“.

## Schriftliche Rechnungen

Rechnungen, bei denen Ziffern untereinanderstehen müssen, als `<pre class="rechnung">`. `bauen.py` macht daraus
ein Kästchen-Raster (eine Ziffer je Kästchen, Kommas untereinander):

```
Übertrag: | . 1 1 1 1 . . .
          | 0 0 1 0 1 1 0 1
+         | 0 0 0 1 0 1 1 0 # (22)
---
          | 0 1 0 0 0 0 1 1
```

- Felder mit `|` trennen; das letzte Feld ist die Zahl, alles davor Beschriftung, nach ` # ` eine Notiz.
- Zahl ohne Leerzeichen: ein Kästchen je Zeichen (`0,0625`); mit Leerzeichen: je Stück (`(1)` = Überlauf, `.` = leer).
- `---` zieht den Ergebnisstrich, eine Beschriftung „Übertrag“ macht die Zeile klein.

## Informatiklabor

`plattform/` ist eine eigenständige Webanwendung. `bauen.py` kopiert sie nach `_site/labor/` und ergänzt den Rückweg zur Kursseite,
Impressum und Datenschutz. Die Kopfzeile teilt die Seite in Kurs, Labor und
Spiele. Die Simulationen des Kurses bekommen eine Kachel im Labor, die Spiele stehen auf `spiele.html` (Bild jeweils:
`vorlage/werkzeuge/<name>.webp`, 800 × 500). Auf den Themenseiten kommen die Verweise ins Labor von selbst: „Im Labor lösen“ an jeder Aufgabe,
deren Nummer in `plattform/aufgaben/liste.json` steht, und die passenden Apps nach `LABOR_THEMEN` in `bauen.py`. Eine Themenseite kann direkt eine Aufgabe oder App öffnen, zum Beispiel mit
`<a href="../../labor/index.html#aufgabe-zahlenschloss">` oder `<a href="../../labor/index.html#netz">`.
Aufbau, eigene Aufgaben und Tests stehen in [plattform/README.md](plattform/README.md).

## Neues Thema anlegen

1. Ordner `inhalt/<lernbereich>/<nr-name>/` mit `thema.json`, `index.html` und bei Bedarf `uebungen.html`, `vertiefung.html` anlegen
   (am einfachsten ein vorhandenes Thema kopieren).
2. Den Ordnernamen in `bereich.json` beim passenden Kapitel eintragen.
3. Weitere Reiter (z. B. eine interaktive Zusatzseite) in `thema.json` unter `seiten` ergänzen,
   mit `"zusatz": true` bekommt der Reiter die Marke „interaktiv“.

## Videos und Übungen anderer Anbieter

In `inhalt/` ganz normal als `<iframe src="https://…" title="Titel des Videos">` einfügen. `bauen.py` macht daraus einen Platzhalter,
geladen wird erst nach einem Klick; YouTube-Adressen werden auf `youtube-nocookie.com` umgestellt.
Das gilt nur für Themenseiten, nicht für fertige HTML-Dateien in `material/`. Kommt ein neuer Anbieter dazu,
gehört er auch in die Datenschutzerklärung (`datenschutzseite` in `bauen.py`).

## Impressum und Datenschutz

Beide Seiten erzeugt `bauen.py`. Anschrift, E-Mail und (freiwillig) Telefon stehen in `impressum.json`: `impressum.beispiel.json` kopieren,
umbenennen, ausfüllen. Die Datei wird nicht eingecheckt und muss auf jedem Rechner liegen, von dem aus veröffentlicht wird.
Fehlt sie, stehen Platzhalter auf der Seite und `bauen.py` warnt.

## Lokal ansehen und veröffentlichen

```
python bauen.py --zeigen
```

Dann http://localhost:8000 öffnen. Wenn alles passt: Änderungen committen und pushen, dann

```
python bauen.py --veroeffentlichen
```

## Was nicht hierher gehört

Musterlösungen, Leistungskontrollen, Klausuren, Abiturmaterial, Schülerarbeiten und Material mit ungeklärten Rechten.
