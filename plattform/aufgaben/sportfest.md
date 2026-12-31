# Ergebnisse vom Sportfest

In der Datenbank stehen Läuferinnen und Läufer vom Sportfest und ihre Zeiten über 100 Meter.

```app daten Sportfest
{"name":"Sportfest","bereich":"daten","skript":"CREATE TABLE Klasse (KlasseNr INTEGER PRIMARY KEY, Name TEXT);\nCREATE TABLE Laeufer (LaeuferNr INTEGER PRIMARY KEY, Vorname TEXT, KlasseNr INTEGER, Zeit REAL, FOREIGN KEY (KlasseNr) REFERENCES Klasse(KlasseNr));\nINSERT INTO Klasse VALUES (1, '9a'), (2, '9b');\nINSERT INTO Laeufer VALUES (1, 'Ada', 1, 14.2), (2, 'Ben', 1, 15.1), (3, 'Cem', 2, 13.9), (4, 'Dana', 2, 14.8), (5, 'Emil', 2, 41.7), (6, 'Fine', 1, 14.5);\n","sql":""}
```

## 1. Daten berichtigen

Drei Dinge fehlen noch:

- **Gia** aus der 9a ist 13.7 Sekunden gelaufen und bekommt die Nummer 7.
- Bei **Emil** sind zwei Ziffern vertauscht, richtig sind 14.7 Sekunden.
- **Ben** hat sich abgemeldet und wird gelöscht.

Du kannst das in der Tabelle unter „Daten“ ändern oder mit `INSERT`, `UPDATE` und `DELETE` unter „SQL“.

```pruefen daten
stimmt: SELECT COUNT(*) FROM Laeufer = 6 | In der Tabelle Laeufer stehen 6 Datensätze.
stimmt: SELECT Zeit FROM Laeufer WHERE Vorname = 'Emil' = 14.7 | Emils Zeit ist auf 14.7 Sekunden berichtigt.
stimmt: SELECT COUNT(*) FROM Laeufer WHERE Vorname = 'Ben' = 0 | Ben ist gelöscht.
stimmt: SELECT Zeit FROM Laeufer WHERE Vorname = 'Gia' AND KlasseNr = 1 = 13.7 | Gia aus der 9a ist mit 13.7 Sekunden eingetragen.
```

## 2. Bestenliste

Zeige Vorname und Zeit, die schnellsten zuerst.

```pruefen daten
reihenfolge: ja
ergebnis: SELECT Vorname, Zeit FROM Laeufer ORDER BY Zeit
```

## 3. Klassen vergleichen

Zeige für jede Klasse ihren Namen und die durchschnittliche Zeit. Du brauchst einen `JOIN` und `GROUP BY`.

```pruefen daten
enthaelt: JOIN, GROUP BY
ergebnis: SELECT k.Name, AVG(l.Zeit) FROM Klasse k JOIN Laeufer l ON k.KlasseNr = l.KlasseNr GROUP BY k.KlasseNr
```

## 4. Datenschutz

Die Schule möchte die Liste mit allen Namen ins Internet stellen. Was spricht dagegen?

```antwort

```
