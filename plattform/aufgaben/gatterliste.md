# Eine Schaltung aus der Gatterliste

Schaltungen werden oft als Netzliste beschrieben: Jede Zeile nennt ein Gatter und woher seine Eingänge kommen.

| Gatter | Typ | Eingänge |
| --- | --- | --- |
| G1 | NICHT | A |
| G2 | UND | G1, B |
| G3 | UND | A, C |
| f (Ausgang) | ODER | G2, G3 |

```app logik Eingänge und Lampe
{"teile":[{"id":"a","art":"schalter","x":60,"y":60,"name":"A"},{"id":"b","art":"schalter","x":60,"y":150,"name":"B"},{"id":"c","art":"schalter","x":60,"y":240,"name":"C"},{"id":"f","art":"led","x":560,"y":140,"name":"f"}],"draehte":[],"module":{}}
```

## 1. Nachbauen

```pruefen logik
formel: f = (¬A ∧ B) ∨ (A ∧ C)
gatter: and, or, not
```

## 2. Deuten

Vergleiche in der Wahrheitstabelle die Spalte f mit den Spalten B und C. Welche Rolle spielt der Eingang A?

```antwort

```

## 3. Nur NAND

Baue dieselbe Funktion ausschließlich mit NAND-Gattern. Vier genügen.

```pruefen logik
formel: f = (¬A ∧ B) ∨ (A ∧ C)
gatter: nand
hoechstens: 4
```
