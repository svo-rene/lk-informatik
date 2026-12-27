# Punktestand im Zweierkomplement

Ein Spiel speichert den Punktestand mit 8 Bit im Zweierkomplement. Nach Aufgabe 1.2.3 aus dem Kurs.

```app zahlen Zweierkomplement
{"offen":"komplement","komplement":{"zahl":"45","bits":8},"rechnen":{"a":"00000000","b":"00000000","op":"+","bits":8}}
```

## 1. Negative Zahlen

Stelle −45, −90 und −128 von Hand dar.

```antwort

```

Kontrolliere zum Schluss −90 in der App.

```pruefen zahlen
bereich: komplement
zahl: -90
bits: 8
```

## 2. Überlauf

Der Spieler hat 100 Punkte und bekommt 50 dazu. Rechne bei „Rechnen“ mit 8 Bit: 01100100 + 00110010.

```pruefen zahlen
bereich: rechnen
a: 01100100
b: 00110010
op: +
bits: 8
```

Welche Zahl bedeutet das Ergebnis im Zweierkomplement? Woran erkennt ein Programm so einen Überlauf?

```antwort

```
