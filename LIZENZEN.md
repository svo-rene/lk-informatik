# Lizenzen

**Leistungskurs Informatik – Kurswebseite** · © 2026 René Richter und Anne Hermsdörfer · https://svo-rene.github.io/lk-informatik/

## Was du darfst

Du darfst das Material kopieren, verändern, weitergeben und im Unterricht einsetzen, auch in veränderter Form. Bedingung ist, dass du das Original und die Autoren nennst.

| Teil | Lizenz |
| --- | --- |
| Inhalte: Texte, Aufgaben, Lösungen, Programmbeispiele, Notebooks, selbst erstellte Grafiken und Videos | [Creative Commons Namensnennung 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/deed.de) |
| Programmcode der Webseite (`bauen.py`, `folien_schutz.py`, `vorlage/seite.js`, Stylesheets, `plattform/` ohne `vendor/`) | [MIT-Lizenz](LICENSE) |

**So nennst du das Original:**

> „Leistungskurs Informatik“ von René Richter und Anne Hermsdörfer, https://svo-rene.github.io/lk-informatik/, Lizenz: CC BY 4.0. Geändert von …

## Ausgenommen

- **Fremdmaterial:** Die Dateien in der Tabelle „Fremdmaterial mit freier Lizenz“ auf der Seite [Hinweise](https://svo-rene.github.io/lk-informatik/hinweise.html) (Liste in `inhalt/kurs.json`, Feld `nachweise`) gehören ihren Urhebern und behalten deren Lizenz, zum Teil mit den Bedingungen NC (nicht kommerziell) oder SA (Weitergabe unter gleichen Bedingungen).
- **Bildschirmfotos** von Programmen (Filius, Thonny, Forgejo, DB Browser for SQLite, LibreOffice, schulKI) zeigen deren Oberflächen; sie fallen nicht unter CC BY.

## Fremde Bestandteile der Webseite

| Bestandteil | Wofür | Lizenz | Einbindung |
| --- | --- | --- | --- |
| [Natter](https://github.com/wi-wissen/Natter) (`@natterjs/web` 0.1.2) | Python-Code im Browser ausführen | MIT, © 2026 Julian Dorn · [Lizenztext](lizenzen/natter-MIT.txt) | wird unverändert von jsDelivr geladen, erst beim ersten Klick auf „Ausführen“ |
| [Natter](https://github.com/wi-wissen/Natter) (`@natterjs/web`, `@natterjs/assets` 0.2.0) in `plattform/vendor/natter/` | Python im Informatiklabor | MIT, © 2026 Julian Dorn · [Lizenztext](lizenzen/natter-MIT.txt); Bilder siehe `plattform/vendor/natter/bilder/LICENSE-ASSETS.md` | unverändert mitgeliefert |
| [sql.js](https://sql.js.org) 1.17.0 mit SQLite in `plattform/vendor/sqlite/` | Datenbanken im Informatiklabor | MIT · [Lizenztext](lizenzen/sqljs-MIT.txt); SQLite ist gemeinfrei | mitgeliefert, eine Zeile zum Laden als Modul ergänzt |
| [CodeMirror](https://codemirror.net) 6 in `plattform/vendor/editor.js` | Editoren im Informatiklabor | MIT, © Marijn Haverbeke u. a. · [Lizenztext](lizenzen/codemirror-MIT.txt) | zu einer Datei gebündelt |
| [markdown-it](https://github.com/markdown-it/markdown-it) 15.2.1 in `plattform/vendor/editor.js` | Markdown im Informatiklabor | MIT, © 2014 Vitaly Puzrin, Alex Kocharin · [Lizenztext](lizenzen/markdown-it-MIT.txt); [enthaltene kleinere Pakete](lizenzen/editor-weitere.txt) (MIT, `entities`: BSD-2-Clause) | zu einer Datei gebündelt |
| [Prism](https://prismjs.com) 1.29.0 in `vorlage/prism.js` | Syntaxfärbung | MIT, © 2012 Lea Verou · [Lizenztext](lizenzen/prism-MIT.txt) | unverändert mitgeliefert |
| Schrift IBM Plex Sans und Mono in `vorlage/schrift/` und `plattform/vendor/schrift/` | Schrift der Seite | SIL Open Font License 1.1, © 2018 IBM Corp. · [Lizenztext](lizenzen/IBMPlex-OFL.txt) | unverändert mitgeliefert |
