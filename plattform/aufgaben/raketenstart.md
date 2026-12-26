# Raketenstart

Nach Aufgabe 3.8.2 aus dem Kurs. Benenne die Schalter **E** (Starterlaubnis), **A** und **B** (Startknöpfe), **P** (Präsidentenknopf), **T** (Testmodus) und die Lampe **f**.

```app logik Leere Schaltung
{"teile":[],"draehte":[],"module":{}}
```

## 1. Starterlaubnis

Wenn die Erlaubnis E erteilt ist, startet die Rakete, sobald einer der beiden Knöpfe A oder B gedrückt wird. Baue die Schaltung mit **zwei** Gattern.

```pruefen logik
formel: f = E ∧ (A ∨ B)
hoechstens: 2
```

## 2. Präsidentenknopf

Der Knopf P startet die Rakete immer, auch ohne Erlaubnis.

```pruefen logik
formel: f = (E ∧ (A ∨ B)) ∨ P
```

## 3. Testmodus

Ist der Schalter T an, darf die Rakete unter keinen Umständen starten.

```tipp Ein Gatter zum Sperren
Ein UND-Gatter lässt ein Signal nur durch, wenn der andere Eingang 1 ist. Hier soll es bei T = 0 durchgehen.
```

```pruefen logik
formel: f = ((E ∧ (A ∨ B)) ∨ P) ∧ ¬T
```

Wie viele Zeilen hat die Wahrheitstabelle jetzt, und in wie vielen startet die Rakete? Sieh unter „Tabelle“ nach.

```antwort

```
