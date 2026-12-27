# Sei der Prozessor

Nach den Aufgaben 4.1.2 und 4.1.3 aus dem Kurs.

```app rechner Programm mit Schleife
{"modell":"klein","quelle":"0: LOAD 10\n1: OUT\n2: SUB 11\n3: JZ 5\n4: JMP 1\n5: HLT\n\n10: 3\n11: 1\n","eingaben":""}
```

## 1. Vorhersagen

Geh das Programm Befehl für Befehl durch, ohne es zu starten. Was gibt es aus?

```antwort

```

Lass es danach in Einzelschritten laufen und vergleiche.

## 2. Verändern

Das Programm soll die Zahlen 5, 4, 3, 2, 1 ausgeben.

```pruefen rechner
rechner: klein
ausgabe: 5 4 3 2 1
```

## 3. Die größere Zahl

Stell den großen Rechner ein. Schreib ein Programm, das zwei Zahlen einliest und die größere ausgibt.

```tipp Vergleichen ohne Vergleich
Zieh die eine Zahl von der anderen ab. Mit `JN` springst du, wenn das Ergebnis negativ ist.
```

```pruefen rechner
rechner: gross
test: 3 5 -> 5
test: 9 2 -> 9
test: 4 4 -> 4
```

## 4. Begriffe

Erkläre an deinem Programm den Unterschied zwischen Maschinensprache, Assembler und Hochsprache.

```antwort

```
