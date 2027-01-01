# Tabellen für den Sportverein

```app daten Leere Datenbank
{"name":"verein","bereich":"struktur","sql":""}
```

## 1. Über die Oberfläche

Lege unter „Struktur“ diese beiden Tabellen an.

| Tabelle | Spalten |
| --- | --- |
| Trainingsgruppen | **TrainingsgruppeID** (INTEGER, Primärschlüssel), Bezeichnung (TEXT), Trainer (TEXT) |
| Mitglieder | **MitgliedID** (INTEGER, Primärschlüssel), Nachname, Vorname, Geburtsdatum (TEXT), TrainingsgruppeID (INTEGER, Fremdschlüssel auf Trainingsgruppen) |

```pruefen daten
tabelle: Trainingsgruppen(TrainingsgruppeID, Bezeichnung, Trainer)
tabelle: Mitglieder(MitgliedID, Nachname, Vorname, Geburtsdatum, TrainingsgruppeID)
schluessel: Trainingsgruppen.TrainingsgruppeID
schluessel: Mitglieder.MitgliedID
fremdschluessel: Mitglieder.TrainingsgruppeID -> Trainingsgruppen
```

## 2. Daten eintragen

Trage zwei Trainingsgruppen und drei Mitglieder ein. Versuche dann, ein Mitglied in eine Gruppe zu stecken, die es nicht gibt. Was meldet die Datenbank, und wozu dient diese Prüfung (referentielle Integrität)?

```antwort

```

```pruefen daten
stimmt: SELECT COUNT(*) >= 2 FROM Trainingsgruppen = 1 | Mindestens zwei Trainingsgruppen sind eingetragen.
stimmt: SELECT COUNT(*) >= 3 FROM Mitglieder = 1 | Mindestens drei Mitglieder sind eingetragen.
```

## 3. Dasselbe mit SQL

Lösche beide Tabellen und lege sie unter „SQL“ mit `CREATE TABLE` neu an. Warum kommt es auf die Reihenfolge an?

```antwort

```
