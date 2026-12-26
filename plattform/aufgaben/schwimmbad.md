# Eintritt ins Schwimmbad

Die Kasse im Schwimmbad fragt nach dem Alter und zeigt den Preis an. Du planst das Programm als Struktogramm.

```app diagramme Leeres Struktogramm
{"offen":0,"blaetter":[{"art":"struktogramm","name":"Schwimmbad","titel":"Eintritt","block":[{"a":"anw","t":"Eingabe: alter"}]}]}
```

## 1. Frei oder nicht?

Wer jünger als 6 Jahre ist, kommt frei hinein, alle anderen zahlen 4 Euro. Das Programm gibt nur die Zahl aus, also `0` oder `4`.

```tipp So schreibst du die Bausteine
Verzweigung: `alter < 6`. Zuweisung: `preis ← 4`. Ausgabe: `Ausgabe: preis`.
```

```pruefen diagramme
art: struktogramm
eingabe: 5
ausgabe: 0
eingabe: 6
ausgabe: 4
eingabe: 40
ausgabe: 4
enthaelt: Verzweigung
```

## 2. Ermäßigung

Von 6 bis 17 Jahren kostet der Eintritt nur noch 2 Euro. Baue eine zweite Verzweigung in die erste ein.

```pruefen diagramme
art: struktogramm
eingabe: 5
ausgabe: 0
eingabe: 17
ausgabe: 2
eingabe: 18
ausgabe: 4
```

## 3. Als Programm

Klicke auf „Python-Code“. Welche Zeilen gehören zu welchem Baustein? Woran erkennst du im Programm, was in der Verzweigung steht?

```antwort

```
