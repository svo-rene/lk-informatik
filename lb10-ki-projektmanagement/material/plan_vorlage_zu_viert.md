# Projektplan

Gruppe: Person A, Person B, Person C, Person D

## Gantt-Diagramm (Soll)

```mermaid
gantt
    dateFormat YYYY-MM-DD
    axisFormat %d.%m.
    %% ÄNDERN: Namen der Personen, Startdatum bei Paket 1, die drei Meilensteine.
    %% ERGÄNZEN: Paket 11 und Paket 12 mit je einem Review (unten bei Person C).
    %% "after r4" heißt: beginnt, wenn Review 4 fertig ist. Alles verschiebt sich dann von selbst.
    %% Dauer in Kalendertagen: 2 Tage je Stunde Richtzeit (1/2 Stunde = 1d), ein Review 1d.
    %% Paket 7 machen alle neben ihren eigenen Paketen. Wer in diesen Tagen zwei Balken hat, plant dort mehr Tage ein.
    %% Fällt ein Review auf ein Wochenende, findet es in der nächsten festen Review-Zeit statt.

    section Alle
    Paket 1 Grundlagen (alle)              :p1, 2030-01-07, 4d
    Paket 7 k-NN-Programm in Thonny (alle) :p7, after r6, 4d

    section Person A
    Paket 4 Baum von Hand                  :p4, after p1, 4d
    Review Paket 4                         :r4, after p4, 1d
    Paket 5 Baum am Datensatz              :p5, after r4 r3, 2d
    Review Paket 5                         :r5, after p5, 1d

    section Person B
    Paket 6 k-NN von Hand                  :p6, after p1, 3d
    Review Paket 6                         :r6, after p6, 1d
    Paket 8 k-NN am Datensatz              :p8, after r6 r5, 3d
    Review Paket 8                         :r8, after p8, 1d

    section Person C
    Pakete 2 und 3 Daten                   :p3, after p1, 4d
    Review Pakete 2 und 3                  :r3, after p3, 1d
    %% Hier ergänzt ihr Paket 11 (braucht r3) und Paket 12 (braucht r10 und r11), je mit Review.
    %% So sieht eine Zeile aus:  Paket 11 Bias untersuchen :p11, after r3, 1d

    section Person D
    Paket 9 Neuronale Netze                :p9, after p1, 4d
    Review Paket 9                         :r9, after p9, 1d
    Paket 10 Modell testen und einordnen   :p10, after r5 r8, 2d
    Review Paket 10                        :r10, after p10, 1d

    section Meilensteine
    Check 1                                :milestone, 2030-01-18, 0d
    Kurztest                               :milestone, 2030-01-21, 0d
    Check 2                                :milestone, 2030-02-08, 0d
```

Prüft nach dem Ändern: Liegen die Reviews 4 und 6 vor dem Kurztest? Endet alles vor Check 2?

## Ist: Abweichungen vom Plan

| Woche | Was lief anders? | Was tun wir? |
|-------|------------------|--------------|
|       |                  |              |

## Zuständigkeiten

| Aufgabe | Person |
|---------|--------|
| Pakete 1 und 7 | alle |
| Pakete 4 und 5 | Person A |
| Pakete 6 und 8 | Person B |
| Pakete 2, 3, 11 und 12 | Person C |
| Pakete 9 und 10 | Person D |
| Board und Issues pflegen | … |
| README.md pflegen | … |
| plan.md pflegen | … |

## Feste Zeiten

| Was | Wann | Dauer | Warum dieser Zeitpunkt? |
|-----|------|-------|-------------------------|
| Kurzabgleich | zu Beginn jeder Stunde | 5 min | |
| Review-Zeit | … | … | |

## Risiken

| Risiko | Gegenmaßnahme |
|--------|---------------|
| … | … |
| … | … |
